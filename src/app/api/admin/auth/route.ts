import { NextRequest, NextResponse } from "next/server";
import {
  isFirstLoginRequired,
  changeAdminPassword,
  getTotpConfig,
  enableTotp,
  disableTotp,
} from "@/data/store";
import {
  generateTotpSecret,
  verifyTotpCode,
  generateRecoveryCodes,
  getTotpUri,
} from "@/lib/totp";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request, "SUPER_ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  const needsFirstLogin = isFirstLoginRequired();
  const totpConfig = getTotpConfig();

  return NextResponse.json({
    success: true,
    isAuthenticated: true,
    user: auth.user,
    needsFirstLogin,
    totpEnabled: totpConfig.totpEnabled,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, "SUPER_ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  return NextResponse.json(
    {
      success: false,
      error: "Vui lòng sử dụng /api/auth/login để đăng nhập phiên làm việc.",
    },
    { status: 400 }
  );
}

/**
 * 2FA Status & Setup API & Password change (SUPER_ADMIN authenticated only)
 */
export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request, "SUPER_ADMIN");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const { action, secret, code, oldPassword, newPassword } = body;

    if (action === "status") {
      const config = getTotpConfig();
      const needsFirstLogin = isFirstLoginRequired();
      return NextResponse.json({
        success: true,
        totpEnabled: config.totpEnabled,
        needsFirstLogin,
      });
    }

    if (action === "change_password") {
      const changeRes = changeAdminPassword(oldPassword || "", newPassword || "");
      if (!changeRes.success) {
        return NextResponse.json(
          { success: false, error: changeRes.error || "Không thể đổi mật khẩu." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        success: true,
        message: "Đổi mật khẩu quản trị thành công!",
      });
    }

    if (action === "setup") {
      const newSecret = generateTotpSecret();
      const recoveryCodes = generateRecoveryCodes(5);
      const uri = getTotpUri(newSecret);

      return NextResponse.json({
        success: true,
        secret: newSecret,
        uri,
        recoveryCodes,
      });
    }

    if (action === "verify_enable") {
      if (!secret || !code) {
        return NextResponse.json(
          { success: false, error: "Thiếu mã xác nhận hoặc khóa bí mật" },
          { status: 400 }
        );
      }

      const isValid = verifyTotpCode(secret, String(code).trim());
      if (!isValid) {
        return NextResponse.json(
          { success: false, error: "Mã xác thực 6 số không đúng. Vui lòng kiểm tra lại ứng dụng Authenticator." },
          { status: 400 }
        );
      }

      const recoveryCodes = body.recoveryCodes || generateRecoveryCodes(5);
      enableTotp(secret, recoveryCodes);

      return NextResponse.json({
        success: true,
        message: "Đã kích hoạt bảo mật 2 lớp 2FA (TOTP) thành công!",
      });
    }

    if (action === "disable") {
      disableTotp();
      return NextResponse.json({
        success: true,
        message: "Đã tắt xác thực 2 lớp 2FA",
      });
    }

    return NextResponse.json({ success: false, error: "Action không hợp lệ" }, { status: 400 });
  } catch {
    return NextResponse.json({ success: false, error: "Lỗi xử lý bảo mật" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const response = NextResponse.json({
    success: true,
    message: "Đã đăng xuất phiên làm việc",
  });

  response.cookies.delete("camcu_admin_auth");
  response.cookies.delete("camcu_admin_session");
  return response;
}
