import { NextRequest, NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getDecryptedIntegrationValueFromDb,
  updateIntegrationStatusInDb,
} from "@/lib/integrations";
import { recordAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleSyncReviews(request);
}

export async function POST(request: NextRequest) {
  return handleSyncReviews(request);
}

async function handleSyncReviews(request: NextRequest) {
  // Verify cron secret if configured
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { success: false, error: "Unauthorized cron request" },
      { status: 401 }
    );
  }

  const [dbApiKey, dbPlaceId] = await Promise.all([
    getDecryptedIntegrationValueFromDb("google_places_api_key"),
    getDecryptedIntegrationValueFromDb("google_place_id"),
  ]);

  const apiKey = (dbApiKey || process.env.GOOGLE_PLACES_API_KEY || "").trim();
  const placeId = (dbPlaceId || process.env.GOOGLE_PLACE_ID || "").trim();

  if (!apiKey || !placeId) {
    return NextResponse.json({
      success: true,
      connected: false,
      synced: false,
      status: "Chưa kết nối",
      message:
        "Chưa kết nối: Chưa cấu hình Google Places API Key hoặc Google Place ID trong Cài đặt Tích hợp.",
    });
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      placeId
    )}&fields=reviews,rating,user_ratings_total&language=vi&key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      await updateIntegrationStatusInDb(
        "google_places_api_key",
        "error",
        `Google Places HTTP ${response.status}`
      ).catch(() => {});
      return NextResponse.json(
        {
          success: false,
          connected: false,
          synced: false,
          status: "Chưa kết nối",
          message: `Lỗi kết nối Google Places API (HTTP ${response.status}).`,
        },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (data.status !== "OK" || !data.result) {
      const msg = `Google Places API status: ${data.status}${
        data.error_message ? ` (${data.error_message})` : ""
      }`;
      await updateIntegrationStatusInDb("google_places_api_key", "error", msg).catch(
        () => {}
      );
      return NextResponse.json({
        success: false,
        connected: false,
        synced: false,
        status: "Chưa kết nối",
        message: msg,
      });
    }

    const rawReviews: any[] = Array.isArray(data.result.reviews)
      ? data.result.reviews
      : [];
    let createdCount = 0;
    let skippedDuplicates = 0;

    for (const gr of rawReviews) {
      const authorName = String(gr.author_name || "Khách ghé quán").trim();
      const contentVi = String(gr.text || "").trim();
      if (!contentVi) continue;

      const ratingRaw = Number(gr.rating);
      const rating = Number.isFinite(ratingRaw)
        ? Math.min(5, Math.max(1, Math.round(ratingRaw)))
        : 5;
      const visitDate = String(
        gr.relative_time_description || "Google Maps"
      ).trim();

      const existing = await prisma.customerReview.findFirst({
        where: {
          authorName: { equals: authorName, mode: "insensitive" },
          contentVi,
        },
        select: { id: true },
      });

      if (existing) {
        skippedDuplicates += 1;
        continue;
      }

      await prisma.customerReview.create({
        data: {
          authorName,
          rating,
          contentVi,
          contentEn: contentVi,
          visitDate,
          status: ReviewStatus.APPROVED,
          isFeatured: rating >= 5,
        },
      });
      createdCount += 1;
    }

    await updateIntegrationStatusInDb(
      "google_places_api_key",
      "connected",
      `Đã đồng bộ ${createdCount} đánh giá mới từ Google Places`
    ).catch(() => {});

    await recordAuditLog({
      action: "GOOGLE_REVIEWS_SYNC",
      module: "INTEGRATIONS",
      recordId: placeId,
      details: `Synced ${createdCount} new Google reviews (${skippedDuplicates} duplicates skipped)`,
      req: request,
    });

    return NextResponse.json({
      success: true,
      connected: true,
      synced: true,
      status: "Đã kết nối",
      message: `Đồng bộ thành công ${createdCount} đánh giá mới từ Google Places (${skippedDuplicates} đánh giá đã có).`,
      syncedCount: createdCount,
      skippedDuplicates,
      averageRating:
        typeof data.result.rating === "number" ? data.result.rating : null,
      totalRatings:
        typeof data.result.user_ratings_total === "number"
          ? data.result.user_ratings_total
          : null,
    });
  } catch (error: any) {
    console.error(
      "[Reviews Sync] Exception during reviews synchronization:",
      error?.message || error
    );
    return NextResponse.json(
      {
        success: false,
        connected: false,
        synced: false,
        status: "Chưa kết nối",
        message: "Lỗi khi đồng bộ đánh giá Google Places.",
      },
      { status: 500 }
    );
  }
}
