'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  MapPin,
  Maximize2,
  ArrowRight,
  Compass,
  UtensilsCrossed,
  BookOpen,
  Phone,
  Camera,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SpatialPlate } from '@/types';
import FooterSection from '@/components/home/FooterSection';
import { MagneticButton } from '@/components/motion/VividMotion';

function PlateCard({
  plate,
  onOpen,
  isEn,
  aspectClass = 'aspect-[4/5] sm:aspect-[3/2]',
}: {
  plate: SpatialPlate;
  onOpen: () => void;
  isEn: boolean;
  aspectClass?: string;
}) {
  const figNum = plate.id.replace(/[^0-9]/g, '').padStart(2, '0');
  const defaultUrl = plate.imageUrl || `/uploads/gallery/fig-${figNum || '01'}.jpg`;
  const [imgSrc, setImgSrc] = useState(defaultUrl);

  useEffect(() => {
    if (plate.imageUrl) {
      setImgSrc(plate.imageUrl);
    } else {
      setImgSrc(`/uploads/gallery/fig-${figNum || '01'}.jpg`);
    }
  }, [plate.imageUrl, figNum]);

  const handleImageError = () => {
    const fallbackPath = figNum
      ? `/uploads/gallery/fig-${figNum}.jpg`
      : '/uploads/gallery/fig-01.jpg';

    if (imgSrc !== fallbackPath) {
      setImgSrc(fallbackPath);
    } else if (imgSrc !== '/uploads/gallery/fig-01.jpg') {
      setImgSrc('/uploads/gallery/fig-01.jpg');
    }
  };

  const title = isEn && plate.titleEn ? plate.titleEn : plate.titleVi;
  const chapter = isEn && plate.chapterTitleEn ? plate.chapterTitleEn : plate.chapterTitleVi;
  const location = isEn && plate.locationEn ? plate.locationEn : plate.locationVi;
  const description = isEn && plate.descriptionEn ? plate.descriptionEn : plate.descriptionVi;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group relative bg-white dark:bg-forest-900 rounded-2xl border terroir-rule overflow-hidden shadow-subtle hover:shadow-elevated hover:border-accent-botanical/50 transition-all duration-200 cursor-pointer flex flex-col justify-between h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-botanical"
    >
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-moss-soft border-b terroir-rule`}>
        <img
          src={imgSrc}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={handleImageError}
          className="w-full h-full object-cover block opacity-100 group-hover:scale-105 transition-transform duration-300 ease-out"
        />

        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-md text-xs font-mono uppercase font-bold text-white border border-white/20 shadow-sm z-10">
          {plate.id}
        </div>

        <div className="absolute top-3 right-3 p-2 bg-black/75 backdrop-blur-md rounded-full text-white opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10 border border-white/15">
          <Maximize2 className="w-4 h-4 text-emerald-300" />
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 text-sm font-sans text-white z-10">
          <MapPin className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
          <span className="truncate font-medium">{location}</span>
        </div>
      </div>

      <div className="p-5 space-y-2 bg-white dark:bg-forest-900 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
          <div className="text-xs font-mono uppercase tracking-wider text-accent-botanical font-semibold">
            {chapter}
          </div>
          <h3 className="font-serif text-lg font-bold text-ink-primary group-hover:text-accent-botanical transition-colors line-clamp-1">
            {title}
          </h3>
          <p className="text-sm text-ink-muted leading-relaxed line-clamp-3 font-sans">
            {description}
          </p>
        </div>
        <span className="text-sm font-sans text-accent-botanical font-semibold inline-flex items-center gap-1 pt-2 group-hover:underline">
          <span>{isEn ? 'Enlarge plate' : 'Phóng to chi tiết'}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </div>
  );
}

export default function KhongGianPage() {
  const { data, content, openLightbox, language } = useApp();
  const c = content || data.content;
  const s = data.settings;
  const isEn = language === 'en';

  const [selectedChapter, setSelectedChapter] = useState<number | 'all'>('all');

  const totalCount = Array.isArray(data.spatialPlates) ? data.spatialPlates.length : 0;
  const maxFig = `FIG. ${String(totalCount).padStart(2, '0')}`;
  const ch4Range = totalCount >= 24 ? `FIG. 24 – ${String(totalCount).padStart(2, '0')}` : `FIG. 01 – ${String(totalCount).padStart(2, '0')}`;

  const spaceEyebrow = isEn && c?.spaceEyebrowEn
    ? c.spaceEyebrowEn
    : (c?.spaceEyebrow || (isEn ? `SPATIAL GALLERY • FIG. 01 TO ${maxFig}` : `BỘ SƯU TẬP KHÔNG GIAN • FIG. 01 ĐẾN ${maxFig}`));
  const spaceTitle = isEn && c?.spaceTitleEn
    ? c.spaceTitleEn
    : (c?.spaceTitle || (isEn ? `${totalCount} Streamside Spatial Plates` : `${totalCount} Bản Khắc Không Gian Bên Bờ Suối Mát`));
  const spaceSubtitle = isEn && c?.spaceSubtitleEn
    ? c.spaceSubtitleEn
    : (c?.spaceSubtitle || (isEn ? '“Where each rustic frame captures the quiet poetry of flowing water and wax plant canopies”' : '“Nơi mỗi góc quán mộc mạc ghi lại vẻ đẹp tĩnh lặng của làn nước suối và vòm lá Cẩm Cù”'));
  const spaceIntro = isEn && c?.spaceIntroEn
    ? c.spaceIntroEn
    : (c?.spaceIntro || (isEn ? `Explore all ${totalCount} curated visual plates of Cẩm Cù House organized across 4 chapters. Click any frame to inspect details, botanical coordinates, and high-resolution imagery in full-screen lightbox.` : `Khám phá trọn vẹn ${totalCount} bản khắc thị giác của Cẩm Cù House qua 4 chương không gian. Nhấn vào bất kỳ tấm hình nào để xem chi tiết tọa độ, câu chuyện thực vật và chế độ phóng to toàn màn hình.`));

  const chapters = isEn
    ? [
        {
          id: 1,
          title: 'Chapter I: The Wax Flower Path',
          range: 'FIG. 01 – 07',
          desc: 'Tree-shaded entryway, blooming porcelain wax flowers, and rustic wooden gate',
        },
        {
          id: 2,
          title: 'Chapter II: Beside the Cool Stream',
          range: 'FIG. 08 – 16',
          desc: 'Streamside dining dipping into water, natural river stones, and misty morning breeze',
        },
        {
          id: 3,
          title: 'Chapter III: Wholesome Pure Flavors',
          range: 'FIG. 17 – 23',
          desc: 'Salt cream Robusta, honeyed male papaya blossom tea, and fresh fruit smoothies',
        },
        {
          id: 4,
          title: 'Chapter IV: Twilight & Peaceful Evenings',
          range: ch4Range,
          desc: 'Valley golden sunsets, serene streamside gatherings, and lantern reflections',
        },
      ]
    : [
        {
          id: 1,
          title: 'Chương I: Lối Nhỏ Vào Vườn',
          range: 'FIG. 01 – 07',
          desc: 'Lối vào xanh rợp bóng cây, hoa cẩm cù bung nở và cổng gỗ mộc mạc',
        },
        {
          id: 2,
          title: 'Chương II: Bên Bờ Suối Mát',
          range: 'FIG. 08 – 16',
          desc: 'Bàn ngắm suối sát mép nước, ghềnh đá cuội tự nhiên và hơi sương mát lành',
        },
        {
          id: 3,
          title: 'Chương III: Hương Vị Xanh Sạch',
          range: 'FIG. 17 – 23',
          desc: 'Tách cà phê muối đậm đà bazan, trà thảo mộc hoa đu đủ đực và ly sinh tố tươi',
        },
        {
          id: 4,
          title: 'Chương IV: Chiều Buông & Đêm Bình Yên',
          range: ch4Range,
          desc: 'Hoàng hôn thung lũng, nhịp suối róc rách thanh bình và ánh đèn vàng ấm áp',
        },
      ];

  const filteredPlates = useMemo(() => {
    if (selectedChapter === 'all') return data.spatialPlates;
    return data.spatialPlates.filter((p) => p.chapter === selectedChapter);
  }, [data.spatialPlates, selectedChapter]);

  const defaultSpaceZones = [
    {
      id: 'zone-stream',
      nameVi: 'Khu Bờ Suối Mát Lạnh',
      nameEn: 'Streamside Sanctuary',
      descVi: 'Bàn ghế mộc đặt sát bờ suối róc rách, rợp bóng vòm cây rừng và hoa lan Cẩm Cù.',
      descEn: 'Rustic tables right by the flowing mountain brook under lush rainforest canopies.',
      highlightVi: 'Mát rượi quanh năm • View suối tự nhiên',
      highlightEn: 'Year-round cool breeze • Natural waterfall views',
      imageUrl: '/uploads/gallery/fig-01.jpg',
    },
    {
      id: 'zone-woodhouse',
      nameVi: 'Nhà Gỗ Mộc Mạc & Hiên Sưởi',
      nameEn: 'Rustic Wooden Lodge & Hearth',
      descVi: 'Không gian ấm cúng với kiến trúc gỗ tái chế, lò sưởi củi và ánh đèn vàng lắng đọng.',
      descEn: 'Warm timber architecture with wood-fired hearth and cozy golden ambient lighting.',
      highlightVi: 'Ấm cúng • Thích hợp họp mặt & đọc sách',
      highlightEn: 'Cozy retreat • Ideal for reading & group chats',
      imageUrl: '/uploads/gallery/fig-10.jpg',
    },
    {
      id: 'zone-bbq',
      nameVi: 'Sân Vườn BBQ Bên Bờ Suối',
      nameEn: 'Streamside BBQ Garden Terrace',
      descVi: 'Khu tiệc ngoài trời thoáng đãng dành cho các buổi tiệc nướng BBQ cuối tuần.',
      descEn: 'Open-air outdoor garden designed for relaxing weekend BBQ gatherings.',
      highlightVi: 'Rộng rãi • Nhận tiệc đặt trước',
      highlightEn: 'Spacious • Advance reservations available',
      imageUrl: '/uploads/gallery/fig-24.jpg',
    },
    {
      id: 'zone-tea',
      nameVi: 'Góc Thưởng Trà Tĩnh Lặng',
      nameEn: 'Quiet Tea & Mindfulness Corner',
      descVi: 'Góc nhỏ tĩnh lặng dưới giàn lan Cẩm Cù để nhâm nhi tách trà thảo mộc ấm lành.',
      descEn: 'Serene nook under wax flower trellises to savor fragrant botanical herbal teas.',
      highlightVi: 'Yên tĩnh • Hương hoa thoang thoảng',
      highlightEn: 'Tranquil ambiance • Subtle floral aroma',
      imageUrl: '/uploads/gallery/fig-15.jpg',
    },
  ];

  const zones = Array.isArray(c?.spaceZones) && c.spaceZones.length > 0 ? c.spaceZones : defaultSpaceZones;
  const zonesLayout = c?.sectionLayouts?.['space-zones'] || 'alternating';
  const galleryLayout = c?.sectionLayouts?.['space-gallery'] || 'masonry';

  // Universal Section Order & Visibility Resolution
  const defaultSpaceOrder = ['header', 'zones', 'gallery', 'cta'];
  const spaceOrder = (c?.spaceSectionOrder && Array.isArray(c.spaceSectionOrder) && c.spaceSectionOrder.length > 0)
    ? c.spaceSectionOrder
    : defaultSpaceOrder;

  const isSectionVisible = (id: string) => {
    if (c?.sectionVisibility && c.sectionVisibility['space-' + id] === false) return false;
    if (id === 'cta' && c?.showSpaceCta === false) return false;
    return true;
  };

  /* ========================================================= */
  /* SECTION RENDERERS                                         */
  /* ========================================================= */

  // 1. Header
  const renderHeader = () => (
    <section
      key="header"
      className="relative overflow-hidden py-12 sm:py-18 border-b border-forest-200/70 dark:border-forest-700/60 bg-paper"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-xs uppercase tracking-wider font-semibold bg-moss-soft border terroir-rule text-accent-earth">
              11.99° N · 107.69° E
            </span>
            <span className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold">
              {spaceEyebrow}
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-ink-primary leading-[1.06]">
            {spaceTitle}
          </h1>

          <p className="font-serif text-lg sm:text-xl text-accent-earth italic border-l-2 border-accent-earth/70 pl-4">
            {spaceSubtitle}
          </p>

          <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
            {spaceIntro}
          </p>

          {/* Quick Navigation Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href="#space-zones"
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-medium text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors"
            >
              {isEn ? '4 Eco Zones' : '4 Phân khu sinh thái'}
            </a>
            <a
              href="#space-gallery"
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-forest-900 border terroir-rule text-sm font-sans font-medium text-ink-primary hover:border-accent-botanical hover:text-accent-botanical transition-colors"
            >
              {isEn ? `${totalCount} Visual Plates` : `${totalCount} Bản khắc thị giác`}
            </a>
            <Link
              href={isEn ? '/en/menu' : '/thuc-don'}
              className="px-3.5 py-1.5 rounded-full bg-accent-botanical text-white text-sm font-sans font-semibold hover:bg-forest-800 transition-colors"
            >
              {isEn ? '67-Item Menu →' : 'Thực đơn 67 món →'}
            </Link>
          </div>
        </div>

        {c?.spaceHeroBanner && (
          <div className="relative w-full aspect-[16/9] sm:aspect-[21/9] rounded-3xl overflow-hidden border terroir-rule shadow-elevated bg-moss-soft">
            <img
              src={c.spaceHeroBanner}
              alt={spaceTitle}
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3 text-white">
              <div className="space-y-1">
                <span className="text-xs font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  {isEn ? 'STREAMSIDE SANCTUARY PANORAMA' : 'TOÀN CẢNH KHÔNG GIAN BÊN SUỐI'}
                </span>
                <p className="font-serif text-lg sm:text-2xl font-bold text-white">
                  {isEn
                    ? '18 Stream-View Tables · 4 Natural Botanical Zones'
                    : '18 Bàn View Suối Tự Nhiên · 4 Phân Khu Sinh Thái'}
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-lg bg-black/70 backdrop-blur-md border border-white/20 text-xs font-mono uppercase text-white">
                FIG. 01 – {maxFig}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );

  // 2. Experience Zones (Respects space-zones: alternating | grid)
  const renderZones = () => (
    <section
      id="space-zones"
      key="zones"
      className="py-16 sm:py-24 bg-moss-soft/45 dark:bg-forest-950/40 border-b border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? '4 BOTANICAL EXPERIENCE ZONES' : '4 PHÂN KHU TRẢI NGHIỆM ĐẶC TRƯNG'}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
            {isEn ? 'Discover Your Favorite Corner' : 'Lựa Chọn Góc Quán Yêu Thích Của Bạn'}
          </h2>
        </div>

        {zonesLayout === 'alternating' ? (
          <div className="space-y-8">
            {zones.map((zone: any, idx: number) => {
              const name = isEn && zone.nameEn ? zone.nameEn : zone.nameVi;
              const desc = isEn && zone.descEn ? zone.descEn : zone.descVi;
              const highlight = isEn && zone.highlightEn ? zone.highlightEn : zone.highlightVi;
              const isReversed = idx % 2 === 1;

              return (
                <div
                  key={zone.id || idx}
                  className="group bg-white dark:bg-forest-900 rounded-3xl border terroir-rule overflow-hidden shadow-subtle hover:shadow-elevated transition-shadow grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div
                    className={`relative aspect-[16/10] lg:aspect-auto lg:min-h-[280px] lg:col-span-6 overflow-hidden bg-moss-soft ${
                      isReversed ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <img
                      src={zone.imageUrl || `/uploads/gallery/fig-${String(idx * 7 + 1).padStart(2, '0')}.jpg`}
                      alt={name}
                      onError={(e) => {
                        e.currentTarget.src = '/uploads/gallery/fig-01.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15 pointer-events-none" />
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-md bg-black/75 backdrop-blur-md border border-white/20 text-xs font-mono uppercase font-bold text-emerald-300">
                      ZONE 0{idx + 1}
                    </span>
                  </div>
                  <div
                    className={`p-6 sm:p-10 lg:col-span-6 flex flex-col justify-center space-y-3 ${
                      isReversed ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <span className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold">
                      0{idx + 1} · {highlight}
                    </span>
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink-primary">
                      {name}
                    </h3>
                    <p className="text-sm sm:text-base text-ink-muted leading-relaxed font-sans">
                      {desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {zones.map((zone: any, idx: number) => {
              const name = isEn && zone.nameEn ? zone.nameEn : zone.nameVi;
              const desc = isEn && zone.descEn ? zone.descEn : zone.descVi;
              const highlight = isEn && zone.highlightEn ? zone.highlightEn : zone.highlightVi;

              return (
                <div
                  key={zone.id || idx}
                  className="group bg-white dark:bg-forest-900 rounded-2xl border terroir-rule overflow-hidden shadow-subtle hover:shadow-elevated transition-shadow flex flex-col justify-between"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-moss-soft">
                    <img
                      src={zone.imageUrl || `/uploads/gallery/fig-${String(idx * 7 + 1).padStart(2, '0')}.jpg`}
                      alt={name}
                      onError={(e) => {
                        e.currentTarget.src = '/uploads/gallery/fig-01.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/75 backdrop-blur-md border border-white/20 text-xs font-mono uppercase font-bold text-emerald-300">
                      ZONE 0{idx + 1}
                    </span>
                  </div>
                  <div className="p-6 space-y-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-accent-earth font-bold block">
                      {highlight}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-ink-primary">
                      {name}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed font-sans">
                      {desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );

  // 3. Main Spatial Gallery (Respects space-gallery: masonry | grid-3)
  const renderGallery = () => (
    <section id="space-gallery" key="gallery" className="py-16 sm:py-24 bg-paper">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Chapter Filter Controls */}
        <div className="space-y-6 mb-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-widest text-accent-botanical font-semibold flex items-center gap-2">
                <Camera className="w-3.5 h-3.5" />
                <span>{isEn ? 'FILTER BY CHAPTER' : 'PHÂN LOẠI THEO CHƯƠNG'}</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink-primary">
                {isEn ? 'Curated Visual Journey' : 'Hành Trình Khám Phá Thị Giác'}
              </h2>
            </div>

            {/* Chapter Filter Tabs */}
            {c?.showSpaceFilterBar !== false && (
              <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-forest-900 p-1.5 rounded-2xl border terroir-rule shadow-subtle">
                <button
                  type="button"
                  onClick={() => setSelectedChapter('all')}
                  className={`px-3.5 py-2 rounded-xl text-sm font-sans font-semibold transition-colors ${
                    selectedChapter === 'all'
                      ? 'bg-accent-botanical text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink-primary'
                  }`}
                >
                  {isEn ? `All (${totalCount})` : `Tất cả (${totalCount})`}
                </button>
                {chapters.map((ch) => {
                  const isChActive = selectedChapter === ch.id;
                  return (
                    <button
                      type="button"
                      key={ch.id}
                      onClick={() => setSelectedChapter(ch.id)}
                      className={`px-3 py-2 rounded-xl text-sm font-sans font-medium transition-colors ${
                        isChActive
                          ? 'bg-accent-botanical text-white font-semibold shadow-sm'
                          : 'text-ink-muted hover:text-ink-primary'
                      }`}
                    >
                      {isEn ? `Ch. ${ch.id}` : `Chương ${ch.id}`} ({ch.range})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Chapter Overview Banner */}
          {selectedChapter !== 'all' && (
            <div className="p-5 bg-moss-soft/75 dark:bg-forest-900 rounded-2xl border terroir-rule text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="font-mono text-xs font-bold text-accent-botanical uppercase tracking-wider">
                  {chapters.find((ch) => ch.id === selectedChapter)?.title}
                </span>
                <p className="font-serif italic text-base text-ink-primary">
                  {chapters.find((ch) => ch.id === selectedChapter)?.desc}
                </p>
              </div>
              <span className="font-mono text-xs uppercase font-bold text-ink-primary self-start sm:self-auto bg-white dark:bg-forest-950 px-3 py-1.5 rounded-lg border terroir-rule">
                {chapters.find((ch) => ch.id === selectedChapter)?.range}
              </span>
            </div>
          )}
        </div>

        {/* Grid / Masonry of Plates */}
        {galleryLayout === 'grid-3' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filteredPlates.map((plate) => (
              <PlateCard
                key={plate.id}
                plate={plate}
                onOpen={() => openLightbox(plate)}
                isEn={isEn}
                aspectClass="aspect-[3/2]"
              />
            ))}
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 sm:gap-7 space-y-6 sm:space-y-7">
            {filteredPlates.map((plate, idx) => (
              <div key={plate.id} className="break-inside-avoid">
                <PlateCard
                  plate={plate}
                  onOpen={() => openLightbox(plate)}
                  isEn={isEn}
                  aspectClass={idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-[3/4]'}
                />
              </div>
            ))}
          </div>
        )}

        {/* Quick Navigation CTAs */}
        <div className="mt-16 text-center flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href={isEn ? '/en/about' : '/gioi-thieu'}
            prefetch={true}
            className="px-6 py-3.5 bg-white dark:bg-forest-900 text-ink-primary rounded-xl text-sm font-sans font-semibold hover:border-accent-botanical border terroir-rule transition-colors shadow-subtle inline-flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'Read Sanctuary Story & Origins' : 'Tìm hiểu Câu chuyện Cội Nguồn'}</span>
          </Link>
          <Link
            href={isEn ? '/en/menu' : '/thuc-don'}
            prefetch={true}
            className="px-6 py-3.5 bg-accent-botanical text-white rounded-xl text-sm font-sans font-semibold hover:bg-forest-800 transition-colors shadow-subtle inline-flex items-center gap-2"
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>{isEn ? 'Explore Botanical Menu (67 Items)' : 'Khám phá Thực đơn (67 món)'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href={isEn ? '/en/contact' : '/lien-he'}
            prefetch={true}
            className="px-6 py-3.5 bg-white dark:bg-forest-900 text-ink-primary rounded-xl text-sm font-sans font-semibold hover:border-accent-botanical border terroir-rule transition-colors shadow-subtle inline-flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-accent-botanical" />
            <span>{isEn ? 'Get Directions on Google Maps' : 'Chỉ đường Google Maps đến quán'}</span>
          </Link>
        </div>
      </div>
    </section>
  );

  // 4. Booking Banner CTA
  const renderCta = () => (
    <section
      key="cta"
      className="py-16 sm:py-20 bg-moss-soft/45 dark:bg-forest-950/40 border-t border-forest-200/60 dark:border-forest-700/50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#16231B] dark:bg-[#17221B] text-white border border-white/10 shadow-elevated flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-300 font-semibold inline-block">
              {isEn ? 'GROUP VISITS & SANCTUARY INQUIRY' : 'LIÊN HỆ ĐOÀN ĐÔNG & GHÉ THĂM'}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white leading-tight">
              {isEn
                ? (c?.spaceCtaTitleEn || 'Planning a Group Visit or Streamside Photoshoot?')
                : (c?.spaceCtaTitle || 'Bạn Muốn Ghé Thăm Theo Đoàn Hoặc Chụp Ảnh Bên Suối?')}
            </h2>
            <p className="text-sm sm:text-base text-[#DCE6DF] leading-relaxed font-sans">
              {isEn
                ? (c?.spaceCtaDescEn || 'Our natural open sanctuary is ready to welcome you. Contact our hotline for the best preparation.')
                : (c?.spaceCtaDesc || 'Không gian mở tự nhiên sẵn sàng chào đón bạn. Hãy liên hệ Hotline để quán chuẩn bị chu đáo nhất.')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a href="tel:0382851688">
              <MagneticButton className="px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-sans font-bold shadow-float flex items-center gap-2">
                <Phone className="w-4 h-4" />
                <span>
                  {isEn
                    ? (c?.spaceCtaBtnTextEn || 'Call Hotline 038 285 1688')
                    : (c?.spaceCtaBtnText || 'Hotline: 038 285 1688')}
                </span>
              </MagneticButton>
            </a>
            <a
              href={s.links.googleMaps}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/25 rounded-xl text-sm font-sans font-semibold transition-colors inline-flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-emerald-300" />
              <span>{isEn ? 'Google Maps' : 'Chỉ đường Maps'}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <main className="min-h-screen pt-[72px] bg-paper text-ink-primary">
      {spaceOrder.map((sectionId) => {
        if (!isSectionVisible(sectionId)) return null;
        switch (sectionId) {
          case 'header':
            return renderHeader();
          case 'zones':
            return renderZones();
          case 'gallery':
            return renderGallery();
          case 'cta':
            return renderCta();
          default:
            return null;
        }
      })}

      <FooterSection />
    </main>
  );
}
