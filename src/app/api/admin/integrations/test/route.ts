import { NextRequest, NextResponse } from "next/server";
import { testIntegrationConnection } from "@/lib/google-apis";
import {
  getIntegrationFromDb,
  updateIntegrationStatusInDb,
  logIntegrationAuditInDb,
} from "@/lib/integrations";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ["SUPER_ADMIN", "EDITOR"]);
  if ("errorResponse" in auth) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json();
    const { key } = body;

    if (!key) {
      return NextResponse.json(
        { success: false, error: "Thiếu khóa cần kiểm tra kết nối" },
        { status: 400 }
      );
    }

    const item = await getIntegrationFromDb(key);
    if (!item) {
      return NextResponse.json(
        { success: false, error: `Không tìm thấy khóa "${key}"` },
        { status: 404 }
      );
    }

    const result = await testIntegrationConnection(key);
    const nextStatus = result.success ? "connected" : "error";

    await updateIntegrationStatusInDb(key, nextStatus, result.message);

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    await logIntegrationAuditInDb(auth.user.username, "test", key, ip);

    return NextResponse.json({
      success: result.success,
      message: result.message,
      status: nextStatus,
      statusMessage: result.message,
    });
  } catch (error) {
    console.error("[Integrations Test Error]", error);
    return NextResponse.json(
      { success: false, error: "Lỗi thực hiện kiểm tra kết nối" },
      { status: 500 }
    );
  }
}
