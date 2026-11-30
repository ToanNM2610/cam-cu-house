import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

const ALLOWED_EVENTS = new Set([
  "click_call",
  "click_zalo",
  "click_directions",
  "view_menu",
]);

export async function POST(req: NextRequest) {
  try {
    let body: any = null;
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      body = await req.json();
    } else {
      const text = await req.text();
      body = text ? JSON.parse(text) : null;
    }

    const rawEvent = typeof body?.event === "string" ? body.event.trim().slice(0, 64) : "";
    if (!rawEvent || !ALLOWED_EVENTS.has(rawEvent)) {
      return NextResponse.json(
        { success: false, error: "Sự kiện phân tích không hợp lệ" },
        { status: 400 }
      );
    }

    const path = typeof body?.path === "string" ? body.path.slice(0, 200) : null;
    const locale = typeof body?.locale === "string" ? body.locale.slice(0, 10) : null;

    await prisma.analyticsEvent.create({
      data: {
        event: rawEvent,
        path,
        locale,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/analytics error:", err);
    return NextResponse.json(
      { success: false, error: "Dữ liệu sự kiện không hợp lệ" },
      { status: 400 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const daysParam = parseInt(searchParams.get("days") || "7", 10);
    const days = Number.isFinite(daysParam) ? Math.min(90, Math.max(1, daysParam)) : 7;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const grouped = await prisma.analyticsEvent.groupBy({
      by: ["event"],
      where: {
        createdAt: { gte: cutoff },
      },
      _count: {
        event: true,
      },
    });

    const counts: Record<string, number> = {
      click_call: 0,
      click_zalo: 0,
      click_directions: 0,
      view_menu: 0,
    };

    for (const row of grouped) {
      if (row.event in counts) {
        counts[row.event] = row._count.event;
      }
    }

    return NextResponse.json(
      {
        success: true,
        stats: counts,
        periodDays: days,
      },
      {
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err) {
    console.error("GET /api/analytics error:", err);
    return NextResponse.json(
      { success: false, error: "Không thể tải dữ liệu phân tích" },
      { status: 500 }
    );
  }
}
