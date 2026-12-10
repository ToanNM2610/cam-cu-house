import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiSuccess, apiError } from '@/lib/api-response';
import { requireCommerceEnabled } from '@/lib/commerce-guard';
import { getCustomerSessionUser } from '@/lib/customerAuth';
import { generateVietQrUrl } from '@/lib/vietqr';
import { checkHoneypots, getClientIp, isIpBanned } from '@/lib/antiSpam';

export const dynamic = 'force-dynamic';

function normalizePhone(raw: unknown): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[\s.-]/g, '');
  if (cleaned.startsWith('+84')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('84') && cleaned.length >= 10) return `0${cleaned.slice(2)}`;
  return cleaned;
}

function safeParseJson<T>(raw: unknown): T | null {
  if (!raw) return null;
  if (typeof raw === 'object') return raw as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
  return null;
}

interface NormalizedSelectedOption {
  groupId?: string;
  labelVi: string;
  labelEn?: string;
  priceDelta: number;
}

function resolveOptionGroups(
  menuOptionGroups: unknown,
  globalOptionGroups: Array<{ id: string; nameVi: string; options: unknown }>
): Array<{ id?: string; nameVi?: string; options: Array<{ labelVi?: string; labelEn?: string; name?: string; priceDelta?: number }> }> {
  const groups: Array<{ id?: string; nameVi?: string; options: Array<{ labelVi?: string; labelEn?: string; name?: string; priceDelta?: number }> }> = [];

  const parsedMenu = safeParseJson<unknown>(menuOptionGroups);
  if (Array.isArray(parsedMenu)) {
    for (const entry of parsedMenu) {
      if (typeof entry === 'string') {
        const g = globalOptionGroups.find((grp) => grp.id === entry);
        if (g && Array.isArray(g.options)) {
          groups.push({ id: g.id, nameVi: g.nameVi, options: g.options as any });
        }
      } else if (entry && typeof entry === 'object') {
        const obj = entry as any;
        if (Array.isArray(obj.options)) {
          groups.push({ id: obj.id, nameVi: obj.nameVi, options: obj.options });
        }
      }
    }
  }

  for (const g of globalOptionGroups) {
    if (Array.isArray(g.options) && !groups.some((existing) => existing.id === g.id)) {
      groups.push({ id: g.id, nameVi: g.nameVi, options: g.options as any });
    }
  }

  return groups;
}

