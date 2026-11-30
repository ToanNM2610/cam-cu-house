import { NextRequest, NextResponse } from "next/server";
import { getGalleryPhotos, addGalleryPhoto, updateGalleryPhoto, deleteGalleryPhoto } from "@/data/store";
import { requireModuleAuth } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireModuleAuth(request, "cms");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const photos = getGalleryPhotos();
    return NextResponse.json({
      success: true,
      photos,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi tải thư viện ảnh" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireModuleAuth(request, "cms");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const { title, url, category = "suoi" } = body;

    if (!title || !url) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập đầy đủ tiêu đề và đường dẫn ảnh" },
        { status: 400 }
      );
    }

    const newPhoto = addGalleryPhoto({ title, url, category });

    return NextResponse.json({
      success: true,
      message: "Thêm ảnh vào thư viện thành công",
      photo: newPhoto,
      photos: getGalleryPhotos(),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi thêm ảnh vào thư viện" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireModuleAuth(request, "cms");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const { id, title, category, caption, url } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Thiếu ID ảnh cần cập nhật" },
        { status: 400 }
      );
    }

    const updated = updateGalleryPhoto(id, {
      ...(title !== undefined ? { title } : {}),
      ...(category !== undefined ? { category } : {}),
      ...(caption !== undefined ? { caption } : {}),
      ...(url !== undefined ? { url } : {}),
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy ảnh cần cập nhật" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Cập nhật ảnh thành công",
      photo: updated,
      photos: getGalleryPhotos(),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi cập nhật ảnh" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireModuleAuth(request, "cms");
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Thiếu ID ảnh cần xóa" },
        { status: 400 }
      );
    }

    const isDeleted = deleteGalleryPhoto(id);
    if (!isDeleted) {
      return NextResponse.json(
        { success: false, error: "Không tìm thấy ảnh cần xóa" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Đã xóa ảnh khỏi thư viện",
      photos: getGalleryPhotos(),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Lỗi xóa ảnh" },
      { status: 500 }
    );
  }
}
