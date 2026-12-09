import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isDatabaseReachable } from '@/lib/db-health';
import { ArrowLeft, Shield, FileText, CheckCircle2 } from 'lucide-react';
import FooterSection from '@/components/home/FooterSection';
import type { Metadata } from 'next';

interface StaticPageProps {
  params: { slug: string };
}

export const dynamic = 'force-dynamic';

const STATIC_LEGAL_FALLBACKS: Record<
  string,
  { title: string; titleEn: string; content: string; contentEn: string }
> = {
  'chinh-sach-bao-mat': {
    title: 'Chính Sách Bảo Mật Thông Tin',
    titleEn: 'Privacy Policy',
    content:
      '## Cam kết bảo mật tại Cẩm Cù House\nCẩm Cù House cam kết bảo mật tuyệt đối thông tin cá nhân của quý khách khi liên hệ tại camcuhouse.online.\n\n### Phạm vi sử dụng\nThông tin họ tên, số điện thoại và email chỉ dùng để xác nhận lịch hẹn, đặt bàn BBQ bên suối và chăm sóc khách hàng.',
    contentEn:
      '## Privacy Commitment\nCẩm Cù House safeguards all guest information submitted via camcuhouse.online.\n\n### Scope of Use\nYour name, phone, and email are used strictly to confirm table/BBQ inquiries and deliver warm hospitality.',
  },
  'chinh-sach-doi-tra': {
    title: 'Chính Sách Đổi Trả & Phục Vụ',
    titleEn: 'Return & Fresh Service Policy',
    content:
      '## Cam kết chất lượng từng ly thức uống\nTất cả thức uống thảo mộc và cà phê rang mộc đều được pha chế tươi mới theo từng lượt khách.\n\n### Hỗ trợ đổi mới tại chỗ\nNếu món chưa hợp khẩu vị hoặc nhầm công thức, vui lòng báo nhân viên quầy pha chế để được đổi mới miễn phí ngay.',
    contentEn:
      '## Fresh Preparation Guarantee\nEvery herbal tea and wood-roasted coffee is freshly crafted to order.\n\n### Immediate Replacement\nIf any item misses your preference, let our baristas know for an immediate complimentary remake.',
  },
  'chinh-sach-bao-hanh': {
    title: 'Chính Sách Chất Lượng & Nông Sản',
    titleEn: 'Quality & Origin Assurance',
    content:
      '## Truy xuất nguồn gốc đất đỏ Bazan Đắk Nông\nHạt cà phê Robusta chín mọng được thu hái tại Gia Nghĩa và rang củi mộc 100%, không tẩm hương liệu nhân tạo.\n\n### Thảo mộc & Nguyên liệu tươi sạch\nGừng sẻ, hoa đu đủ đực, hoa cẩm cù và bơ sáp được tuyển chọn mỗi sáng từ vườn địa phương.',
    contentEn:
      '## Volcanic Basalt Terroir Guarantee\n100% ripe highland Robusta roasted naturally over wood fire with zero artificial additives.\n\n### Pure Local Botanicals\nFresh ginger, papaya blossoms, wax plant herbs, and Gia Nghia butter avocado are sourced daily.',
  },
  'chinh-sach-thanh-toan': {
    title: 'Chính Sách Thanh Toán Minh Bạch',
    titleEn: 'Payment Policy',
    content:
      '## Hình thức thanh toán tại Cẩm Cù House\nQuý khách đến thưởng thức tại quán có thể thanh toán trực tiếp bằng tiền mặt (VNĐ) hoặc chuyển khoản ngân hàng qua mã QR tại quầy.\n\n### Hóa đơn & Hỗ trợ trực tiếp\nMọi vấn đề về thanh toán hoặc xác nhận đặt tiệc BBQ bên suối vui lòng liên hệ trực tiếp Hotline 0382 851 688 hoặc 0774 659 000.',
    contentEn:
      '## Accepted Payment Methods at Cẩm Cù House\nGuests visiting our sanctuary may pay directly in cash (VND) or via bank transfer QR code at the bar.\n\n### Billing & Direct Assistance\nFor any billing questions or streamside BBQ inquiries, please call Hotline 0382 851 688 or 0774 659 000.',
  },
  'dieu-khoan-su-dung': {
    title: 'Điều Khoản & Quy Định Không Gian',
    titleEn: 'Terms & Space Guidelines',
    content:
      '## Bảo vệ dòng suối tự nhiên Cẩm Cù House\nQuý khách vui lòng chung tay giữ gìn vệ sinh và không xả rác xuống dòng suối đá tại Hẻm 437 Hùng Vương.\n\n### An toàn khu vực suối\nQuý phụ huynh vui lòng quan sát các bạn nhỏ khi di chuyển trên cầu gỗ và các ghềnh đá ven suối.',
    contentEn:
      '## Protecting Our Mountain Stream\nGuests are kindly requested to keep the grounds pristine and avoid littering near our natural stream.\n\n### Safety by the Water\nParents are advised to keep a close eye on young children on wooden bridges and stream rocks.',
  },
};

