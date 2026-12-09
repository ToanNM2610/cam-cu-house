import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isDatabaseReachable } from '@/lib/db-health';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isDatabaseReachable())) {
      return NextResponse.json(
        { success: true, rules: [] },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const rules = await prisma.redirectRule.findMany({
      where: { isActive: true },
      select: {
        id: true,
        sourcePath: true,
        fromPath: true,
        targetPath: true,
        toPath: true,
        statusCode: true,
      },
    });

    const normalized = rules
      .map((r) => ({
        id: r.id,
        sourcePath: r.sourcePath || r.fromPath || '',
        targetPath: r.targetPath || r.toPath || '',
        statusCode: r.statusCode === 302 ? 302 : 301,
      }))
      .filter((r) => r.sourcePath && r.targetPath && r.sourcePath !== r.targetPath);

    return NextResponse.json(
      { success: true, rules: normalized },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('GET /api/redirects/active error:', error);
    return NextResponse.json({ success: false, rules: [] }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isDatabaseReachable())) {
      return NextResponse.json({ success: false }, { status: 200 });
    }
    const body = await req.json().catch(() => ({}));
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    if (!id) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    await prisma.redirectRule.update({
      where: { id },
      data: { hitCount: { increment: 1 } },
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
