'use client';

import React from 'react';
import Link from 'next/link';
import {
  Droplet,
  Sprout,
  Heart,
  MapPin,
  BookOpen,
  Sparkles,
  Users,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Award,
  Compass,
  Camera,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import FooterSection from '@/components/home/FooterSection';
import { ScrollLayoutCard3D } from '@/components/motion/ScrollMotion120';

export default function GioiThieuPage() {
  const { data, content, language } = useApp();
  const c = content || data.content;
  const isEn = language === 'en';

  const brandStoryTitle = isEn && c?.brandStoryTitleEn
    ? c.brandStoryTitleEn
    : (c?.brandStoryTitle || 'Nơi Dòng Suối Ôm Lấy Khu Vườn Cẩm Cù');
  const brandStorySubtitle = isEn && c?.brandStorySubtitleEn
    ? c.brandStorySubtitleEn
    : (c?.brandStorySubtitle || 'Câu Chuyện Về Đất Đỏ Bazan, Con Suối Nhỏ & Giọt Cà Phê Mộc');
  const brandStoryContent = isEn && c?.brandStoryContentEn
    ? c.brandStoryContentEn
    : (c?.brandStoryContent || 'Đăk Nông không chỉ có thác đổ hùng vĩ và bạt ngàn nương rẫy...');
  const brandStoryPhilosophy = isEn && c?.brandStoryPhilosophyEn
    ? c.brandStoryPhilosophyEn
    : (c?.brandStoryPhilosophy || 'Triết lý của chúng tôi rất giản dị: "Xanh - Lành - Thuần Khiết"...');

  const visionTitle = isEn && c?.visionTitleEn
    ? c.visionTitleEn
    : (c?.visionTitle || 'Tầm Nhìn & Sứ Mệnh Sinh Thái');
  const visionDesc = isEn && c?.visionDescEn
    ? c.visionDescEn
    : (c?.visionDesc || 'Trở thành điểm hẹn sinh thái biểu trưng của Đông Gia Nghĩa, Lâm Đồng (TP. Gia Nghĩa, Đắk Nông cũ) — nơi gìn giữ vẻ đẹp nguyên bản của dòng suối rừng và tôn vinh nông sản thảo mộc tự nhiên.');

  const teamMembers = data.teamMembers || [];
  const showTeam = c?.showTeamMembers !== false && teamMembers.length > 0;
  const dbMilestones = Array.isArray((data as any).milestones)
    ? (data as any).milestones.filter((m: any) => m.published !== false)
    : [];
  const storyMilestones = (data.stories || []).filter((s) => s.published);
  const milestones = dbMilestones.length > 0 ? dbMilestones : storyMilestones;

  const defaultCommitments = [
    {
      titleVi: 'Bảo Tồn Dòng Suối Tự Nhiên',
      titleEn: 'Preserving Natural Forest Streams',
      descVi: 'Không can thiệp bê tông hóa dòng chảy, giữ trọn ghềnh đá và hệ sinh thái suối rừng.',
      descEn: 'Zero concrete alteration to waterbeds, preserving volcanic rocks and aquatic habitats.',
    },
    {
      titleVi: '100% Cà Phê Mộc Bazan',
      titleEn: '100% Pure Wood-Roasted Coffee',
      descVi: 'Chỉ sử dụng hạt cà phê Robusta chín mọng rang củi mộc, không tẩm ướp phụ gia.',
      descEn: 'Only sun-ripened Robusta beans traditionally roasted with forest wood, zero artificial flavors.',
    },
    {
      titleVi: 'Nông Sản Xanh Địa Phương',
      titleEn: 'Fresh Highland Farm Produce',
      descVi: 'Ưu tiên kết nối nông hộ Đắk Nông với nguồn thảo mộc, bơ sáp và trái cây tươi mỗi ngày.',
      descEn: 'Direct partnerships with local farmers for fresh botanical herbs and seasonal highland fruits.',
    },
  ];
  const commitments =
    Array.isArray(c?.aboutCommitments) && c.aboutCommitments.length > 0
      ? c.aboutCommitments
      : defaultCommitments;

  const brandStoryLayout = c?.sectionLayouts?.['about-brandStory'] || 'split-left';
  const milestonesLayout = c?.sectionLayouts?.['about-milestones'] || 'timeline-vertical';

  // Universal Section Order & Visibility Resolution
  const defaultAboutOrder = ['banner', 'brandStory', 'commitments', 'milestones', 'team'];
  const aboutOrder = (c?.aboutSectionOrder && Array.isArray(c.aboutSectionOrder) && c.aboutSectionOrder.length > 0)
    ? c.aboutSectionOrder
    : defaultAboutOrder;

  const isSectionVisible = (id: string) => {
    if (c?.sectionVisibility && c.sectionVisibility['about-' + id] === false) return false;
    if (id === 'team' && !showTeam) return false;
    if (id === 'milestones' && c?.showStoryMilestones === false) return false;
    return true;
  };

  const heroBannerImg = c?.brandStoryImageUrl || '/uploads/gallery/fig-01.jpg';
  const secondaryChapterImg = data.spatialPlates?.[7]?.imageUrl || '/uploads/gallery/fig-08.jpg';

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Magazine Cover Banner Header
  const renderBanner = () => (
    <section
      key="banner"
      className="relative overflow-hidden py-12 sm:py-18 lg:py-20 bg-paper border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-xs uppercase tracking-wider font-semibold bg-moss-soft border terroir-rule text-accent-earth">
                11.99° N · 107.69° E
              </span>
              <span className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold">
                {isEn ? 'THE SANCTUARY CHRONICLES • ABOUT US' : 'HÀNH TRÌNH KHỞI SINH • GIỚI THIỆU QUÁN'}
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-primary leading-[1.06]">
              {brandStoryTitle}
            </h1>

            <p className="font-serif text-lg sm:text-xl text-accent-earth italic border-l-2 border-accent-earth/70 pl-4">
              &ldquo;{brandStorySubtitle}&rdquo;
            </p>

            <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans max-w-2xl">
              {isEn
                ? 'Nestled down Alley 437 Hung Vuong, Dong Gia Nghia, Lam Dong (Former Nghia Trung Ward, Gia Nghia City, Dak Nong), Cẩm Cù House is an ecological haven preserving natural stream waterfalls, native volcanic basalt coffee, and porcelain wax flowers.'
                : 'Ẩn mình dưới con dốc rợp bóng cây tại Hẻm 437 Hùng Vương, Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ), Cẩm Cù House là chốn dừng chân bình yên gìn giữ trọn vẹn vẻ đẹp hoang sơ của con suối rừng, giọt cà phê rang củi mộc bazan và những giàn hoa lan Cẩm Cù thanh khiết.'}
            </p>

            {/* Quick Chapter Jump Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="#about-story"
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-medium text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors"
              >
                {isEn ? '01 · Brand Story' : '01 · Câu chuyện'}
              </a>
              <a
                href="#about-commitments"
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-medium text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors"
              >
                {isEn ? '02 · 3 Commitments' : '02 · 3 Cam kết'}
              </a>
              <a
                href="#about-milestones"
                className="px-3.5 py-1.5 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-medium text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors"
              >
                {isEn ? '03 · Milestones' : '03 · Cột mốc'}
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href={isEn ? '/en/space' : '/khong-gian'}
                className="px-6 py-3.5 bg-accent-botanical text-white rounded-xl text-sm font-sans font-semibold hover:bg-forest-800 transition-all shadow-subtle inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>{isEn ? 'Explore 30 Spatial Plates' : 'Xem 30 góc không gian'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href={isEn ? '/en/menu' : '/thuc-don'}
                className="px-6 py-3.5 bg-white dark:bg-forest-900 border border-forest-200 dark:border-forest-700 text-ink-primary rounded-xl text-sm font-sans font-semibold hover:border-accent-botanical transition-all shadow-subtle"
              >
                <span>{isEn ? 'Explore 67-Item Menu' : 'Thực đơn 67 món'}</span>
              </Link>
            </div>
          </div>

          {/* Right Magazine Visual Cover */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] rounded-3xl overflow-hidden border terroir-rule shadow-elevated bg-moss-soft">
              <img
                src={heroBannerImg}
                alt={brandStoryTitle}
                className="w-full h-full object-cover"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1410]/90 via-[#0D1410]/25 to-black/15" />
              <div className="absolute top-4 left-4 px-3 py-1 rounded-md bg-black/70 backdrop-blur-md border border-white/20 text-xs font-mono uppercase tracking-wider text-emerald-300 font-bold">
                CẨM CÙ HOUSE · EST. GIA NGHĨA
              </div>
              <div className="absolute inset-x-4 bottom-4 p-4 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 text-white space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-emerald-300 font-semibold">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{isEn ? 'Hẻm 437 Hùng Vương · Gia Nghĩa' : 'Hẻm 437 Hùng Vương · Gia Nghĩa'}</span>
                </div>
                <p className="text-sm font-sans text-white/95 leading-snug">
                  {isEn
                    ? '18 stream-view tables • 4 eco zones • 67 botanical drinks & meals'
                    : '18 bàn view suối • 4 phân khu sinh thái • 67 món thảo mộc & cà phê mộc'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  // 2. Brand Story & Botanical Pillars (Respects about-brandStory: split-left | split-right | single-col)
  const renderBrandStory = () => (
    <section
      id="about-story"
      key="brandStory"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div
          className={
            brandStoryLayout === 'single-col'
              ? 'max-w-4xl mx-auto space-y-10'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start'
          }
        >
          {/* Narrative Chapter Column */}
          <div
            className={
              brandStoryLayout === 'single-col'
                ? 'space-y-6'
                : `lg:col-span-5 space-y-6 ${brandStoryLayout === 'split-left' ? 'lg:order-2' : 'lg:order-1'}`
            }
          >
            <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-accent-botanical" />
              <span>{isEn ? 'CHAPTER I • SANCTUARY ORIGINS' : 'CHƯƠNG I • KHỞI NGUỒN KHÔNG GIAN'}</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary leading-tight">
              {isEn ? 'A Green Valley In The Heart Of Gia Nghia' : 'Một Thung Lũng Xanh Giữa Lòng Phố Núi'}
            </h2>
            <p className="terroir-dropcap text-sm sm:text-base text-ink-muted leading-relaxed whitespace-pre-line font-sans">
              {brandStoryContent}
            </p>
            <blockquote className="p-5 sm:p-6 bg-moss-soft rounded-2xl border terroir-rule text-sm sm:text-base font-sans text-ink-primary/90 leading-relaxed space-y-1.5">
              <span className="font-bold text-accent-earth block font-serif text-lg">
                {isEn ? 'Cẩm Cù Philosophy' : 'Triết Lý Cẩm Cù'}
              </span>
              <p className="text-ink-muted">{brandStoryPhilosophy}</p>
            </blockquote>
          </div>

          {/* Visual Story & Three Botanical Pillars Column */}
          <div
            className={
              brandStoryLayout === 'single-col'
                ? 'space-y-6'
                : `lg:col-span-7 space-y-6 ${brandStoryLayout === 'split-left' ? 'lg:order-1' : 'lg:order-2'}`
            }
          >
            <div className="relative h-64 sm:h-80 w-full rounded-3xl overflow-hidden shadow-elevated border terroir-rule bg-moss-soft">
              <img
                src={secondaryChapterImg}
                alt={brandStoryTitle}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white flex items-center justify-between gap-3 flex-wrap">
                <span className="font-serif text-base sm:text-lg font-bold">
                  {isEn ? 'Natural Mountain Brook & Wax Flower Canopy' : 'Dòng Suối Đá Tự Nhiên & Giàn Hoa Lan Cẩm Cù'}
                </span>
                <span className="text-xs font-mono uppercase px-2.5 py-1 rounded-md bg-black/65 border border-white/20 text-emerald-300">
                  600M ELEVATION
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Pillar 1 */}
              <ScrollLayoutCard3D delay={0.05} className="h-full">
                <div className="p-6 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all space-y-3 h-full">
                  <div className="w-10 h-10 rounded-xl bg-moss-soft border terroir-rule text-accent-botanical flex items-center justify-center">
                    <Droplet className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
                    {isEn ? 'Natural Mountain Stream' : 'Con Suối Tự Nhiên'}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {isEn
                      ? 'Pure transparent freshwater cascading over basalt river boulders, delivering year-round coolness 3–4°C lower than city streets.'
                      : 'Mặt nước trong vắt len qua những ghềnh đá cuội tự nhiên, mang lại luồng gió mát lành quanh năm, nhiệt độ luôn thấp hơn phố xá 3–4°C.'}
                  </p>
                </div>
              </ScrollLayoutCard3D>

              {/* Pillar 2 */}
              <ScrollLayoutCard3D delay={0.1} className="h-full">
                <div className="p-6 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all space-y-3 h-full">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/70 text-accent-earth flex items-center justify-center">
                    <Sprout className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
                    {isEn ? 'Dak Nong Basalt Coffee' : 'Cà Phê Bazan Đăk Nông'}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {isEn
                      ? 'Native Robusta beans nourished by mineral-rich volcanic red soil, traditionally wood-roasted to preserve intense botanical depth.'
                      : 'Hạt Robusta bản địa sinh trưởng trên đất đỏ núi lửa bazan giàu khoáng chất, được rang củi mộc theo bí quyết truyền thống đậm đà và sâu lắng.'}
                  </p>
                </div>
              </ScrollLayoutCard3D>

              {/* Pillar 3 */}
              <ScrollLayoutCard3D delay={0.15} className="h-full">
                <div className="p-6 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/60 transition-all space-y-3 h-full">
                  <div className="w-10 h-10 rounded-xl bg-moss-soft border terroir-rule text-accent-botanical flex items-center justify-center">
                    <Heart className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
                    {isEn ? 'Pure Botanical Tonics' : 'Thảo Mộc Xanh Sạch'}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {isEn
                      ? 'Home garden remedies of male papaya blossoms with forest honey, fresh highland ginger, and cold-pressed kale to detoxify and revive.'
                      : 'Những bài thuốc dân gian từ hoa đu đủ đực chưng mật ong rừng, gừng tươi, cải Kale hữu cơ thanh lọc cơ thể và nuôi dưỡng sức khỏe an lành.'}
                  </p>
                </div>
              </ScrollLayoutCard3D>
            </div>

            {/* Ecological Vision Box */}
            <div className="p-6 rounded-2xl bg-moss-soft/75 dark:bg-forest-900/90 border terroir-rule space-y-2">
              <span className="font-mono text-xs uppercase tracking-wider text-accent-botanical font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>{visionTitle}</span>
              </span>
              <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
                {visionDesc}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  // 3. Commitments
  const renderCommitments = () => (
    <section
      id="about-commitments"
      key="commitments"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'CHAPTER II • OUR CORE COMMITMENTS' : 'CHƯƠNG II • 3 CAM KẾT VỮNG BỀN'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Pristine Nature, Genuine Quality' : 'Gìn Giữ Tự Nhiên & Chất Lượng Thật'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {commitments.map((com, idx) => (
            <div
              key={idx}
              className="p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-accent-botanical text-white flex items-center justify-center font-mono font-bold text-base">
                  0{idx + 1}
                </div>
                <span className="text-xs font-mono uppercase tracking-wider text-accent-earth font-semibold">
                  {isEn ? 'PLEDGE' : 'CAM KẾT'}
                </span>
              </div>
              <h3 className="font-serif text-xl font-bold text-ink-primary">
                {isEn && com.titleEn ? com.titleEn : com.titleVi}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed font-sans">
                {isEn && com.descEn ? com.descEn : com.descVi}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  // 4. Milestones (Respects about-milestones: timeline-vertical | cards-horizontal)
  const renderMilestones = () => (
    <section
      id="about-milestones"
      key="milestones"
      className="py-16 sm:py-24 bg-paper border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
            <Award className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'CHAPTER III • DEVELOPMENT JOURNEY' : 'CHƯƠNG III • CỘT MỐC PHÁT TRIỂN'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Milestones Along The Stream' : 'Hành Trình Gieo Mầm Bên Suối'}
          </h2>
        </div>

        <div
          className={
            milestonesLayout === 'cards-horizontal'
              ? 'grid grid-cols-1 md:grid-cols-3 gap-6'
              : 'relative space-y-6 max-w-3xl mx-auto before:hidden sm:before:block before:absolute before:left-[38px] before:top-6 before:bottom-6 before:w-px before:bg-forest-300/70 dark:before:bg-forest-700'
          }
        >
          {(milestones.length > 0 ? milestones : [
            {
              dateLabelVi: '2023',
              dateLabelEn: '2023',
              titleVi: 'Khởi sinh ý tưởng bờ suối',
              titleEn: 'Streamside Vision Born',
              summaryVi: 'Chọn con dốc Hẻm 437 Hùng Vương, Đông Gia Nghĩa, Lâm Đồng (P. Nghĩa Trung, TP. Gia Nghĩa, Đắk Nông cũ) làm điểm tựa sinh thái gìn giữ suối nguồn và giàn hoa cẩm cù.',
              summaryEn: 'Chose Alley 437 Hung Vuong, Dong Gia Nghia, Lam Dong (former Gia Nghia, Dak Nong) as an ecological sanctuary preserving natural streams and wax flowers.',
            },
            {
              dateLabelVi: '2024',
              dateLabelEn: '2024',
              titleVi: 'Hoàn thiện 4 phân khu sinh thái',
              titleEn: 'Completed 4 Eco Zones',
              summaryVi: 'Xây dựng 18 bàn view suối tự nhiên, nhà gỗ mộc mạc và giàn lan Cẩm Cù che mát.',
              summaryEn: 'Built 18 stream-view tables, rustic timber lodge, and shaded wax flower trellises.',
            },
            {
              dateLabelVi: '2025',
              dateLabelEn: '2025',
              titleVi: 'Phục vụ thực đơn 67 món thảo mộc & cà phê mộc',
              titleEn: 'Expanded 67-item Botanical Menu',
              summaryVi: 'Được cộng đồng và du khách tin yêu, trở thành điểm đến bình yên đặc trưng tại Đông Gia Nghĩa, Lâm Đồng (TP. Gia Nghĩa, Đắk Nông cũ).',
              summaryEn: 'Welcomed locals and travelers alike as a peaceful signature retreat in Dong Gia Nghia, Lam Dong (former Gia Nghia, Dak Nong).',
            },
          ]).map((ms: any, idx: number) => {
            const msDate = isEn
              ? (ms.dateLabelEn || ms.dateEn || ms.year || ms.date || ms.dateLabelVi || '')
              : (ms.dateLabelVi || ms.year || ms.date || '');
            const msTitle = isEn
              ? (ms.titleEn || ms.title || ms.titleVi || '')
              : (ms.titleVi || ms.title || '');
            const msSummary = isEn
              ? (ms.summaryEn || ms.descEn || ms.contentEn || ms.summary || ms.descVi || '')
              : (ms.summaryVi || ms.descVi || ms.summary || ms.content || '');

            return (
              <div
                key={ms.id || idx}
                className={
                  milestonesLayout === 'cards-horizontal'
                    ? 'p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all flex flex-col justify-between gap-4 h-full'
                    : 'relative flex flex-col sm:flex-row gap-4 p-6 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all items-start'
                }
              >
                <span className="px-3.5 py-1.5 bg-accent-botanical text-white rounded-xl text-sm font-mono font-bold shrink-0 w-fit shadow-subtle">
                  {msDate}
                </span>
                <div className="space-y-1.5 flex-1">
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-ink-primary">
                    {msTitle}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed font-sans">
                    {msSummary}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );

  // 5. Team Members
  const renderTeam = () => (
    <section
      key="team"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="space-y-3 mb-12 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'PEOPLE BEHIND THE SANCTUARY' : 'CON NGƯỜI CẨM CÙ HOUSE'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Our Dedicated Team' : 'Đội Ngũ Tâm Huyết Bên Suối'}
          </h2>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {isEn
              ? 'Those who nurture the porcelain wax vines every morning, hand-roast each coffee batch, and bring heartfelt hospitality to your table.'
              : 'Những con người ngày ngày chăm chút từng nhành hoa cẩm cù, tự tay rang củi từng mẻ hạt bazan và gửi gắm sự ân cần vào từng tách đồ uống.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {teamMembers.map((member, idx) => {
            const name = isEn && member.nameEn ? member.nameEn : member.name;
            const role = isEn && member.roleEn ? member.roleEn : member.role;
            const bio = isEn && member.bioEn ? member.bioEn : member.bio;

            return (
              <ScrollLayoutCard3D key={member.id} delay={idx * 0.08} className="h-full">
                <div className="h-full p-6 sm:p-7 bg-white dark:bg-forest-900 rounded-2xl border terroir-rule shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all duration-200 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="w-20 h-20 rounded-2xl bg-moss-soft border terroir-rule overflow-hidden flex items-center justify-center">
                      {member.avatarUrl ? (
                        <img src={member.avatarUrl} alt={name} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <Users className="w-8 h-8 text-accent-botanical" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-bold text-ink-primary">{name}</h3>
                      <p className="text-sm font-sans text-accent-botanical font-semibold mt-0.5">{role}</p>
                    </div>
                    <p className="text-sm text-ink-muted leading-relaxed font-sans">{bio}</p>
                  </div>

                  <div className="pt-3 border-t border-forest-100 dark:border-forest-800 flex items-center gap-1.5 text-sm font-sans text-ink-muted">
                    <CheckCircle2 className="w-4 h-4 text-accent-botanical" />
                    <span>{isEn ? 'Sanctuary Artisan' : 'Nghệ nhân Cẩm Cù'}</span>
                  </div>
                </div>
              </ScrollLayoutCard3D>
            );
          })}
        </div>
      </div>
    </section>
  );

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {aboutOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'banner':
            return renderBanner();
          case 'brandStory':
            return renderBrandStory();
          case 'commitments':
            return renderCommitments();
          case 'milestones':
            return renderMilestones();
          case 'team':
            return renderTeam();
          default:
            return null;
        }
      })}

      {/* Persistent Spatial Gallery Link Box */}
      <section className="py-16 sm:py-20 bg-paper">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="p-8 sm:p-12 rounded-3xl bg-[#16231B] dark:bg-[#17221B] text-white border border-white/10 shadow-elevated flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl text-left">
              <div className="text-xs font-mono uppercase tracking-widest text-emerald-300 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>{isEn ? 'DEDICATED SPATIAL GALLERY • 30 PLATES' : 'BỘ SƯU TẬP KHÔNG GIAN • 30 BẢN KHẮC'}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white leading-tight">
                {isEn ? 'Explore All Streamside Spatial Plates' : 'Khám Phá Toàn Bộ Góc Ảnh Không Gian Bên Bờ Suối'}
              </h2>
              <p className="text-sm sm:text-base text-[#DCE6DF] leading-relaxed font-sans">
                {isEn
                  ? 'From shaded garden pathways and waterside tables to male papaya blossom teapots and serene starlight evenings. Organized across 4 curated chapters with high-resolution lightbox.'
                  : 'Từ lối vào rợp bóng hoa cẩm cù, bàn ngắm suối sát mép nước, ấm trà hoa đu đủ đực đến hoàng hôn buông và không gian bình yên bên bờ suối.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={isEn ? '/en/space' : '/khong-gian'}
                className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-sans font-bold transition-all shadow-float inline-flex items-center gap-2 group"
              >
                <span>{isEn ? 'View Spatial Plates' : 'Khám phá 30 góc không gian'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href={isEn ? '/en/contact' : '/lien-he'}
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 rounded-xl text-sm font-sans font-semibold transition-all inline-flex items-center gap-2"
              >
                <Compass className="w-4 h-4 text-emerald-300" />
                <span>{isEn ? 'Directions' : 'Chỉ đường'}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FooterSection />
    </main>
  );
}
