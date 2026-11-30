import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireModuleAuth } from '@/lib/auth';
import { sendContactNotification } from '@/lib/mailer';
import { runAntiSpamGuard, commitSubmission } from '@/lib/antiSpam';

export const dynamic = 'force-dynamic';

// GET /api/contact - admin retrieval
export async function GET(request: NextRequest) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;

    const submissions = await prisma.contactSubmission.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ success: true, data: submissions });
  } catch (error) {
    console.error('GET /api/contact error:', error);
    return NextResponse.json({ error: 'Failed to fetch contact submissions' }, { status: 500 });
  }
}

// POST /api/contact - public submission with 7-layer anti-spam protection
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 1. Anti-Spam & Anti-Crash 7-Layer Verification
    const antiSpamResult = await runAntiSpamGuard(request, body, {
      nameField: 'fullName',
      contentField: 'message',
    });

    if (!antiSpamResult.passed) {
      if (antiSpamResult.isHoneypotBot) {
        // Silent success for honeypot bot trap
        return NextResponse.json({
          success: true,
          message: 'Tin nhắn của bạn đã được gửi thành công. Cẩm Cù House sẽ liên hệ sớm nhất!',
        });
      }
      return antiSpamResult.response;
    }

    const clientIp = antiSpamResult.ip;
    const { fullName, phone, email, subject, message } = body;

    if (!fullName || !phone || !message || message.trim().length < 5) {
      return NextResponse.json(
        { error: 'Vui lòng điền đầy đủ họ tên, số điện thoại và nội dung tin nhắn.' },
        { status: 400 }
      );
    }

    // Normalize contact subject (clean mapping between VI / EN)
    let normalizedSubject = (subject || 'Tư vấn chung').trim();
    const lowerSub = normalizedSubject.toLowerCase();
    if (lowerSub === 'đặt bbq' || lowerSub === 'bbq reservation' || lowerSub.includes('bbq')) {
      normalizedSubject = 'Đặt BBQ';
    } else if (lowerSub === 'góp ý không gian' || lowerSub === 'space feedback' || lowerSub.includes('feedback')) {
      normalizedSubject = 'Góp ý không gian';
    } else if (lowerSub === 'tư vấn chung' || lowerSub === 'general inquiry') {
      normalizedSubject = 'Tư vấn chung';
    }

    const submission = await prisma.contactSubmission.create({
      data: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : null,
        subject: normalizedSubject,
        message: message.trim(),
        status: 'NEW',
        emailStatus: 'NOT_CONFIGURED',
        ipAddress: clientIp,
      },
    });

    // Also mirror to standard ReservationInquiry table
    try {
      const inquiryType = lowerSub.includes('bbq')
        ? 'BBQ'
        : (lowerSub.includes('bàn') || lowerSub.includes('table') || body.guestCount)
        ? 'TABLE'
        : 'CONTACT';
      await prisma.reservationInquiry.create({
        data: {
          type: inquiryType,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email ? email.trim() : null,
          date: body.date || body.visitDate || null,
          time: body.time || body.visitTime || null,
          guestCount: body.guestCount ? Number(body.guestCount) : null,
          message: message.trim(),
          status: 'NEW',
          ipAddress: clientIp,
        },
      });
    } catch (inqErr) {
      console.warn('Mirror to reservationInquiry warning:', inqErr);
    }

    // Record submission for rate limiting
    commitSubmission(clientIp);

    // Attempt non-blocking / safe email dispatch
    try {
      const mailResult = await sendContactNotification(submission);
      if (mailResult) {
        const updatedWithEmail = await prisma.contactSubmission.update({
          where: { id: submission.id },
          data: {
            emailStatus: mailResult.status,
            emailSentTo: mailResult.sentTo || null,
            emailError: mailResult.error || null,
          },
        });
        return NextResponse.json({
          success: true,
          message: 'Tin nhắn của bạn đã được gửi thành công. Cẩm Cù House sẽ liên hệ sớm nhất!',
          submission: updatedWithEmail,
        });
      }
    } catch (mailErr: any) {
      console.warn('Non-blocking contact email dispatch error:', mailErr);
      await prisma.contactSubmission.update({
        where: { id: submission.id },
        data: {
          emailStatus: 'FAILED',
          emailError: mailErr?.message || 'Lỗi gửi email',
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Tin nhắn của bạn đã được gửi thành công. Cẩm Cù House sẽ liên hệ sớm nhất!',
      submission,
    });
  } catch (error: any) {
    console.error('POST /api/contact error:', error);
    return NextResponse.json({ success: false, error: 'Không thể gửi tin nhắn liên hệ. Vui lòng thử lại sau.' }, { status: 500 });
  }
}

// PUT /api/contact - admin update status
export async function PUT(request: NextRequest) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Thiếu mã thư (id) hoặc trạng thái (status)' }, { status: 400 });
    }

    const updated = await prisma.contactSubmission.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ success: true, submission: updated });
  } catch (error: any) {
    console.error('PUT /api/contact error:', error);
    return NextResponse.json({ success: false, error: 'Không thể cập nhật trạng thái thư liên hệ' }, { status: 500 });
  }
}

// DELETE /api/contact - admin delete
export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireModuleAuth(request, 'interactions');
    if ('errorResponse' in auth) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');
    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Thiếu mã thư liên hệ cần xóa (id)' }, { status: 400 });
    }

    const existing = await prisma.contactSubmission.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Không tìm thấy thư liên hệ cần xóa' }, { status: 404 });
    }

    await prisma.contactSubmission.delete({ where: { id } });

    return NextResponse.json({ success: true, message: 'Đã xóa thư liên hệ thành công' });
  } catch (error: any) {
    console.error('DELETE /api/contact error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Lỗi khi xóa thư liên hệ' }, { status: 500 });
  }
}
