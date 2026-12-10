import { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireAuth } from '@/lib/auth';
import { logAction } from '@/lib/logger';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

function toJsonField(val: unknown): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (val === undefined) return undefined;
  if (val === null) return Prisma.JsonNull;
  return val as Prisma.InputJsonValue;
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, 'SUPER_ADMIN');
  if ('errorResponse' in auth) return auth.errorResponse;

  try {
    const body = await req.json();
    const { backupPayload } = body;

    if (!backupPayload || !backupPayload.data) {
      return apiError('Dữ liệu khôi phục không hợp lệ hoặc thiếu payload', 400);
    }

    const { data } = backupPayload;

    // Interactive transaction with extended timeout for full multi-table restore
    await prisma.$transaction(
      async (tx) => {
        // =====================================================================
        // LEVEL 0: Single-row global settings & configs (no FK dependencies)
        // =====================================================================
        if (data.settings) {
          const { id, ...settingsData } = data.settings;
          const existing = await tx.storeSettings.findFirst();
          if (existing) {
            await tx.storeSettings.update({
              where: { id: existing.id },
              data: settingsData,
            });
          } else {
            await tx.storeSettings.create({
              data: { id: id || 'default', ...settingsData },
            });
          }
        }

        if (data.siteSettings) {
          const { id, ...siteSettingsData } = data.siteSettings;
          const existing = await tx.siteSettings.findFirst();
          if (existing) {
            await tx.siteSettings.update({
              where: { id: existing.id },
              data: siteSettingsData,
            });
          } else {
            await tx.siteSettings.create({
              data: { id: id || 'default', ...siteSettingsData },
            });
          }
        }

        if (data.integrationSettings) {
          const { id, encryptedKeysJson, statusJson, ...rest } = data.integrationSettings;
          const integrationData = {
            ...rest,
            ...(encryptedKeysJson !== undefined ? { encryptedKeysJson: toJsonField(encryptedKeysJson) } : {}),
            ...(statusJson !== undefined ? { statusJson: toJsonField(statusJson) } : {}),
          };
          const existing = await tx.integrationSetting.findFirst();
          if (existing) {
            await tx.integrationSetting.update({
              where: { id: existing.id },
              data: integrationData,
            });
          } else {
            await tx.integrationSetting.create({
              data: { id: id || 'default', ...integrationData },
            });
          }
        }

        if (data.commerceSettings) {
          const { id, ...commerceData } = data.commerceSettings;
          const existing = await tx.commerceSettings.findFirst();
          if (existing) {
            await tx.commerceSettings.update({
              where: { id: existing.id },
              data: commerceData,
            });
          } else {
            await tx.commerceSettings.create({
              data: { id: id || 'commerce-settings', ...commerceData },
            });
          }
        }

        if (data.content) {
          const {
            id,
            homeSectionOrder,
            aboutSectionOrder,
            spaceSectionOrder,
            menuSectionOrder,
            reviewsSectionOrder,
            newsSectionOrder,
            contactSectionOrder,
            sectionLayouts,
            sectionVisibility,
            aboutCommitments,
            spaceZones,
            ...restContent
          } = data.content;
          const contentData = {
            ...restContent,
            ...(homeSectionOrder !== undefined ? { homeSectionOrder: toJsonField(homeSectionOrder) } : {}),
            ...(aboutSectionOrder !== undefined ? { aboutSectionOrder: toJsonField(aboutSectionOrder) } : {}),
            ...(spaceSectionOrder !== undefined ? { spaceSectionOrder: toJsonField(spaceSectionOrder) } : {}),
            ...(menuSectionOrder !== undefined ? { menuSectionOrder: toJsonField(menuSectionOrder) } : {}),
            ...(reviewsSectionOrder !== undefined ? { reviewsSectionOrder: toJsonField(reviewsSectionOrder) } : {}),
            ...(newsSectionOrder !== undefined ? { newsSectionOrder: toJsonField(newsSectionOrder) } : {}),
            ...(contactSectionOrder !== undefined ? { contactSectionOrder: toJsonField(contactSectionOrder) } : {}),
            ...(sectionLayouts !== undefined ? { sectionLayouts: toJsonField(sectionLayouts) } : {}),
            ...(sectionVisibility !== undefined ? { sectionVisibility: toJsonField(sectionVisibility) } : {}),
            ...(aboutCommitments !== undefined ? { aboutCommitments: toJsonField(aboutCommitments) } : {}),
            ...(spaceZones !== undefined ? { spaceZones: toJsonField(spaceZones) } : {}),
          };
          const existing = await tx.siteContent.findFirst();
          if (existing) {
            await tx.siteContent.update({
              where: { id: existing.id },
              data: contentData,
            });
          } else {
            await tx.siteContent.create({
              data: { id: id || 'default', ...contentData },
            });
          }
        }

        if (data.gmailConfig) {
          const { id, ...gmailData } = data.gmailConfig;
          const existingGmail = await tx.gmailConfig.findFirst();
          if (existingGmail) {
            await tx.gmailConfig.update({
              where: { id: existingGmail.id },
              data: gmailData,
            });
          } else {
            await tx.gmailConfig.create({
              data: { id: id || 'default', ...gmailData },
            });
          }
        }

        if (data.antiSpamConfig) {
          const { id, ...spamData } = data.antiSpamConfig;
          const existingSpam = await tx.antiSpamConfig.findFirst();
          if (existingSpam) {
            await tx.antiSpamConfig.update({
              where: { id: existingSpam.id },
              data: spamData,
            });
          } else {
            await tx.antiSpamConfig.create({
              data: { id: id || 'default', ...spamData },
            });
          }
        }

        // =====================================================================
        // LEVEL 1: Independent CMS, SEO, Security & Lookup tables
        // =====================================================================
        if (Array.isArray(data.pageConfigs)) {
          for (const pc of data.pageConfigs) {
            const { id, sections, ...pcRest } = pc;
            const payload = {
              ...pcRest,
              sections: toJsonField(sections ?? {}) as Prisma.InputJsonValue,
            };
            const existingByKey = pc.pageKey
              ? await tx.pageConfig.findUnique({ where: { pageKey: pc.pageKey } })
              : null;
            const existingById = !existingByKey && id
              ? await tx.pageConfig.findUnique({ where: { id } })
              : null;
            const matched = existingByKey || existingById;
            if (matched) {
              await tx.pageConfig.update({ where: { id: matched.id }, data: payload });
            } else {
              await tx.pageConfig.create({ data: { ...(id ? { id } : {}), ...payload } });
            }
          }
        }

        const categoryIdMap = new Map<string, string>();
        if (Array.isArray(data.menuCategories)) {
          for (const cat of data.menuCategories) {
            const { items: _items, ...catData } = cat;
            void _items;
            const existingBySlug = cat.slug
              ? await tx.menuCategory.findUnique({ where: { slug: cat.slug } })
              : null;
            const existingById = cat.id
              ? await tx.menuCategory.findUnique({ where: { id: cat.id } })
              : null;
            const matched = existingBySlug || existingById;
            if (matched) {
              const { id: _cid, ...catUpdate } = catData;
              void _cid;
              const saved = await tx.menuCategory.update({
                where: { id: matched.id },
                data: catUpdate,
              });
              if (cat.id) categoryIdMap.set(cat.id, saved.id);
            } else {
              const saved = await tx.menuCategory.create({ data: catData });
              if (cat.id) categoryIdMap.set(cat.id, saved.id);
            }
          }
        }

        if (Array.isArray(data.productOptionGroups)) {
          for (const grp of data.productOptionGroups) {
            const { id, options, ...grpRest } = grp;
            const payload = {
              ...grpRest,
              options: (options ?? []) as Prisma.InputJsonValue,
            };
            await tx.productOptionGroup.upsert({
              where: { id },
              update: payload,
              create: { id, ...payload },
            });
          }
        }

        if (Array.isArray(data.galleryPlates)) {
          for (const plate of data.galleryPlates) {
            const { id, ...plateRest } = plate;
            const filters: Array<{ id?: string; code?: string }> = [];
            if (id) filters.push({ id });
            if (plate.code) filters.push({ code: plate.code });
            const existing = filters.length > 0
              ? await tx.galleryPlate.findFirst({ where: { OR: filters } })
              : null;
            if (existing) {
              const safePlateUpdate = { ...plateRest };
              if (plate.code && plate.code !== existing.code) {
                const codeOwner = await tx.galleryPlate.findUnique({ where: { code: plate.code } });
                if (codeOwner && codeOwner.id !== existing.id) {
                  delete (safePlateUpdate as Record<string, unknown>).code;
                }
              }
              await tx.galleryPlate.update({
                where: { id: existing.id },
                data: safePlateUpdate,
              });
            } else {
              await tx.galleryPlate.create({
                data: {
                  ...(id ? { id } : {}),
                  ...plateRest,
                  code: plate.code || id,
                },
              });
            }
          }
        }

        if (Array.isArray(data.spatialFigures)) {
          for (const fig of data.spatialFigures) {
            const { id, ...figRest } = fig;
            await tx.spatialFigure.upsert({
              where: { id },
              update: figRest,
              create: { id, ...figRest },
            });
          }
        }

        if (Array.isArray(data.posts)) {
          for (const post of data.posts) {
            const { id, ...postRest } = post;
            const existingBySlug = post.slug
              ? await tx.post.findUnique({ where: { slug: post.slug } })
              : null;
            const existingById = !existingBySlug && id
              ? await tx.post.findUnique({ where: { id } })
              : null;
            const matched = existingBySlug || existingById;
            if (matched) {
              await tx.post.update({ where: { id: matched.id }, data: postRest });
            } else {
              await tx.post.create({ data: { ...(id ? { id } : {}), ...postRest } });
            }
          }
        }

        if (Array.isArray(data.eventPosts)) {
          for (const post of data.eventPosts) {
            const { id, ...postRest } = post;
            await tx.eventPost.upsert({
              where: { id },
              update: postRest,
              create: { id, ...postRest },
            });
          }
        }

        if (Array.isArray(data.faqItems)) {
          for (const faq of data.faqItems) {
            const { id, ...faqRest } = faq;
            await tx.faqItem.upsert({
              where: { id },
              update: faqRest,
              create: { id, ...faqRest },
            });
          }
        }

        if (Array.isArray(data.legalPages)) {
          for (const lp of data.legalPages) {
            const { id, ...lpRest } = lp;
            const existingBySlug = lp.slug
              ? await tx.legalPage.findUnique({ where: { slug: lp.slug } })
              : null;
            const existingById = !existingBySlug && id
              ? await tx.legalPage.findUnique({ where: { id } })
              : null;
            const matched = existingBySlug || existingById;
            if (matched) {
              await tx.legalPage.update({ where: { id: matched.id }, data: lpRest });
            } else {
              await tx.legalPage.create({ data: { ...(id ? { id } : {}), ...lpRest } });
            }
          }
        }

        if (Array.isArray(data.staticPages)) {
          for (const page of data.staticPages) {
            const { id, ...pageRest } = page;
            const existingBySlug = page.slug
              ? await tx.staticPage.findUnique({ where: { slug: page.slug } })
              : null;
            const existingById = !existingBySlug && id
              ? await tx.staticPage.findUnique({ where: { id } })
              : null;
            const matched = existingBySlug || existingById;
            if (matched) {
              await tx.staticPage.update({ where: { id: matched.id }, data: pageRest });
            } else {
              await tx.staticPage.create({ data: { ...(id ? { id } : {}), ...pageRest } });
            }
          }
        }

        if (Array.isArray(data.milestones)) {
          for (const m of data.milestones) {
            const { id, ...mRest } = m;
            await tx.milestone.upsert({
              where: { id },
              update: mRest,
              create: { id, ...mRest },
            });
          }
        }

        if (Array.isArray(data.highlightStories)) {
          for (const story of data.highlightStories) {
            const { id, ...storyRest } = story;
            await tx.highlightStory.upsert({
              where: { id },
              update: storyRest,
              create: { id, ...storyRest },
            });
          }
        }

        if (Array.isArray(data.teamMembers)) {
          for (const member of data.teamMembers) {
            const { id, ...memberRest } = member;
            await tx.teamMember.upsert({
              where: { id },
              update: memberRest,
              create: { id, ...memberRest },
            });
          }
        }

        if (Array.isArray(data.mediaAssets)) {
          for (const asset of data.mediaAssets) {
            const { id, ...assetRest } = asset;
            await tx.mediaAsset.upsert({
              where: { id },
              update: assetRest,
              create: { id, ...assetRest },
            });
          }
        }

        if (Array.isArray(data.pageSeos)) {
          for (const seo of data.pageSeos) {
            const { id, ...seoRest } = seo;
            const existingByRoute = seo.route
              ? await tx.pageSeo.findUnique({ where: { route: seo.route } })
              : null;
            const existingById = !existingByRoute && id
              ? await tx.pageSeo.findUnique({ where: { id } })
              : null;
            const matched = existingByRoute || existingById;
            if (matched) {
              await tx.pageSeo.update({ where: { id: matched.id }, data: seoRest });
            } else {
              await tx.pageSeo.create({ data: { ...(id ? { id } : {}), ...seoRest } });
            }
          }
        }

        if (Array.isArray(data.redirectRules)) {
          for (const rule of data.redirectRules) {
            const { id, ...ruleRest } = rule;
            const existingBySource = rule.sourcePath
              ? await tx.redirectRule.findUnique({ where: { sourcePath: rule.sourcePath } })
              : null;
            const existingById = !existingBySource && id
              ? await tx.redirectRule.findUnique({ where: { id } })
              : null;
            const matched = existingBySource || existingById;
            if (matched) {
              await tx.redirectRule.update({ where: { id: matched.id }, data: ruleRest });
            } else if (rule.sourcePath || id) {
              await tx.redirectRule.create({ data: { ...(id ? { id } : {}), ...ruleRest } });
            }
          }
        }

        if (Array.isArray(data.gmailRecipients)) {
          for (const rec of data.gmailRecipients) {
            const { id, ...recRest } = rec;
            const existingByEmail = rec.email
              ? await tx.gmailRecipient.findUnique({ where: { email: rec.email } })
              : null;
            const existingById = !existingByEmail && id
              ? await tx.gmailRecipient.findUnique({ where: { id } })
              : null;
            const matched = existingByEmail || existingById;
            if (matched) {
              await tx.gmailRecipient.update({ where: { id: matched.id }, data: recRest });
            } else {
              await tx.gmailRecipient.create({ data: { ...(id ? { id } : {}), ...recRest } });
            }
          }
        }

        if (Array.isArray(data.blockedIps)) {
          for (const b of data.blockedIps) {
            const { id, ...bRest } = b;
            const existingByIp = b.ipAddress
              ? await tx.blockedIp.findUnique({ where: { ipAddress: b.ipAddress } })
              : null;
            const existingById = !existingByIp && id
              ? await tx.blockedIp.findUnique({ where: { id } })
              : null;
            const matched = existingByIp || existingById;
            if (matched) {
              await tx.blockedIp.update({ where: { id: matched.id }, data: bRest });
            } else {
              await tx.blockedIp.create({ data: { ...(id ? { id } : {}), ...bRest } });
            }
          }
        }

        if (Array.isArray(data.reservationInquiries)) {
          for (const inq of data.reservationInquiries) {
            const { id, ...inqRest } = inq;
            await tx.reservationInquiry.upsert({
              where: { id },
              update: inqRest,
              create: { id, ...inqRest },
            });
          }
        }

        if (Array.isArray(data.contactSubmissions)) {
          for (const sub of data.contactSubmissions) {
            const { id, ...subRest } = sub;
            await tx.contactSubmission.upsert({
              where: { id },
              update: subRest,
              create: { id, ...subRest },
            });
          }
        }

        if (Array.isArray(data.customerReviews)) {
          for (const rev of data.customerReviews) {
            const { id, ...revRest } = rev;
            await tx.customerReview.upsert({
              where: { id },
              update: revRest,
              create: { id, ...revRest },
            });
          }
        }

        if (Array.isArray(data.guestComments)) {
          for (const com of data.guestComments) {
            const { id, ...comRest } = com;
            await tx.guestComment.upsert({
              where: { id },
              update: comRest,
              create: { id, ...comRest },
            });
          }
        }

        if (Array.isArray(data.vouchers)) {
          for (const v of data.vouchers) {
            const { id, ...vRest } = v;
            const existingByCode = v.code
              ? await tx.voucher.findUnique({ where: { code: v.code } })
              : null;
            const existingById = !existingByCode && id
              ? await tx.voucher.findUnique({ where: { id } })
              : null;
            const matched = existingByCode || existingById;
            if (matched) {
              await tx.voucher.update({ where: { id: matched.id }, data: vRest });
            } else {
              await tx.voucher.create({ data: { ...(id ? { id } : {}), ...vRest } });
            }
          }
        }

        if (Array.isArray(data.shippingZones)) {
          for (const sz of data.shippingZones) {
            const { id, ...szRest } = sz;
            await tx.shippingZone.upsert({
              where: { id },
              update: szRest,
              create: { id, ...szRest },
            });
          }
        }

        if (Array.isArray(data.newsletterSubscribers)) {
          for (const ns of data.newsletterSubscribers) {
            const { id, ...nsRest } = ns;
            const existingByEmail = ns.email
              ? await tx.newsletterSubscriber.findUnique({ where: { email: ns.email } })
              : null;
            const existingById = !existingByEmail && id
              ? await tx.newsletterSubscriber.findUnique({ where: { id } })
              : null;
            const matched = existingByEmail || existingById;
            if (matched) {
              await tx.newsletterSubscriber.update({ where: { id: matched.id }, data: nsRest });
            } else {
              await tx.newsletterSubscriber.create({ data: { ...(id ? { id } : {}), ...nsRest } });
            }
          }
        }

        // =====================================================================
        // LEVEL 2: MenuItem -> ProductVariant & StockMovement (FK -> MenuCategory/MenuItem)
        // =====================================================================
        const validMenuItemIds = new Set<string>(
          (await tx.menuItem.findMany({ select: { id: true } })).map((m) => m.id)
        );
        const existingCategoryIds = new Set<string>(
          (await tx.menuCategory.findMany({ select: { id: true } })).map((c) => c.id)
        );

        if (Array.isArray(data.menuItems)) {
          for (const item of data.menuItems) {
            const {
              id,
              category: _cat,
              variantsList: _vl,
              stockMovements: _sm,
              optionGroups,
              categoryId,
              ...itemRest
            } = item;
            void _cat;
            void _vl;
            void _sm;

            const resolvedCategoryId = categoryIdMap.get(categoryId) ?? categoryId;
            if (!existingCategoryIds.has(resolvedCategoryId)) {
              continue; // Avoid FK failure if category does not exist
            }

            const payload = {
              ...itemRest,
              categoryId: resolvedCategoryId,
              ...(optionGroups !== undefined ? { optionGroups: toJsonField(optionGroups) } : {}),
            };

            await tx.menuItem.upsert({
              where: { id },
              update: payload,
              create: { id, ...payload },
            });
            validMenuItemIds.add(id);
          }
        }

        if (Array.isArray(data.productVariants)) {
          for (const pv of data.productVariants) {
            const { id, menuItem: _mi, ...pvRest } = pv;
            void _mi;
            if (!validMenuItemIds.has(pvRest.menuItemId)) continue;
            await tx.productVariant.upsert({
              where: { id },
              update: pvRest,
              create: { id, ...pvRest },
            });
          }
        }

        if (Array.isArray(data.stockMovements)) {
          for (const sm of data.stockMovements) {
            const { id, menuItem: _mi, ...smRest } = sm;
            void _mi;
            if (!validMenuItemIds.has(smRest.menuItemId)) continue;
            await tx.stockMovement.upsert({
              where: { id },
              update: smRest,
              create: { id, ...smRest },
            });
          }
        }

        // =====================================================================
        // LEVEL 3: Customer CRM & Child Tables (FK -> Customer)
        // =====================================================================
        const customerIdMap = new Map<string, string>();
        const validCustomerIds = new Set<string>(
          (await tx.customer.findMany({ select: { id: true } })).map((c) => c.id)
        );

        if (Array.isArray(data.customers)) {
          for (const cust of data.customers) {
            const {
              id,
              addresses: _a,
              wishlists: _w,
              orders: _o,
              loyaltyLogs: _l,
              ...custRest
            } = cust;
            void _a;
            void _w;
            void _o;
            void _l;

            let matched = id ? await tx.customer.findUnique({ where: { id } }) : null;
            if (!matched && custRest.email) {
              matched = await tx.customer.findUnique({ where: { email: custRest.email } });
            }
            if (!matched && custRest.phone) {
              matched = await tx.customer.findUnique({ where: { phone: custRest.phone } });
            }

            if (matched) {
              const safeCustUpdate = { ...custRest };
              if (custRest.email && custRest.email !== matched.email) {
                const emailOwner = await tx.customer.findUnique({ where: { email: custRest.email } });
                if (emailOwner && emailOwner.id !== matched.id) {
                  delete (safeCustUpdate as Record<string, unknown>).email;
                }
              }
              if (custRest.phone && custRest.phone !== matched.phone) {
                const phoneOwner = await tx.customer.findUnique({ where: { phone: custRest.phone } });
                if (phoneOwner && phoneOwner.id !== matched.id) {
                  delete (safeCustUpdate as Record<string, unknown>).phone;
                }
              }
              const saved = await tx.customer.update({
                where: { id: matched.id },
                data: safeCustUpdate,
              });
              if (id) customerIdMap.set(id, saved.id);
              validCustomerIds.add(saved.id);
            } else {
              const saved = await tx.customer.create({
                data: { ...(id ? { id } : {}), ...custRest },
              });
              if (id) customerIdMap.set(id, saved.id);
              validCustomerIds.add(saved.id);
            }
          }
        }

        if (Array.isArray(data.customerAddresses)) {
          for (const addr of data.customerAddresses) {
            const { id, customer: _c, customerId, ...addrRest } = addr;
            void _c;
            const resolvedCustomerId = customerIdMap.get(customerId) ?? customerId;
            if (!validCustomerIds.has(resolvedCustomerId)) continue;
            await tx.customerAddress.upsert({
              where: { id },
              update: { ...addrRest, customerId: resolvedCustomerId },
              create: { id, ...addrRest, customerId: resolvedCustomerId },
            });
          }
        }

        if (Array.isArray(data.customerWishlists)) {
          for (const wl of data.customerWishlists) {
            const { id, customer: _c, customerId, menuItemId, ...wlRest } = wl;
            void _c;
            const resolvedCustomerId = customerIdMap.get(customerId) ?? customerId;
            if (!validCustomerIds.has(resolvedCustomerId)) continue;
            const existingByPair = await tx.customerWishlist.findUnique({
              where: {
                customerId_menuItemId: {
                  customerId: resolvedCustomerId,
                  menuItemId,
                },
              },
            });
            const existingById = !existingByPair && id
              ? await tx.customerWishlist.findUnique({ where: { id } })
              : null;
            const matched = existingByPair || existingById;
            if (matched) {
              await tx.customerWishlist.update({
                where: { id: matched.id },
                data: {
                  ...wlRest,
                  customerId: resolvedCustomerId,
                  menuItemId,
                },
              });
            } else {
              await tx.customerWishlist.create({
                data: {
                  ...(id ? { id } : {}),
                  ...wlRest,
                  customerId: resolvedCustomerId,
                  menuItemId,
                },
              });
            }
          }
        }

        if (Array.isArray(data.loyaltyTransactions)) {
          for (const lt of data.loyaltyTransactions) {
            const { id, customer: _c, customerId, ...ltRest } = lt;
            void _c;
            const resolvedCustomerId = customerIdMap.get(customerId) ?? customerId;
            if (!validCustomerIds.has(resolvedCustomerId)) continue;
            await tx.loyaltyTransaction.upsert({
              where: { id },
              update: { ...ltRest, customerId: resolvedCustomerId },
              create: { id, ...ltRest, customerId: resolvedCustomerId },
            });
          }
        }

        // =====================================================================
        // LEVEL 4: Orders & Child Tables (FK -> Customer, Order)
        // =====================================================================
        const orderIdMap = new Map<string, string>();
        const validOrderIds = new Set<string>(
          (await tx.order.findMany({ select: { id: true } })).map((o) => o.id)
        );

        if (Array.isArray(data.orders)) {
          for (const ord of data.orders) {
            const {
              id,
              customer: _c,
              items: _i,
              payments: _p,
              shipments: _s,
              customerId,
              ...ordRest
            } = ord;
            void _c;
            void _i;
            void _p;
            void _s;

            const mappedCustomerId = customerId ? customerIdMap.get(customerId) ?? customerId : null;
            const resolvedCustomerId =
              mappedCustomerId && validCustomerIds.has(mappedCustomerId) ? mappedCustomerId : null;

            const existingByCode = ordRest.orderCode
              ? await tx.order.findUnique({ where: { orderCode: ordRest.orderCode } })
              : null;
            const existingById = !existingByCode && id
              ? await tx.order.findUnique({ where: { id } })
              : null;
            const matched = existingByCode || existingById;
            const saved = matched
              ? await tx.order.update({
                  where: { id: matched.id },
                  data: { ...ordRest, customerId: resolvedCustomerId },
                })
              : await tx.order.create({
                  data: { ...(id ? { id } : {}), ...ordRest, customerId: resolvedCustomerId },
                });
            if (id) orderIdMap.set(id, saved.id);
            validOrderIds.add(saved.id);
          }
        }

        if (Array.isArray(data.orderItems)) {
          for (const oi of data.orderItems) {
            const { id, order: _o, orderId, selectedOptions, ...oiRest } = oi;
            void _o;
            const resolvedOrderId = orderIdMap.get(orderId) ?? orderId;
            if (!validOrderIds.has(resolvedOrderId)) continue;
            const payload = {
              ...oiRest,
              orderId: resolvedOrderId,
              ...(selectedOptions !== undefined ? { selectedOptions: toJsonField(selectedOptions) } : {}),
            };
            await tx.orderItem.upsert({
              where: { id },
              update: payload,
              create: { id, ...payload },
            });
          }
        }

        if (Array.isArray(data.paymentTransactions)) {
          for (const pt of data.paymentTransactions) {
            const { id, order: _o, orderId, ...ptRest } = pt;
            void _o;
            const resolvedOrderId = orderIdMap.get(orderId) ?? orderId;
            if (!validOrderIds.has(resolvedOrderId)) continue;
            await tx.paymentTransaction.upsert({
              where: { id },
              update: { ...ptRest, orderId: resolvedOrderId },
              create: { id, ...ptRest, orderId: resolvedOrderId },
            });
          }
        }

        if (Array.isArray(data.shipments)) {
          for (const sh of data.shipments) {
            const { id, order: _o, orderId, ...shRest } = sh;
            void _o;
            const resolvedOrderId = orderIdMap.get(orderId) ?? orderId;
            if (!validOrderIds.has(resolvedOrderId)) continue;
            await tx.shipment.upsert({
              where: { id },
              update: { ...shRest, orderId: resolvedOrderId },
              create: { id, ...shRest, orderId: resolvedOrderId },
            });
          }
        }

        // =====================================================================
        // LEVEL 5: AuditLog (FK-safe userId), SystemLog, AnalyticsEvent
        // Note: AdminUser & AdminSession are intentionally NOT overwritten
        // =====================================================================
        if (Array.isArray(data.auditLogs)) {
          const validAdminIds = new Set<string>(
            (await tx.adminUser.findMany({ select: { id: true } })).map((u) => u.id)
          );
          for (const log of data.auditLogs) {
            const { id, user: _u, userId, beforeData, afterData, ...logRest } = log;
            void _u;
            const resolvedUserId = userId && validAdminIds.has(userId) ? userId : null;
            const payload = {
              ...logRest,
              userId: resolvedUserId,
              ...(beforeData !== undefined ? { beforeData: toJsonField(beforeData) } : {}),
              ...(afterData !== undefined ? { afterData: toJsonField(afterData) } : {}),
            };
            await tx.auditLog.upsert({
              where: { id },
              update: payload,
              create: { id, ...payload },
            });
          }
        }

        if (Array.isArray(data.systemLogs)) {
          for (const sl of data.systemLogs) {
            const { id, ...slRest } = sl;
            await tx.systemLog.upsert({
              where: { id },
              update: slRest,
              create: { id, ...slRest },
            });
          }
        }

        if (Array.isArray(data.analyticsEvents)) {
          for (const ev of data.analyticsEvents) {
            const { id, ...evRest } = ev;
            await tx.analyticsEvent.upsert({
              where: { id },
              update: evRest,
              create: { id, ...evRest },
            });
          }
        }
      },
      {
        maxWait: 15000,
        timeout: 60000,
      }
    );

    // Invalidate caches
    try {
      revalidatePath('/', 'layout');
    } catch (e) {
      console.warn('Revalidation notice:', e);
    }

    await logAction({
      level: 'SECURITY',
      action: 'BACKUP_RESTORE',
      actor: auth.user.username,
      details: `Database successfully restored from JSON backup by ${auth.user.username}`,
    });

    return apiSuccess(null, 'Khôi phục cơ sở dữ liệu thành công');
  } catch (error) {
    console.error('Error restoring backup:', error);
    return apiError(
      'Lỗi khôi phục cơ sở dữ liệu: ' + (error instanceof Error ? error.message : String(error)),
      500
    );
  }
}