export async function POST(req: NextRequest) {
  const block = await requireCommerceEnabled();
  if (block) return block;

  const ip = getClientIp(req);
  const banStatus = await isIpBanned(ip);
  if (banStatus.isBlocked) {
    return apiError(banStatus.reason || 'Địa chỉ IP tạm thời bị hạn chế.', 403);
  }

  try {
    const body = await req.json();
    if (body && typeof body === 'object' && checkHoneypots(body)) {
      return apiError('Yêu cầu không hợp lệ', 400);
    }

    const {
      fulfillmentType = 'DELIVERY',
      scheduledTime,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress,
      shippingZoneId,
      customerNote,
      paymentMethod = 'VIETQR',
      voucherCode,
      items,
    } = body || {};

    const cleanName = String(customerName || '').trim();
    const cleanPhone = normalizePhone(customerPhone);
    const cleanEmail = customerEmail ? String(customerEmail).trim().toLowerCase() : null;

    if (cleanName.length < 2 || !cleanPhone || !Array.isArray(items) || items.length === 0) {
      return apiError('Vui lòng điền họ tên, số điện thoại và chọn ít nhất 1 món', 400);
    }

    if (!/^[0-9]{8,15}$/.test(cleanPhone)) {
      return apiError('Số điện thoại không hợp lệ (8–15 chữ số).', 400);
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return apiError('Địa chỉ Email không hợp lệ.', 400);
    }

    const sessionCustomer = await getCustomerSessionUser(req).catch(() => null);
    if (sessionCustomer && (sessionCustomer.segment === 'BLACKLIST' || !sessionCustomer.isActive)) {
      return apiError(
        'Tài khoản của bạn hiện bị hạn chế đặt hàng trực tuyến. Vui lòng liên hệ Hotline quán.',
        403
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      // Check customer blacklist by normalized phone or email
      const existingByPhone = await tx.customer
        .findUnique({ where: { phone: cleanPhone } })
        .catch(() => null);
      if (existingByPhone && (existingByPhone.segment === 'BLACKLIST' || !existingByPhone.isActive)) {
        throw new Error(
          'Số điện thoại này hiện bị hạn chế đặt hàng trực tuyến. Vui lòng liên hệ Hotline quán.'
        );
      }

      if (cleanEmail) {
        const existingByEmail = await tx.customer
          .findUnique({ where: { email: cleanEmail } })
          .catch(() => null);
        if (existingByEmail && (existingByEmail.segment === 'BLACKLIST' || !existingByEmail.isActive)) {
          throw new Error(
            'Email này hiện bị hạn chế đặt hàng trực tuyến. Vui lòng liên hệ Hotline quán.'
          );
        }
      }

      const orderCode = `CCH-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;

      const globalOptionGroups = await tx.productOptionGroup
        .findMany({ where: { isActive: true }, select: { id: true, nameVi: true, options: true } })
        .catch(() => []);

      let subtotal = 0;
      let costTotal = 0;
      const orderItemsData: any[] = [];

      for (const reqItem of items) {
        if (!reqItem?.menuItemId) {
          throw new Error('Thiếu mã món (menuItemId)');
        }

        const menu = await tx.menuItem.findUnique({
          where: { id: String(reqItem.menuItemId) },
          include: {
            variantsList: {
              where: { isActive: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        });

        if (!menu || !menu.isVisible || !menu.isAvailable || !menu.allowOrdering) {
          throw new Error(`Món "${reqItem.menuItemId}" hiện không khả dụng`);
        }

        const qty = Math.max(1, Math.min(50, Math.round(Number(reqItem.quantity) || 1)));

        // 1. Resolve base unitPrice (ProductVariant -> legacy variants JSON -> MenuItem base/sale price)
        let unitPrice =
          menu.salePriceVnd && menu.salePriceVnd < (menu.priceVnd || menu.price)
            ? menu.salePriceVnd
            : Math.round(menu.priceVnd || menu.price || 0);

        let matchedVariantName: string | null = null;
        const requestedVariantId = reqItem.variantId
          ? String(reqItem.variantId).trim()
          : typeof reqItem.selectedOptions === 'object' && reqItem.selectedOptions && !Array.isArray(reqItem.selectedOptions) && reqItem.selectedOptions.variantId
          ? String(reqItem.selectedOptions.variantId).trim()
          : null;
        const requestedVariantLabel = reqItem.variantName
          ? String(reqItem.variantName).trim()
          : typeof reqItem.selectedOptions === 'string'
          ? reqItem.selectedOptions.trim()
          : null;

        let matchedVariant = requestedVariantId
          ? menu.variantsList.find((v) => v.id === requestedVariantId)
          : undefined;

        if (!matchedVariant && requestedVariantLabel) {
          const lowerLabel = requestedVariantLabel.toLowerCase();
          matchedVariant = menu.variantsList.find(
            (v) =>
              v.nameVi.trim().toLowerCase() === lowerLabel ||
              (v.nameEn && v.nameEn.trim().toLowerCase() === lowerLabel) ||
              (v.sku && v.sku.trim().toLowerCase() === lowerLabel)
          );
        }

        if (matchedVariant) {
          unitPrice =
            matchedVariant.salePriceVnd && matchedVariant.salePriceVnd < matchedVariant.priceVnd
              ? matchedVariant.salePriceVnd
              : matchedVariant.priceVnd;
          matchedVariantName = matchedVariant.nameVi;

          if (menu.trackInventory) {
            const variantUpdate = await tx.productVariant.updateMany({
              where: {
                id: matchedVariant.id,
                isActive: true,
                stockOnHand: { gte: qty },
              },
              data: { stockOnHand: { decrement: qty } },
            });
            if (variantUpdate.count === 0) {
              throw new Error(
                `Phân loại "${matchedVariant.nameVi}" của món "${menu.vietnameseTitle || menu.nameVi}" không đủ tồn kho`
              );
            }
          }
        } else if (requestedVariantLabel) {
          // Check legacy JSON arrays menu.variants & menu.variantsEn: [{ name, price }]
          const legacyVariants = safeParseJson<Array<{ name?: string; nameVi?: string; price?: number; priceVnd?: number }>>(
            menu.variants
          );
          const legacyVariantsEn = safeParseJson<Array<{ name?: string; price?: number; priceVnd?: number }>>(
            menu.variantsEn
          );
          const lowerLabel = requestedVariantLabel.toLowerCase();
          let foundLegacy = Array.isArray(legacyVariants)
            ? legacyVariants.find(
                (lv) =>
                  (lv.name && lv.name.trim().toLowerCase() === lowerLabel) ||
                  (lv.nameVi && lv.nameVi.trim().toLowerCase() === lowerLabel)
              )
            : undefined;
          if (!foundLegacy && Array.isArray(legacyVariantsEn)) {
            const enIdx = legacyVariantsEn.findIndex(
              (lv) => lv.name && lv.name.trim().toLowerCase() === lowerLabel
            );
            if (enIdx !== -1) {
              foundLegacy =
                (Array.isArray(legacyVariants) ? legacyVariants[enIdx] : undefined) ||
                legacyVariantsEn[enIdx];
            }
          }
          if (foundLegacy) {
            const legacyPrice = Math.round(Number(foundLegacy.priceVnd ?? foundLegacy.price ?? 0));
            if (legacyPrice > 0) {
              unitPrice = legacyPrice;
              matchedVariantName = foundLegacy.nameVi || foundLegacy.name || requestedVariantLabel;
            }
          }
        }

        // 2. Resolve ProductOptionGroup priceDelta from server-side definitions when present, or safely sum non-negative deltas
        const rawOptionSelection = (
          Array.isArray(reqItem.selectedOptions)
            ? reqItem.selectedOptions
            : reqItem.selectedOptions &&
              typeof reqItem.selectedOptions === 'object' &&
              Array.isArray(reqItem.selectedOptions.options)
            ? reqItem.selectedOptions.options
            : []
        ).slice(0, 20);

        const verifiedOptions: NormalizedSelectedOption[] = [];
        let optionsDelta = 0;

        if (rawOptionSelection.length > 0) {
          const availableGroups = resolveOptionGroups(menu.optionGroups, globalOptionGroups);
          for (const sel of rawOptionSelection) {
            const selLabel =
              typeof sel === 'string'
                ? sel.trim()
                : String(sel?.labelVi || sel?.label || sel?.name || '').trim();
            const selLabelEn =
              typeof sel === 'object' && sel?.labelEn ? String(sel.labelEn).trim() : undefined;
            const selGroupId =
              typeof sel === 'object' && sel?.groupId ? String(sel.groupId).trim() : undefined;
            if (!selLabel) continue;

            const lowerSel = selLabel.toLowerCase();
            let matchedOpt: { labelVi?: string; labelEn?: string; name?: string; priceDelta?: number } | undefined;
            let matchedGroupId = selGroupId;

            const matchInGroups = (restrictGroup: boolean) => {
              for (const grp of availableGroups) {
                if (restrictGroup && selGroupId && grp.id && grp.id !== selGroupId) continue;
                const found = grp.options.find((opt) => {
                  const lVi = (opt.labelVi || opt.name || '').trim().toLowerCase();
                  const lEn = (opt.labelEn || '').trim().toLowerCase();
                  return lVi === lowerSel || (lEn && lEn === lowerSel);
                });
                if (found) {
                  matchedOpt = found;
                  matchedGroupId = grp.id || selGroupId;
                  return true;
                }
              }
              return false;
            };

            if (!matchInGroups(true) && selGroupId) {
              matchInGroups(false);
            }

            if (matchedOpt) {
              const delta = Math.max(0, Math.round(Number(matchedOpt.priceDelta) || 0));
              optionsDelta += delta;
              verifiedOptions.push({
                ...(matchedGroupId ? { groupId: matchedGroupId } : {}),
                labelVi: matchedOpt.labelVi || matchedOpt.name || selLabel,
                ...(matchedOpt.labelEn ? { labelEn: matchedOpt.labelEn } : selLabelEn ? { labelEn: selLabelEn } : {}),
                priceDelta: delta,
              });
            } else {
              // Option not defined in DB ProductOptionGroup: preserve label & safely sanitize non-negative delta
              const safeFallbackDelta =
                typeof sel === 'object' && sel !== null
                  ? Math.max(0, Math.min(500000, Math.round(Number(sel.priceDelta) || 0)))
                  : 0;
              optionsDelta += safeFallbackDelta;
              verifiedOptions.push({
                ...(selGroupId ? { groupId: selGroupId } : {}),
                labelVi: selLabel,
                ...(selLabelEn ? { labelEn: selLabelEn } : {}),
                priceDelta: safeFallbackDelta,
              });
            }
          }
        }

        const finalUnitPrice = unitPrice + optionsDelta;
        const costPrice = Math.round(menu.costPriceVnd || 0);
        const lineTotal = finalUnitPrice * qty;
        subtotal += lineTotal;
        costTotal += costPrice * qty;

        const storedSelectedOptions = (() => {
          const list: NormalizedSelectedOption[] = [];
          if (matchedVariantName) {
            const alreadyIncluded = verifiedOptions.some(
              (o) => o.labelVi.trim().toLowerCase() === matchedVariantName!.trim().toLowerCase()
            );
            if (!alreadyIncluded) {
              list.push({ labelVi: matchedVariantName, priceDelta: 0 });
            }
          }
          if (verifiedOptions.length > 0) {
            list.push(...verifiedOptions);
          }
          if (list.length > 0) return list;
          return reqItem.selectedOptions || null;
        })();

        orderItemsData.push({
          menuItemId: menu.id,
          itemNameVi: menu.vietnameseTitle || menu.nameVi || menu.name || menu.id,
          itemNameEn: menu.nameEn || null,
          unitPrice: finalUnitPrice,
          costPrice,
          quantity: qty,
          selectedOptions: storedSelectedOptions,
          itemNote: reqItem.itemNote ? String(reqItem.itemNote).slice(0, 300) : null,
          lineTotal,
        });

        // 3. Clean atomic inventory reservation check
        if (menu.trackInventory) {
          const available = (menu.stockQuantity || 0) - (menu.stockReserved || 0);
          if (available < qty) {
            throw new Error(
              `Món "${menu.vietnameseTitle || menu.nameVi}" chỉ còn ${Math.max(0, available)} phần`
            );
          }
          const updatedMenu = await tx.menuItem.update({
            where: { id: menu.id },
            data: { stockReserved: { increment: qty } },
            select: { stockQuantity: true, stockReserved: true, vietnameseTitle: true, nameVi: true },
          });
          if (updatedMenu.stockReserved > updatedMenu.stockQuantity) {
            throw new Error(
              `Món "${updatedMenu.vietnameseTitle || updatedMenu.nameVi}" vừa hết hàng hoặc không đủ số lượng`
            );
          }
          await tx.stockMovement.create({
            data: {
              menuItemId: menu.id,
              type: 'RESERVE',
              quantity: -qty,
              beforeQty: menu.stockQuantity,
              afterQty: menu.stockQuantity,
              note: `Giữ chỗ đơn ${orderCode}`,
              referenceId: orderCode,
            },
          });
        }
      }

      const cs = await tx.commerceSettings
        .findUnique({ where: { id: 'commerce-settings' } })
        .catch(() => null);
      let shippingFee = 0;
      if (fulfillmentType === 'DELIVERY' && shippingZoneId) {
        const zone = await tx.shippingZone.findUnique({ where: { id: String(shippingZoneId) } });
        if (zone && zone.isActive) {
          const freeAt = zone.freeShipThreshold ?? cs?.defaultFreeShipThreshold ?? 300000;
          shippingFee = subtotal >= freeAt ? 0 : zone.fee;
        }
      }

      // 4. Atomic voucher claim inside transaction
      let discountAmount = 0;
      let appliedVoucherCode: string | null = null;
      if (voucherCode && String(voucherCode).trim()) {
        const cleanVoucher = String(voucherCode).trim().toUpperCase();
        const v = await tx.voucher.findUnique({ where: { code: cleanVoucher } });
        const now = new Date();

        if (!v || !v.isActive) {
          throw new Error('Mã giảm giá không tồn tại hoặc đã ngừng áp dụng');
        }
        if (v.startsAt && v.startsAt > now) {
          throw new Error('Mã giảm giá chưa tới thời gian áp dụng');
        }
        if (v.expiresAt && v.expiresAt < now) {
          throw new Error('Mã giảm giá đã hết hạn');
        }
        if (subtotal < v.minOrderAmount) {
          throw new Error(
            `Đơn tối thiểu ${v.minOrderAmount.toLocaleString('vi-VN')}đ để dùng mã ${v.code}`
          );
        }

        const claimed = await tx.voucher.updateMany({
          where:
            v.usageLimit !== null
              ? { id: v.id, isActive: true, usedCount: { lt: v.usageLimit } }
              : { id: v.id, isActive: true, usageLimit: null },
          data: { usedCount: { increment: 1 } },
        });

        if (claimed.count === 0) {
          throw new Error('Mã giảm giá đã hết lượt sử dụng');
        }

        appliedVoucherCode = v.code;
        if (v.discountType === 'PERCENT') {
          discountAmount = Math.round((subtotal * v.discountValue) / 100);
          if (v.maxDiscount && discountAmount > v.maxDiscount) discountAmount = v.maxDiscount;
        } else if (v.discountType === 'FIXED') {
          discountAmount = Math.min(subtotal, v.discountValue);
        } else if (v.discountType === 'FREE_SHIP') {
          shippingFee = 0;
        }
      }

      const vatPct = cs?.vatPercent || 0;
      const taxable = Math.max(0, subtotal - discountAmount);
      const taxAmount = Math.round((taxable * vatPct) / 100);
      const totalAmount = taxable + shippingFee + taxAmount;

      let customer = sessionCustomer
        ? await tx.customer.findUnique({ where: { id: sessionCustomer.id } })
        : existingByPhone;

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            phone: cleanPhone,
            email: cleanEmail,
            fullName: cleanName,
            segment: 'NEW',
          },
        });
      } else if (customer.segment === 'BLACKLIST' || !customer.isActive) {
        throw new Error('Tài khoản khách hàng hiện bị hạn chế đặt hàng.');
      }

      const order = await tx.order.create({
        data: {
          orderCode,
          customerId: customer.id,
          source: 'WEB',
          fulfillmentType,
          scheduledTime: scheduledTime || null,
          customerName: cleanName,
          customerPhone: cleanPhone,
          customerEmail: cleanEmail,
          shippingAddress: shippingAddress || null,
          customerNote: customerNote ? String(customerNote).slice(0, 500) : null,
          subtotal,
          shippingFee,
          discountAmount,
          taxAmount,
          costTotal,
          totalAmount,
          voucherCode: appliedVoucherCode,
          paymentMethod,
          paymentStatus: 'UNPAID',
          orderStatus: 'PENDING',
          items: { create: orderItemsData },
          payments: {
            create: {
              method: paymentMethod,
              amount: totalAmount,
              status: 'PENDING',
            },
          },
        },
        include: { items: true },
      });

      const vietQrUrl =
        paymentMethod === 'VIETQR' && cs
          ? generateVietQrUrl({
              bankId: cs.bankId || 'MB',
              accountNo: cs.bankAccountNo || '0382851688',
              accountName: cs.bankAccountName || 'CAM CU HOUSE',
              amount: totalAmount,
              memo: orderCode,
              template: cs.vietQrTemplate || 'compact2',
            })
          : null;

      return { order, vietQrUrl };
    });

    return apiSuccess(
      created,
      { message: `Đặt đơn thành công: ${created.order.orderCode}` },
      201
    );
  } catch (error: any) {
    console.error('Error creating storefront order:', error);
    return apiError(error?.message || 'Không thể tạo đơn hàng', 400);
  }
}