async function findStaticOrFallbackPage(slug: string) {
  if (await isDatabaseReachable()) {
    try {
      const page = await prisma.staticPage.findUnique({ where: { slug } });
      if (page && page.published) {
        return {
          title: page.title,
          titleEn: page.titleEn,
          content: page.content,
          contentEn: page.contentEn,
          metaTitle: page.metaTitle,
          metaDescription: page.metaDescription,
        };
      }
      const legal = await prisma.legalPage.findUnique({ where: { slug } });
      if (legal && legal.published) {
        return {
          title: legal.titleVi,
          titleEn: legal.titleEn,
          content: legal.contentVi,
          contentEn: legal.contentEn,
          metaTitle: legal.seoTitleVi,
          metaDescription: legal.seoDescVi,
        };
      }
    } catch {
      // fallback below when DB is offline
    }
  }

  const fb = STATIC_LEGAL_FALLBACKS[slug];
  if (fb) {
    return {
      ...fb,
      metaTitle: null,
      metaDescription: null,
    };
  }
  return null;
}

export async function generateMetadata({ params }: StaticPageProps): Promise<Metadata> {
  const page = await findStaticOrFallbackPage(params.slug);

  if (!page) {
    return { title: 'Trang không tồn tại — Cẩm Cù House' };
  }

  const isEn = headers().get('x-locale') === 'en';
  return {
    title: isEn
      ? `${page.titleEn || page.title} — Cẩm Cù House`
      : page.metaTitle || `${page.title} — Cẩm Cù House`,
    description: page.metaDescription || `Thông tin chính thức từ Cẩm Cù House Gia Nghĩa Đắk Nông.`,
  };
}

export default async function StaticLegalPage({ params }: StaticPageProps) {
  const page = await findStaticOrFallbackPage(params.slug);

  if (!page) {
    notFound();
  }

  const isEn = headers().get('x-locale') === 'en';
  const title = isEn && page.titleEn ? page.titleEn : page.title;
  const contentText = isEn && page.contentEn ? page.contentEn : page.content;

  // Parse lines for markdown-style headings and paragraphs
  const renderContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      if (line.startsWith('### ')) {
        return (
          <h3 key={idx} className="font-serif text-xl sm:text-2xl font-bold text-ink-primary mt-6 mb-2">
            {line.replace('### ', '')}
          </h3>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h2 key={idx} className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary mt-8 mb-3">
            {line.replace('## ', '')}
          </h2>
        );
      }
      if (line.trim() === '') {
        return <div key={idx} className="h-3" />;
      }
      return (
        <p key={idx} className="text-sm sm:text-base text-ink-muted leading-relaxed">
          {line}
        </p>
      );
    });
  };

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      <article className="py-14 sm:py-20 px-4 sm:px-8 max-w-4xl mx-auto">
        {/* Back Link */}
        <div className="mb-8">
          <Link
            href={isEn ? '/en' : '/'}
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-accent-botanical dark:text-emerald-300 hover:underline font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEn ? 'Back to Cẩm Cù House Home' : 'Trở về Trang chủ Cẩm Cù House'}</span>
          </Link>
        </div>

        {/* Header */}
        <div className="space-y-3 pb-8 border-b border-forest-200/80 dark:border-forest-700/80">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical dark:text-emerald-300 font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span>{isEn ? 'OFFICIAL INFORMATION & POLICY' : 'THÔNG TIN CHÍNH THỨC & VĂN BẢN QUÁN'}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink-primary leading-tight">
            {title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-sm font-sans text-ink-muted pt-1">
            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Active Policy' : 'Chính sách hiệu lực'}</span>
            </span>
            <span>•</span>
            <span>
              {isEn
                ? 'Cẩm Cù House • Alley 437 Hung Vuong, Dong Gia Nghia, Lam Dong (Former Nghia Trung Ward, Gia Nghia City, Dak Nong)'
                : 'Cẩm Cù House • Hẻm 437 Hùng Vương, Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ)'}
            </span>
          </div>
        </div>

        {/* Content Body */}
        <div className="py-10 space-y-2 leading-relaxed">
          {renderContent(contentText)}
        </div>

        {/* Document Footer Notice */}
        <div className="p-6 rounded-2xl bg-forest-50 dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-sm font-sans text-ink-muted space-y-1.5 mt-8">
          <div className="font-bold text-ink-primary flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-accent-botanical" />
            <span>Cam kết minh bạch từ Ban Quản Lý Cẩm Cù House</span>
          </div>
          <p>
            Mọi thắc mắc hoặc yêu cầu đóng góp liên quan đến chính sách và không gian quán, quý khách vui lòng liên hệ trực tiếp qua hotline 0382 851 688 hoặc email thuynhu8788@gmail.com.
          </p>
        </div>
      </article>

      <FooterSection />
    </main>
  );
}

