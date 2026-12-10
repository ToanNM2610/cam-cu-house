import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/auth';
import {
  extractGoogleSiteVerificationToken,
  revalidateIntegrationsCache,
  saveIntegrationInDb,
} from '@/lib/integrations';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [settings, siteSettings] = await Promise.all([
      prisma.storeSettings.findUnique({
        where: { id: 'default' },
      }),
      prisma.siteSettings.findUnique({
        where: { id: 'default' },
      }).catch(() => null),
    ]);

    if (!settings) {
      return apiError('Không tìm thấy cấu hình quán', 404);
    }

    const formatted = {
      name: settings.name,
      tagline: settings.tagline,
      taglineEn: settings.taglineEn,
      address: settings.address,
      addressEn: settings.addressEn,
      hotlines: JSON.parse(settings.hotlines || '[]'),
      email: settings.email,
      hours: {
        monThu: settings.monThuHours,
        friSun: settings.friSunHours,
        monThuEn: settings.monThuHoursEn,
        friSunEn: settings.friSunHoursEn,
        timezone: settings.timezone,
      },
      socialProof: settings.socialProof,
      socialProofEn: settings.socialProofEn,
      links: {
        googleMaps: settings.googleMapsUrl,
        facebook: settings.facebookUrl,
        tiktok: settings.tiktokUrl,
        youtube: settings.youtubeUrl,
      },
      announcement: settings.announcement,
      announcementEn: settings.announcementEn,
      footerDesc: settings.footerDesc,
      footerDescEn: settings.footerDescEn,
      defaultLanguage: settings.defaultLanguage || 'vi',
      defaultTheme: settings.defaultTheme || 'light',
      fontPreset: settings.fontPreset || 'sans-be-vietnam',
      lightBgHex: settings.lightBgHex || '#F6F3EC',
      lightAccentHex: settings.lightAccentHex || '#233B2D',
      darkBgHex: settings.darkBgHex || '#131613',
      darkAccentHex:
        !settings.darkAccentHex || settings.darkAccentHex.toUpperCase() === '#4C9A67'
          ? '#3A5E49'
          : settings.darkAccentHex,
      enableAnimations: settings.enableAnimations ?? true,
      motionIntensity: (settings as any).motionIntensity || 'VIVID',

      // Marketing & Tracking
      gaMeasurementId: settings.gaMeasurementId || '',
      gtmContainerId: settings.gtmContainerId || '',
      gscVerification: settings.gscVerification || '',
      facebookPixelId: settings.facebookPixelId || '',
      tiktokPixelId: settings.tiktokPixelId || '',

      // Quick Chat & Support Channels
      enableSupportWidget: siteSettings?.enableSupportWidget ?? settings.enableQuickChat ?? true,
      enableQuickChat: siteSettings?.enableSupportWidget ?? settings.enableQuickChat ?? true,
      enableHotline: siteSettings?.enableHotline ?? true,
      hotlineNumber: siteSettings?.hotlineNumber || settings.quickChatPhone || '0382851688',
      enableZalo: siteSettings?.enableZalo ?? true,
      zaloUrl: siteSettings?.zaloUrl || settings.zaloUrl || '',
      enableMessenger: siteSettings?.enableMessenger ?? true,
      messengerUrl: siteSettings?.messengerUrl || settings.messengerUrl || '',
      enableWhatsApp: siteSettings?.enableWhatsApp ?? true,
      quickChatPhone: siteSettings?.hotlineNumber || settings.quickChatPhone || '',
      enableSocialShare: settings.enableSocialShare ?? true,

      // Cinematic Intro Overlay Configuration (120fps)
      enableIntro: settings.enableIntro ?? true,
      introFrequency: settings.introFrequency || 'SESSION',
      introEyebrowVi: settings.introEyebrowVi || 'ĐÔNG GIA NGHĨA • LÂM ĐỒNG • HẺM 437 HÙNG VƯƠNG',
      introEyebrowEn: settings.introEyebrowEn || 'DONG GIA NGHIA • LAM DONG • ALLEY 437 HUNG VUONG',
      introSubtitleVi: settings.introSubtitleVi || 'Cà phê sinh thái bên bờ suối — Xanh sạch & Trong lành',
      introSubtitleEn: settings.introSubtitleEn || 'Streamside Ecological Café — Clean & Lush Sanctuary',

      // Review Showcase Configuration (Module 4)
      reviewDisplayMode: (settings as any).reviewDisplayMode || 'AUTO_RANDOM',
      reviewAutoIntervalSec: (settings as any).reviewAutoIntervalSec ?? 6,

      // Section visibility toggles (Module 3 - Admin ON/OFF)
      showEventsSection: settings.showEventsSection ?? true,
      showHighlightsSection: settings.showHighlightsSection ?? true,

      // International Contacts & Currency
      whatsappUrl: settings.whatsappUrl || 'https://wa.me/84382851688',
      instagramUrl: settings.instagramUrl || 'https://instagram.com/camcuhousedaknong',
      usdExchangeRate: settings.usdExchangeRate ?? 25000,
    };

    return apiSuccess(formatted);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return apiError('Không thể tải cấu hình quán', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req, ['SUPER_ADMIN', 'MARKETING_CONTENT', 'EDITOR', 'SEO_MANAGER']);
    if ('errorResponse' in auth) return auth.errorResponse;
    const user = auth.user;

    const body = await req.json();
    const dataToUpdate: Record<string, unknown> = {};

    if (body.name !== undefined) dataToUpdate.name = body.name;
    if (body.tagline !== undefined) dataToUpdate.tagline = body.tagline;
    if (body.taglineEn !== undefined) dataToUpdate.taglineEn = body.taglineEn;
    if (body.address !== undefined) dataToUpdate.address = body.address;
    if (body.addressEn !== undefined) dataToUpdate.addressEn = body.addressEn;
    if (body.hotlines !== undefined) dataToUpdate.hotlines = JSON.stringify(body.hotlines);
    if (body.email !== undefined) dataToUpdate.email = body.email;
    if (body.hours?.monThu !== undefined) dataToUpdate.monThuHours = body.hours.monThu;
    if (body.hours?.friSun !== undefined) dataToUpdate.friSunHours = body.hours.friSun;
    if (body.hours?.monThuEn !== undefined) dataToUpdate.monThuHoursEn = body.hours.monThuEn;
    if (body.hours?.friSunEn !== undefined) dataToUpdate.friSunHoursEn = body.hours.friSunEn;
    if (body.socialProof !== undefined) dataToUpdate.socialProof = body.socialProof;
    if (body.socialProofEn !== undefined) dataToUpdate.socialProofEn = body.socialProofEn;
    if (body.links?.googleMaps !== undefined) dataToUpdate.googleMapsUrl = body.links.googleMaps;
    if (body.links?.facebook !== undefined) dataToUpdate.facebookUrl = body.links.facebook;
    if (body.links?.tiktok !== undefined) dataToUpdate.tiktokUrl = body.links.tiktok;
    if (body.links?.youtube !== undefined) dataToUpdate.youtubeUrl = body.links.youtube;
    if (body.announcement !== undefined) dataToUpdate.announcement = body.announcement;
    if (body.announcementEn !== undefined) dataToUpdate.announcementEn = body.announcementEn;
    if (body.footerDesc !== undefined) dataToUpdate.footerDesc = body.footerDesc;
    if (body.footerDescEn !== undefined) dataToUpdate.footerDescEn = body.footerDescEn;
    if (body.defaultLanguage !== undefined) dataToUpdate.defaultLanguage = body.defaultLanguage;
    if (body.defaultTheme !== undefined) dataToUpdate.defaultTheme = body.defaultTheme;
    if (body.fontPreset !== undefined) {
      const allowedPresets = ['sans-be-vietnam', 'sans-jakarta', 'sans-inter', 'serif-editorial'];
      if (allowedPresets.includes(body.fontPreset)) {
        dataToUpdate.fontPreset = body.fontPreset;
      }
    }
    if (body.lightBgHex !== undefined) dataToUpdate.lightBgHex = body.lightBgHex;
    if (body.lightAccentHex !== undefined) dataToUpdate.lightAccentHex = body.lightAccentHex;
    if (body.darkBgHex !== undefined) dataToUpdate.darkBgHex = body.darkBgHex;
    if (body.darkAccentHex !== undefined) dataToUpdate.darkAccentHex = body.darkAccentHex;
    if (body.enableAnimations !== undefined) dataToUpdate.enableAnimations = Boolean(body.enableAnimations);
    if (body.motionIntensity !== undefined) {
      const allowed = ['OFF', 'SUBTLE', 'VIVID'];
      if (allowed.includes(body.motionIntensity)) {
        dataToUpdate.motionIntensity = body.motionIntensity;
      }
    }

    // Marketing & Tracking
    if (body.gaMeasurementId !== undefined) dataToUpdate.gaMeasurementId = body.gaMeasurementId;
    if (body.gtmContainerId !== undefined) dataToUpdate.gtmContainerId = body.gtmContainerId;
    if (body.gscVerification !== undefined) {
      const cleanGsc = extractGoogleSiteVerificationToken(body.gscVerification);
      dataToUpdate.gscVerification = cleanGsc;
      try {
        await saveIntegrationInDb('search_console_verification', cleanGsc, {
          name: 'Search Console Mã Xác Minh (google-site-verification)',
          isSecret: false,
          status: cleanGsc ? 'connected' : 'unconfigured',
          statusMessage: cleanGsc ? 'Đã xác minh' : 'Chưa cấu hình',
        });
        revalidateIntegrationsCache();
      } catch (e) {
        console.warn('Could not sync gscVerification to IntegrationSetting:', e);
      }
    }
    if (body.facebookPixelId !== undefined) dataToUpdate.facebookPixelId = body.facebookPixelId;
    if (body.tiktokPixelId !== undefined) dataToUpdate.tiktokPixelId = body.tiktokPixelId;

    // Quick Support Widget & Channel Toggles (Sync to SiteSettings)
    const siteSettingsToUpdate: Record<string, unknown> = {};

    if (body.enableSupportWidget !== undefined) {
      const val = Boolean(body.enableSupportWidget);
      siteSettingsToUpdate.enableSupportWidget = val;
      dataToUpdate.enableQuickChat = val;
    } else if (body.enableQuickChat !== undefined) {
      const val = Boolean(body.enableQuickChat);
      siteSettingsToUpdate.enableSupportWidget = val;
      dataToUpdate.enableQuickChat = val;
    }
    if (body.enableHotline !== undefined) siteSettingsToUpdate.enableHotline = Boolean(body.enableHotline);
    if (body.hotlineNumber !== undefined) {
      siteSettingsToUpdate.hotlineNumber = body.hotlineNumber;
      dataToUpdate.quickChatPhone = body.hotlineNumber;
    }
    if (body.enableZalo !== undefined) siteSettingsToUpdate.enableZalo = Boolean(body.enableZalo);
    if (body.zaloUrl !== undefined) {
      siteSettingsToUpdate.zaloUrl = body.zaloUrl;
      dataToUpdate.zaloUrl = body.zaloUrl;
    }
    if (body.enableMessenger !== undefined) siteSettingsToUpdate.enableMessenger = Boolean(body.enableMessenger);
    if (body.messengerUrl !== undefined) {
      siteSettingsToUpdate.messengerUrl = body.messengerUrl;
      dataToUpdate.messengerUrl = body.messengerUrl;
    }
    if (body.enableWhatsApp !== undefined) siteSettingsToUpdate.enableWhatsApp = Boolean(body.enableWhatsApp);
    if (body.whatsappUrl !== undefined) {
      siteSettingsToUpdate.whatsappUrl = body.whatsappUrl;
      dataToUpdate.whatsappUrl = body.whatsappUrl;
    }
    if (body.quickChatPhone !== undefined && !body.hotlineNumber) {
      siteSettingsToUpdate.hotlineNumber = body.quickChatPhone;
      dataToUpdate.quickChatPhone = body.quickChatPhone;
    }
    if (body.enableSocialShare !== undefined) dataToUpdate.enableSocialShare = Boolean(body.enableSocialShare);

    // Sync brand/SEO info if provided
    if (body.name !== undefined) siteSettingsToUpdate.brandNameVi = body.name;
    if (body.tagline !== undefined) siteSettingsToUpdate.taglineVi = body.tagline;
    if (body.taglineEn !== undefined) siteSettingsToUpdate.taglineEn = body.taglineEn;
    if (body.address !== undefined) siteSettingsToUpdate.addressVi = body.address;
    if (body.addressEn !== undefined) siteSettingsToUpdate.addressEn = body.addressEn;
    if (body.email !== undefined) siteSettingsToUpdate.email = body.email;
    if (body.links?.googleMaps !== undefined) siteSettingsToUpdate.googleMapsUrl = body.links.googleMaps;
    if (body.links?.facebook !== undefined) siteSettingsToUpdate.facebookUrl = body.links.facebook;
    if (body.links?.tiktok !== undefined) siteSettingsToUpdate.tiktokUrl = body.links.tiktok;
    if (body.links?.youtube !== undefined) siteSettingsToUpdate.youtubeUrl = body.links.youtube;
    if (body.gaMeasurementId !== undefined) siteSettingsToUpdate.ga4MeasurementId = body.gaMeasurementId;
    if (body.gscVerification !== undefined) siteSettingsToUpdate.gscVerificationCode = body.gscVerification;
    if (body.facebookPixelId !== undefined) siteSettingsToUpdate.metaPixelId = body.facebookPixelId;
    if (body.tiktokPixelId !== undefined) siteSettingsToUpdate.tiktokPixelId = body.tiktokPixelId;

    // Cinematic Intro Overlay Configuration (120fps)
    if (body.enableIntro !== undefined) dataToUpdate.enableIntro = Boolean(body.enableIntro);
    if (body.introFrequency !== undefined) dataToUpdate.introFrequency = body.introFrequency;
    if (body.introEyebrowVi !== undefined) dataToUpdate.introEyebrowVi = body.introEyebrowVi;
    if (body.introEyebrowEn !== undefined) dataToUpdate.introEyebrowEn = body.introEyebrowEn;
    if (body.introSubtitleVi !== undefined) dataToUpdate.introSubtitleVi = body.introSubtitleVi;
    if (body.introSubtitleEn !== undefined) dataToUpdate.introSubtitleEn = body.introSubtitleEn;

    // Review Showcase Configuration (Module 4)
    if (body.reviewDisplayMode !== undefined) {
      const allowedModes = ['AUTO_RANDOM', 'MANUAL'];
      if (allowedModes.includes(body.reviewDisplayMode)) {
        (dataToUpdate as any).reviewDisplayMode = body.reviewDisplayMode;
      }
    }
    if (body.reviewAutoIntervalSec !== undefined) {
      const sec = Math.min(30, Math.max(3, Number(body.reviewAutoIntervalSec) || 6));
      (dataToUpdate as any).reviewAutoIntervalSec = sec;
    }

    // Section visibility toggles (Module 3 - Admin ON/OFF)
    if (body.showEventsSection !== undefined) dataToUpdate.showEventsSection = Boolean(body.showEventsSection);
    if (body.showHighlightsSection !== undefined) dataToUpdate.showHighlightsSection = Boolean(body.showHighlightsSection);

    // International Contacts & Currency
    if (body.whatsappUrl !== undefined) dataToUpdate.whatsappUrl = body.whatsappUrl;
    if (body.instagramUrl !== undefined) dataToUpdate.instagramUrl = body.instagramUrl;
    if (body.usdExchangeRate !== undefined) dataToUpdate.usdExchangeRate = Number(body.usdExchangeRate) || 25000;

    const [updated] = await Promise.all([
      prisma.storeSettings.update({
        where: { id: 'default' },
        data: dataToUpdate,
      }),
      Object.keys(siteSettingsToUpdate).length > 0
        ? prisma.siteSettings.upsert({
            where: { id: 'default' },
            update: siteSettingsToUpdate,
            create: {
              id: 'default',
              ...siteSettingsToUpdate,
            } as any,
          }).catch((err) => {
            console.warn('Sync to siteSettings warning:', err);
          })
        : Promise.resolve(null),
    ]);

    if (body.showEventsSection !== undefined || body.showHighlightsSection !== undefined) {
      await prisma.systemLog.create({
        data: {
          level: 'INFO',
          category: 'CMS',
          action: 'UPDATE_SECTION_VISIBILITY',
          details: `Cập nhật hiển thị mục: Sự kiện = ${updated.showEventsSection ? 'Bật' : 'Tắt'}, Điểm nổi bật = ${updated.showHighlightsSection ? 'Bật' : 'Tắt'}`,
          adminUsername: user.username,
        },
      });
    }

    if (body.reviewDisplayMode !== undefined || body.reviewAutoIntervalSec !== undefined) {
      await prisma.systemLog.create({
        data: {
          level: 'INFO',
          category: 'CMS',
          action: 'UPDATE_REVIEW_SHOWCASE_SETTINGS',
          details: `Cập nhật cấu hình hiển thị đánh giá: Chế độ ${(dataToUpdate as any).reviewDisplayMode || updated.reviewDisplayMode}, Chu kỳ ${(dataToUpdate as any).reviewAutoIntervalSec || updated.reviewAutoIntervalSec}s`,
          adminUsername: user.username,
        },
      });
    }

    if (body.fontPreset !== undefined) {
      await prisma.systemLog.create({
        data: {
          level: 'INFO',
          category: 'CMS',
          action: 'UPDATE_FONT_PRESET',
          details: `Đổi phông chữ website sang preset: ${body.fontPreset}`,
          adminUsername: user.username,
        },
      });
    }

    const formatted = {
      name: updated.name,
      tagline: updated.tagline,
      taglineEn: updated.taglineEn,
      address: updated.address,
      addressEn: updated.addressEn,
      hotlines: JSON.parse(updated.hotlines || '[]'),
      email: updated.email,
      hours: {
        monThu: updated.monThuHours,
        friSun: updated.friSunHours,
        monThuEn: updated.monThuHoursEn,
        friSunEn: updated.friSunHoursEn,
        timezone: updated.timezone,
      },
      socialProof: updated.socialProof,
      socialProofEn: updated.socialProofEn,
      links: {
        googleMaps: updated.googleMapsUrl,
        facebook: updated.facebookUrl,
        tiktok: updated.tiktokUrl,
        youtube: updated.youtubeUrl,
      },
      announcement: updated.announcement,
      announcementEn: updated.announcementEn,
      footerDesc: updated.footerDesc,
      footerDescEn: updated.footerDescEn,
      defaultLanguage: updated.defaultLanguage,
      defaultTheme: updated.defaultTheme,
      fontPreset: updated.fontPreset || 'sans-be-vietnam',
      lightBgHex: updated.lightBgHex,
      lightAccentHex: updated.lightAccentHex,
      darkBgHex: updated.darkBgHex,
      darkAccentHex: updated.darkAccentHex,
      enableAnimations: updated.enableAnimations ?? true,
      motionIntensity: (updated as any).motionIntensity || 'VIVID',

      // Marketing & Tracking
      gaMeasurementId: updated.gaMeasurementId || '',
      gtmContainerId: updated.gtmContainerId || '',
      gscVerification: updated.gscVerification || '',
      facebookPixelId: updated.facebookPixelId || '',
      tiktokPixelId: updated.tiktokPixelId || '',

      // Quick Chat & Social
      enableQuickChat: updated.enableQuickChat ?? true,
      zaloUrl: updated.zaloUrl || '',
      messengerUrl: updated.messengerUrl || '',
      quickChatPhone: updated.quickChatPhone || '',
      enableSocialShare: updated.enableSocialShare ?? true,

      // Cinematic Intro Overlay Configuration (120fps)
      enableIntro: updated.enableIntro ?? true,
      introFrequency: updated.introFrequency || 'SESSION',
      introEyebrowVi: updated.introEyebrowVi || 'ĐÔNG GIA NGHĨA • LÂM ĐỒNG • HẺM 437 HÙNG VƯƠNG',
      introEyebrowEn: updated.introEyebrowEn || 'DONG GIA NGHIA • LAM DONG • ALLEY 437 HUNG VUONG',
      introSubtitleVi: updated.introSubtitleVi || 'Cà phê sinh thái bên bờ suối — Xanh sạch & Trong lành',
      introSubtitleEn: updated.introSubtitleEn || 'Streamside Ecological Café — Clean & Lush Sanctuary',

      // Review Showcase Configuration (Module 4)
      reviewDisplayMode: (updated as any).reviewDisplayMode || 'AUTO_RANDOM',
      reviewAutoIntervalSec: (updated as any).reviewAutoIntervalSec ?? 6,

      // Section visibility toggles (Module 3 - Admin ON/OFF)
      showEventsSection: updated.showEventsSection ?? true,
      showHighlightsSection: updated.showHighlightsSection ?? true,

      // International Contacts & Currency
      whatsappUrl: updated.whatsappUrl || 'https://wa.me/84382851688',
      instagramUrl: updated.instagramUrl || 'https://instagram.com/camcuhousedaknong',
      usdExchangeRate: updated.usdExchangeRate ?? 25000,
    };

    revalidatePath('/', 'layout');

    return apiSuccess(formatted, { message: 'Cập nhật cấu hình quán thành công' });
  } catch (error: any) {
    console.error('Error updating settings:', error);
    return apiError(error.message || 'Lỗi cập nhật cấu hình quán', 500);
  }
}
