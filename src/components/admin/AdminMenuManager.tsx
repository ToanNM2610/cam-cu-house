'use client';

import React, { useState, useMemo } from 'react';
import { Search, Check, X, RefreshCw, Plus, Edit2, Trash2, UtensilsCrossed, Globe, Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { broadcastCmsSync } from '@/lib/cms-sync';
import { MenuItem, CategoryId } from '@/types';

const CATEGORY_ORDER: Record<string, number> = {
  'coffee': 1,
  'tea': 2,
  'smoothie': 3,
  'juice': 4,
  'soda-yogurt': 5,
  'other': 6,
  'food': 7,
};

export default function AdminMenuManager() {
  const { data, refreshData } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<CategoryId | 'all'>('all');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());

  // Atomic functional item overrides so toggles NEVER cause rows to jump or revert
  const [itemOverrides, setItemOverrides] = useState<Record<string, Partial<MenuItem> & { isFeatured?: boolean }>>({});

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Edit item form state
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editSalePriceVnd, setEditSalePriceVnd] = useState<string>('');
  const [editSku, setEditSku] = useState('');
  const [editStockQty, setEditStockQty] = useState<string>('0');
  const [editAllowOrdering, setEditAllowOrdering] = useState<boolean>(true);
  const [editFeatured, setEditFeatured] = useState<boolean>(false);
  const [editOriginRegion, setEditOriginRegion] = useState('');
  const [editTastingNotes, setEditTastingNotes] = useState('');
  const [editServingSize, setEditServingSize] = useState('');
  const [editTitleVi, setEditTitleVi] = useState('');
  const [editNameEn, setEditNameEn] = useState('');
  const [editDescVi, setEditDescVi] = useState('');
  const [editDescEn, setEditDescEn] = useState('');
  const [editHighlightVi, setEditHighlightVi] = useState('');
  const [editHighlightEn, setEditHighlightEn] = useState('');
  const [editNoteVi, setEditNoteVi] = useState('');
  const [editNoteEn, setEditNoteEn] = useState('');

  // ProductVariant & ProductOptionGroup state inside Edit Modal
  const [variantsLoading, setVariantsLoading] = useState(false);
  const [itemVariants, setItemVariants] = useState<any[]>([]);
  const [allOptionGroups, setAllOptionGroups] = useState<any[]>([]);
  const [assignedOptionIds, setAssignedOptionIds] = useState<string[]>([]);
  const [newVariantNameVi, setNewVariantNameVi] = useState('');
  const [newVariantNameEn, setNewVariantNameEn] = useState('');
  const [newVariantPriceVnd, setNewVariantPriceVnd] = useState('');
  const [newVariantSku, setNewVariantSku] = useState('');
  const [newVariantStock, setNewVariantStock] = useState('0');
  const [newOptGroupNameVi, setNewOptGroupNameVi] = useState('');
  const [newOptGroupType, setNewOptGroupType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [newOptGroupOptionsText, setNewOptGroupOptionsText] = useState('Ít đường:+0, Bình thường:+0');

  // New item modal state
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemCategory, setNewItemCategory] = useState<CategoryId>('coffee');
  const [newItemTitleVi, setNewItemTitleVi] = useState('');
  const [newItemNameEn, setNewItemNameEn] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('35000');
  const [newItemSalePriceVnd, setNewItemSalePriceVnd] = useState('');
  const [newItemSku, setNewItemSku] = useState('');
  const [newItemStockQty, setNewItemStockQty] = useState('0');
  const [newItemAllowOrdering, setNewItemAllowOrdering] = useState(true);
  const [newItemFeatured, setNewItemFeatured] = useState(false);
  const [newItemOriginRegion, setNewItemOriginRegion] = useState('');
  const [newItemTastingNotes, setNewItemTastingNotes] = useState('');
  const [newItemServingSize, setNewItemServingSize] = useState('');
  const [newItemDescVi, setNewItemDescVi] = useState('');
  const [newItemDescEn, setNewItemDescEn] = useState('');
  const [newItemHighlight, setNewItemHighlight] = useState('');
  const [newItemHighlightEn, setNewItemHighlightEn] = useState('');
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);

  // Toggle Còn món / Tạm hết (Deterministic update from API response)
  const handleToggleStock = async (item: MenuItem) => {
    const currentVal = itemOverrides[item.id]?.isAvailable ?? itemOverrides[item.id]?.inStock ?? item.inStock ?? true;
    const nextVal = !currentVal;

    setItemOverrides((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        inStock: nextVal,
        isAvailable: nextVal,
      },
    }));

    setLoadingItemId(item.id);
    try {
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: item.id, inStock: nextVal, isAvailable: nextVal }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        const srv = json.data || {};
        const confirmed = typeof srv.isAvailable === 'boolean' ? srv.isAvailable : typeof srv.inStock === 'boolean' ? srv.inStock : nextVal;
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: {
            ...prev[item.id],
            inStock: confirmed,
            isAvailable: confirmed,
          },
        }));
        showToast('success', `Đã chuyển món "${item.vietnameseTitle}" sang: ${confirmed ? 'Còn món' : 'Tạm hết'}`);
        broadcastCmsSync('menu');
      } else {
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: { ...prev[item.id], inStock: currentVal, isAvailable: currentVal },
        }));
        showToast('error', json.error || 'Lỗi cập nhật trạng thái món');
      }
    } catch (err) {
      console.error(err);
      setItemOverrides((prev) => ({
        ...prev,
        [item.id]: { ...prev[item.id], inStock: currentVal, isAvailable: currentVal },
      }));
      showToast('error', 'Lỗi kết nối khi cập nhật trạng thái');
    } finally {
      setLoadingItemId(null);
    }
  };

  // Toggle Mở đặt / Tắt đặt (allowOrdering)
  const handleToggleOrdering = async (item: MenuItem) => {
    const currentVal = itemOverrides[item.id]?.allowOrdering ?? item.allowOrdering ?? true;
    const nextVal = !currentVal;

    setItemOverrides((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        allowOrdering: nextVal,
      },
    }));

    setLoadingItemId(item.id);
    try {
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: item.id, allowOrdering: nextVal }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        const confirmed = typeof json.data?.allowOrdering === 'boolean' ? json.data.allowOrdering : nextVal;
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: {
            ...prev[item.id],
            allowOrdering: confirmed,
          },
        }));
        showToast('success', `Đã ${confirmed ? 'MỞ ĐẶT' : 'TẮT ĐẶT'} cho món "${item.vietnameseTitle}"`);
        broadcastCmsSync('menu');
      } else {
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: { ...prev[item.id], allowOrdering: currentVal },
        }));
        showToast('error', json.error || 'Lỗi cập nhật trạng thái đặt món');
      }
    } catch (err) {
      console.error(err);
      setItemOverrides((prev) => ({
        ...prev,
        [item.id]: { ...prev[item.id], allowOrdering: currentVal },
      }));
      showToast('error', 'Lỗi kết nối khi cập nhật trạng thái đặt món');
    } finally {
      setLoadingItemId(null);
    }
  };

  // Toggle Hiện / Ẩn (Deterministic update from API response)
  const handleToggleVisible = async (item: MenuItem) => {
    const currentVal = itemOverrides[item.id]?.isVisible ?? item.isVisible ?? true;
    const nextVal = !currentVal;

    setItemOverrides((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        isVisible: nextVal,
      },
    }));

    setLoadingItemId(item.id);
    try {
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: item.id, isVisible: nextVal }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        const confirmed = typeof json.data?.isVisible === 'boolean' ? json.data.isVisible : nextVal;
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: {
            ...prev[item.id],
            isVisible: confirmed,
          },
        }));
        showToast('success', `Đã ${confirmed ? 'hiển thị' : 'ẩn'} món "${item.vietnameseTitle}" trên website`);
        broadcastCmsSync('menu');
      } else {
        setItemOverrides((prev) => ({
          ...prev,
          [item.id]: { ...prev[item.id], isVisible: currentVal },
        }));
        showToast('error', json.error || 'Lỗi cập nhật hiển thị món');
      }
    } catch (err) {
      console.error(err);
      setItemOverrides((prev) => ({
        ...prev,
        [item.id]: { ...prev[item.id], isVisible: currentVal },
      }));
      showToast('error', 'Lỗi kết nối khi cập nhật hiển thị');
    } finally {
      setLoadingItemId(null);
    }
  };

  // Bulk actions per category (or all)
  const handleBulkAction = async (
    action:
      | 'available_all'
      | 'unavailable_all'
      | 'show_all'
      | 'hide_all'
      | 'allow_ordering_all'
      | 'disable_ordering_all'
  ) => {
    const actionLabel =
      action === 'available_all'
        ? 'Bật còn món tất cả'
        : action === 'unavailable_all'
        ? 'Tắt tạm hết tất cả'
        : action === 'show_all'
        ? 'Hiển thị tất cả'
        : action === 'hide_all'
        ? 'Ẩn tất cả'
        : action === 'allow_ordering_all'
        ? 'Mở đặt tất cả'
        : 'Tắt đặt tất cả';

    if (!confirm(`Bạn có chắc muốn thực hiện "${actionLabel}" cho ${selectedCat === 'all' ? 'toàn bộ thực đơn' : `nhóm ${selectedCat}`}?`)) return;

    try {
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bulkAction: action, categoryId: selectedCat }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        // Deterministically update overrides for affected items before/after refreshData so stale overrides never mask server state
        setItemOverrides((prev) => {
          const next = { ...prev };
          data.menu.forEach((m) => {
            if (selectedCat === 'all' || m.categoryId === selectedCat) {
              const patch: Partial<MenuItem> = { ...(next[m.id] || {}) };
              if (action === 'available_all') {
                patch.inStock = true;
                patch.isAvailable = true;
              } else if (action === 'unavailable_all') {
                patch.inStock = false;
                patch.isAvailable = false;
              } else if (action === 'show_all') {
                patch.isVisible = true;
              } else if (action === 'hide_all') {
                patch.isVisible = false;
              } else if (action === 'allow_ordering_all') {
                patch.allowOrdering = true;
              } else if (action === 'disable_ordering_all') {
                patch.allowOrdering = false;
              }
              next[m.id] = patch;
            }
          });
          return next;
        });
        showToast('success', `Đã cập nhật hàng loạt: ${actionLabel}`);
        await refreshData();
        broadcastCmsSync('menu');
      } else {
        showToast('error', json.error || 'Lỗi cập nhật hàng loạt');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Lỗi kết nối khi cập nhật hàng loạt');
    }
  };

  const loadVariantsForItem = async (menuItemId: string) => {
    setVariantsLoading(true);
    try {
      const res = await fetch(`/api/admin/commerce/variants?menuItemId=${encodeURIComponent(menuItemId)}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setItemVariants(json.data?.variants || []);
        setAllOptionGroups(json.data?.optionGroups || []);
        setAssignedOptionIds(json.data?.assignedOptionGroupIds || []);
      }
    } finally {
      setVariantsLoading(false);
    }
  };

  const handleAddVariant = async () => {
    if (!editingItem || !newVariantNameVi.trim()) return;
    const res = await fetch('/api/admin/commerce/variants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        kind: 'variant',
        menuItemId: editingItem.id,
        nameVi: newVariantNameVi.trim(),
        nameEn: newVariantNameEn.trim() || null,
        sku: newVariantSku.trim() || null,
        priceVnd: Number(newVariantPriceVnd) || editPrice,
        stockOnHand: Number(newVariantStock) || 0,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setNewVariantNameVi('');
      setNewVariantNameEn('');
      setNewVariantPriceVnd('');
      setNewVariantSku('');
      setNewVariantStock('0');
      showToast('success', 'Đã thêm biến thể mới');
      await loadVariantsForItem(editingItem.id);
    } else {
      showToast('error', json.error || 'Lỗi thêm biến thể');
    }
  };

  const handleToggleVariantActive = async (v: any) => {
    if (!editingItem) return;
    const res = await fetch('/api/admin/commerce/variants', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ kind: 'variant', id: v.id, isActive: !v.isActive }),
    });
    if (res.ok) {
      await loadVariantsForItem(editingItem.id);
    }
  };

  const handleDeleteVariant = async (id: string) => {
    if (!editingItem) return;
    const res = await fetch(`/api/admin/commerce/variants?kind=variant&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      showToast('success', 'Đã xóa biến thể');
      await loadVariantsForItem(editingItem.id);
    }
  };

  const handleSaveOptionAssignment = async (nextIds: string[]) => {
    if (!editingItem) return;
    setAssignedOptionIds(nextIds);
    const res = await fetch('/api/admin/commerce/variants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        kind: 'assignOptionGroups',
        menuItemId: editingItem.id,
        optionGroupIds: nextIds,
      }),
    });
    if (res.ok) {
      showToast('success', 'Đã cập nhật nhóm tùy chọn cho món');
    }
  };

  const handleCreateOptionGroup = async () => {
    if (!editingItem || !newOptGroupNameVi.trim()) return;
    const options = newOptGroupOptionsText
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [labelVi, deltaRaw] = part.split(':');
        return {
          labelVi: (labelVi || '').trim(),
          labelEn: (labelVi || '').trim(),
          priceDelta: Number((deltaRaw || '0').replace(/[^0-9-]/g, '')) || 0,
        };
      });
    if (options.length === 0) return;

    const res = await fetch('/api/admin/commerce/variants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        kind: 'optionGroup',
        nameVi: newOptGroupNameVi.trim(),
        type: newOptGroupType,
        options,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setNewOptGroupNameVi('');
      showToast('success', 'Đã tạo nhóm tùy chọn mới');
      await loadVariantsForItem(editingItem.id);
    } else {
      showToast('error', json.error || 'Lỗi tạo nhóm tùy chọn');
    }
  };

  const startEditItem = (item: MenuItem) => {
    const merged = { ...item, ...(itemOverrides[item.id] || {}) };
    setEditingItem(merged);
    setEditPrice(merged.price);
    setEditSalePriceVnd(merged.salePriceVnd != null ? String(merged.salePriceVnd) : '');
    setEditSku(merged.sku || '');
    setEditStockQty(String(merged.stockQuantity ?? 0));
    setEditAllowOrdering(merged.allowOrdering ?? true);
    setEditFeatured(Boolean((merged as any).isFeatured));
    setEditOriginRegion(merged.originRegion || '');
    setEditTastingNotes(merged.tastingNotes || '');
    setEditServingSize(merged.servingSize || '');
    setEditTitleVi(merged.vietnameseTitle);
    setEditNameEn(merged.nameEn || merged.name || '');
    setEditDescVi(merged.description);
    setEditDescEn(merged.descriptionEn || '');
    setEditHighlightVi(merged.highlight || '');
    setEditHighlightEn(merged.highlightEn || '');
    setEditNoteVi(merged.editorialNote || '');
    setEditNoteEn(merged.editorialNoteEn || '');
    loadVariantsForItem(merged.id);
  };

  // Save complete edit (VI & EN + PIM fields)
  const handleSaveItemEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    setLoadingItemId(editingItem.id);
    try {
      const parsedSale = editSalePriceVnd.trim() === '' ? null : Number(editSalePriceVnd);
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          id: editingItem.id,
          price: editPrice,
          salePriceVnd: parsedSale,
          sku: editSku.trim() || null,
          allowOrdering: editAllowOrdering,
          isFeatured: editFeatured,
          originRegion: editOriginRegion.trim() || null,
          tastingNotes: editTastingNotes.trim() || null,
          servingSize: editServingSize.trim() || null,
          vietnameseTitle: editTitleVi.trim(),
          name: editTitleVi.trim(),
          nameEn: editNameEn.trim() || undefined,
          description: editDescVi.trim(),
          descriptionEn: editDescEn.trim() || undefined,
          highlight: editHighlightVi.trim() || undefined,
          highlightEn: editHighlightEn.trim() || undefined,
          editorialNote: editNoteVi.trim() || undefined,
          editorialNoteEn: editNoteEn.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && (json.success || !json.error)) {
        const nextQty = Number(editStockQty);
        if (!Number.isNaN(nextQty) && nextQty !== (editingItem.stockQuantity ?? 0)) {
          await fetch('/api/admin/commerce/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              menuItemId: editingItem.id,
              type: 'ADJUST',
              quantity: Math.max(0, Math.round(nextQty)),
              sku: editSku.trim() || null,
              note: 'Điều chỉnh tồn từ PIM Thực đơn',
            }),
          }).catch(() => {});
        }
        setItemOverrides((prev) => {
          const next = { ...prev };
          delete next[editingItem.id];
          return next;
        });
        showToast('success', `Đã cập nhật món "${editTitleVi}"`);
        await refreshData();
        broadcastCmsSync('menu');
        setEditingItem(null);
      } else {
        showToast('error', json.error || 'Lỗi cập nhật món');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Không thể kết nối máy chủ khi cập nhật món');
    } finally {
      setLoadingItemId(null);
    }
  };

  // Delete item
  const handleDeleteItem = async (itemId: string, itemTitle: string) => {
    if (!confirm(`Bạn có chắc muốn xóa món "${itemTitle}" khỏi thực đơn?`)) return;
    setLoadingItemId(itemId);
    try {
      const res = await fetch(`/api/menu/${itemId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && (json.success || !json.error)) {
        setDeletedIds((prev) => new Set(prev).add(itemId));
        showToast('success', `Đã xóa món "${itemTitle}" khỏi thực đơn`);
        await refreshData();
        broadcastCmsSync('menu');
      } else {
        const errorMsg = json.error || json.message || 'Không thể xóa món này. Vui lòng kiểm tra quyền quản trị.';
        showToast('error', errorMsg);
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Lỗi kết nối máy chủ khi xóa món ăn');
    } finally {
      setLoadingItemId(null);
    }
  };

  // Create new item
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitleVi.trim() || !newItemPrice) return;
    setIsSubmittingItem(true);
    try {
      const parsedSale = newItemSalePriceVnd.trim() === '' ? null : Number(newItemSalePriceVnd);
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          categoryId: newItemCategory,
          vietnameseTitle: newItemTitleVi.trim(),
          name: newItemTitleVi.trim(),
          nameEn: newItemNameEn.trim() || newItemTitleVi.trim(),
          price: Number(newItemPrice),
          salePriceVnd: parsedSale,
          sku: newItemSku.trim() || null,
          allowOrdering: newItemAllowOrdering,
          isFeatured: newItemFeatured,
          originRegion: newItemOriginRegion.trim() || null,
          tastingNotes: newItemTastingNotes.trim() || null,
          servingSize: newItemServingSize.trim() || null,
          description: newItemDescVi.trim() || 'Món mới tinh tuyển tại Cẩm Cù House.',
          descriptionEn: newItemDescEn.trim() || 'Fresh craft specialty at Cẩm Cù House.',
          highlight: newItemHighlight.trim() || undefined,
          highlightEn: newItemHighlightEn.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && (json.success || !json.error)) {
        const createdId = json.data?.id;
        if (createdId && !newItemAllowOrdering) {
          await fetch('/api/menu', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ id: createdId, allowOrdering: false }),
          }).catch(() => {});
        }
        const qty = Number(newItemStockQty);
        if (createdId && !Number.isNaN(qty) && qty > 0) {
          await fetch('/api/admin/commerce/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              menuItemId: createdId,
              type: 'ADJUST',
              quantity: Math.round(qty),
              sku: newItemSku.trim() || null,
              note: 'Khởi tạo tồn kho khi thêm món',
            }),
          }).catch(() => {});
        }
        showToast('success', `Đã thêm món "${newItemTitleVi}" vào thực đơn`);
        setNewItemTitleVi('');
        setNewItemNameEn('');
        setNewItemPrice('35000');
        setNewItemSalePriceVnd('');
        setNewItemSku('');
        setNewItemStockQty('0');
        setNewItemAllowOrdering(true);
        setNewItemFeatured(false);
        setNewItemOriginRegion('');
        setNewItemTastingNotes('');
        setNewItemServingSize('');
        setNewItemDescVi('');
        setNewItemDescEn('');
        setNewItemHighlight('');
        setNewItemHighlightEn('');
        setIsAddingItem(false);
        await refreshData();
        broadcastCmsSync('menu');
      } else {
        showToast('error', json.error || 'Lỗi tạo món mới');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Lỗi kết nối khi tạo món mới');
    } finally {
      setIsSubmittingItem(false);
    }
  };

  const filteredItems = useMemo(() => {
    return data.menu.filter((item) => {
      if (deletedIds.has(item.id)) return false;
      if (selectedCat !== 'all' && item.categoryId !== selectedCat) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          item.vietnameseTitle.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.nameEn?.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.descriptionEn?.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => {
      const catDiff = (CATEGORY_ORDER[a.categoryId] ?? 99) - (CATEGORY_ORDER[b.categoryId] ?? 99);
      if (catDiff !== 0) return catDiff;
      const sortA = a.sortOrder ?? 0;
      const sortB = b.sortOrder ?? 0;
      if (sortA !== sortB) return sortA - sortB;
      return a.id.localeCompare(b.id);
    });
  }, [data.menu, selectedCat, searchQuery, deletedIds]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-16 right-6 z-50 p-4 rounded-xl shadow-lg border flex items-center gap-3 transition-all animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {toast.type === 'success' ? (
            <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <X className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span className="text-xs font-mono font-medium">{toast.message}</span>
        </div>
      )}
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 font-bold uppercase tracking-wider mb-1">
            <UtensilsCrossed className="w-4 h-4" />
            <span>CMS THỰC ĐƠN • QUẢN LÝ SONG NGỮ VI / EN</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800">
            Thực Đơn Sinh Thái 7 Danh Mục (~67 Món)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cập nhật giá bán, bản dịch tiếng Anh, thông tin nổi bật và trạng thái kho hàng thời gian thực.
          </p>
        </div>

        <button
          onClick={() => setIsAddingItem(!isAddingItem)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Món Mới</span>
        </button>
      </div>

      {/* Menu Item Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Filter controls */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 text-base">
              Danh Sách Món
            </span>
            <span className="text-xs font-mono text-slate-400">
              ({filteredItems.length} món)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Category selector */}
            <label htmlFor="menu-filter-category" className="sr-only">Lọc theo danh mục</label>
            <select
              id="menu-filter-category"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value as any)}
              className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
            >
              <option value="all">Tất cả danh mục (7 nhóm)</option>
              <option value="coffee">Cà phê (Coffee)</option>
              <option value="tea">Trà & Thảo mộc (Herbal Tea)</option>
              <option value="smoothie">Sinh tố (Smoothie)</option>
              <option value="juice">Nước ép (Fresh Juice)</option>
              <option value="soda-yogurt">Soda & Sữa chua</option>
              <option value="other">Thức uống khác (Other)</option>
              <option value="food">Đồ ăn no & Ăn vặt (Food)</option>
            </select>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <label htmlFor="menu-search-input" className="sr-only">Tìm tên món</label>
              <input
                id="menu-search-input"
                type="text"
                placeholder="Tìm tên món (VI / EN)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Category Bulk Actions Bar */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-slate-600 font-medium">
            Thao tác hàng loạt cho{' '}
            <strong className="text-emerald-700 uppercase">
              {selectedCat === 'all' ? 'TẤT CẢ DANH MỤC' : selectedCat}
            </strong>
            :
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkAction('available_all')}
              className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ● Bật còn món tất cả
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('unavailable_all')}
              className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ○ Tắt tạm hết tất cả
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('allow_ordering_all')}
              className="px-2.5 py-1 bg-teal-100 hover:bg-teal-200 text-teal-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ✓ Mở đặt tất cả
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('disable_ordering_all')}
              className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ✕ Tắt đặt tất cả
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('show_all')}
              className="px-2.5 py-1 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ✓ Hiện trên Menu
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction('hide_all')}
              className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-mono text-[11px] font-bold transition-colors"
            >
              ✕ Ẩn khỏi Menu
            </button>
          </div>
        </div>

        {/* Add Item Drawer/Form */}
        {isAddingItem && (
          <form onSubmit={handleCreateItem} className="p-5 bg-emerald-50/60 border-b border-emerald-100 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-emerald-800 uppercase tracking-wide flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>Nhập Thông Tin Món Mới (Bilingual VI / EN)</span>
              </span>
              <button type="button" onClick={() => setIsAddingItem(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-item-category" className="block text-[11px] font-medium text-slate-600 mb-1">Nhóm danh mục:</label>
                <select
                  id="new-item-category"
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value as CategoryId)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="coffee">Cà phê (Coffee)</option>
                  <option value="tea">Trà & Thảo mộc (Herbal Tea)</option>
                  <option value="smoothie">Sinh tố (Smoothie)</option>
                  <option value="juice">Nước ép (Fresh Juice)</option>
                  <option value="soda-yogurt">Soda & Sữa chua</option>
                  <option value="other">Thức uống khác</option>
                  <option value="food">Đồ ăn no & Ăn vặt</option>
                </select>
              </div>
              <div>
                <label htmlFor="new-item-title-vi" className="block text-[11px] font-medium text-slate-600 mb-1">Tên món (Tiếng Việt):</label>
                <input
                  id="new-item-title-vi"
                  type="text"
                  required
                  placeholder="Ví dụ: Cà Phê Muối Cẩm Cù"
                  value={newItemTitleVi}
                  onChange={(e) => setNewItemTitleVi(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-name-en" className="block text-[11px] font-medium text-slate-600 mb-1">Item Name (English):</label>
                <input
                  id="new-item-name-en"
                  type="text"
                  placeholder="e.g. Cẩm Cù Signature Salt Coffee"
                  value={newItemNameEn}
                  onChange={(e) => setNewItemNameEn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-item-price" className="block text-[11px] font-medium text-slate-600 mb-1">Giá bán (VND):</label>
                <input
                  id="new-item-price"
                  type="number"
                  step="1000"
                  required
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-highlight-vi" className="block text-[11px] font-medium text-slate-600 mb-1">Badge Nổi Bật (VI):</label>
                <input
                  id="new-item-highlight-vi"
                  type="text"
                  placeholder="Ví dụ: Best-seller, Signature"
                  value={newItemHighlight}
                  onChange={(e) => setNewItemHighlight(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-highlight-en" className="block text-[11px] font-medium text-slate-600 mb-1">Badge Highlight (EN):</label>
                <input
                  id="new-item-highlight-en"
                  type="text"
                  placeholder="e.g. Best-seller, Signature"
                  value={newItemHighlightEn}
                  onChange={(e) => setNewItemHighlightEn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-item-desc-vi" className="block text-[11px] font-medium text-slate-600 mb-1">Mô tả món (Tiếng Việt):</label>
                <input
                  id="new-item-desc-vi"
                  type="text"
                  placeholder="Mô tả phong vị, nguyên liệu..."
                  value={newItemDescVi}
                  onChange={(e) => setNewItemDescVi(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-desc-en" className="block text-[11px] font-medium text-slate-600 mb-1">Description (English):</label>
                <input
                  id="new-item-desc-en"
                  type="text"
                  placeholder="English flavor description..."
                  value={newItemDescEn}
                  onChange={(e) => setNewItemDescEn(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-item-sku" className="block text-[11px] font-medium text-slate-600 mb-1">Mã SKU:</label>
                <input
                  id="new-item-sku"
                  type="text"
                  placeholder="VD: CCH-CF01"
                  value={newItemSku}
                  onChange={(e) => setNewItemSku(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-sale-price" className="block text-[11px] font-medium text-slate-600 mb-1">Giá khuyến mãi (VND):</label>
                <input
                  id="new-item-sale-price"
                  type="number"
                  step="1000"
                  placeholder="Để trống nếu không giảm"
                  value={newItemSalePriceVnd}
                  onChange={(e) => setNewItemSalePriceVnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-stock" className="block text-[11px] font-medium text-slate-600 mb-1">Số lượng tồn kho:</label>
                <input
                  id="new-item-stock"
                  type="number"
                  min={0}
                  value={newItemStockQty}
                  onChange={(e) => setNewItemStockQty(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="new-item-origin" className="block text-[11px] font-medium text-slate-600 mb-1">Vùng nguyên liệu (Origin Region):</label>
                <input
                  id="new-item-origin"
                  type="text"
                  placeholder="VD: Bazan Đắk Nông"
                  value={newItemOriginRegion}
                  onChange={(e) => setNewItemOriginRegion(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-tasting" className="block text-[11px] font-medium text-slate-600 mb-1">Hương vị (Tasting Notes):</label>
                <input
                  id="new-item-tasting"
                  type="text"
                  placeholder="VD: Đậm đà, béo dịu..."
                  value={newItemTastingNotes}
                  onChange={(e) => setNewItemTastingNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-item-serving" className="block text-[11px] font-medium text-slate-600 mb-1">Khẩu phần (Serving Size):</label>
                <input
                  id="new-item-serving"
                  type="text"
                  placeholder="VD: Ly 350ml / Phần 2 người"
                  value={newItemServingSize}
                  onChange={(e) => setNewItemServingSize(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label htmlFor="new-item-allow-ordering" className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  id="new-item-allow-ordering"
                  type="checkbox"
                  checked={newItemAllowOrdering}
                  onChange={(e) => setNewItemAllowOrdering(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Cho phép đặt món (allowOrdering)</span>
              </label>
              <label htmlFor="new-item-featured" className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  id="new-item-featured"
                  type="checkbox"
                  checked={newItemFeatured}
                  onChange={(e) => setNewItemFeatured(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Món nổi bật (Featured)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAddingItem(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmittingItem}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                {isSubmittingItem ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                <span>Lưu Món Mới</span>
              </button>
            </div>
          </form>
        )}

        {/* Edit Modal Popup */}
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleSaveItemEdit}
              className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase">
                  <Edit2 className="w-4 h-4 text-emerald-600" />
                  <span>Chỉnh Sửa Chi Tiết Song Ngữ: {editingItem.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-item-title-vi" className="block text-xs font-semibold text-slate-700 mb-1">Tên món (Tiếng Việt):</label>
                  <input
                    id="edit-item-title-vi"
                    type="text"
                    required
                    value={editTitleVi}
                    onChange={(e) => setEditTitleVi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-name-en" className="block text-xs font-semibold text-slate-700 mb-1">Name (English):</label>
                  <input
                    id="edit-item-name-en"
                    type="text"
                    value={editNameEn}
                    onChange={(e) => setEditNameEn(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="edit-item-price" className="block text-xs font-semibold text-slate-700 mb-1">Giá bán (VND):</label>
                  <input
                    id="edit-item-price"
                    type="number"
                    step="1000"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-mono font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-highlight-vi" className="block text-xs font-semibold text-slate-700 mb-1">Badge (VI):</label>
                  <input
                    id="edit-item-highlight-vi"
                    type="text"
                    placeholder="Best-seller, Signature..."
                    value={editHighlightVi}
                    onChange={(e) => setEditHighlightVi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-highlight-en" className="block text-xs font-semibold text-slate-700 mb-1">Badge (EN):</label>
                  <input
                    id="edit-item-highlight-en"
                    type="text"
                    placeholder="Best-seller, Signature..."
                    value={editHighlightEn}
                    onChange={(e) => setEditHighlightEn(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-item-note-vi" className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú nghệ thuật (Editorial Note - VI):</label>
                  <input
                    id="edit-item-note-vi"
                    type="text"
                    value={editNoteVi}
                    onChange={(e) => setEditNoteVi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl italic"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-note-en" className="block text-xs font-semibold text-slate-700 mb-1">Editorial Note (EN):</label>
                  <input
                    id="edit-item-note-en"
                    type="text"
                    value={editNoteEn}
                    onChange={(e) => setEditNoteEn(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl italic"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="edit-item-desc-vi" className="block text-xs font-semibold text-slate-700 mb-1">Mô tả món (VI):</label>
                  <textarea
                    id="edit-item-desc-vi"
                    rows={3}
                    value={editDescVi}
                    onChange={(e) => setEditDescVi(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl leading-relaxed"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-desc-en" className="block text-xs font-semibold text-slate-700 mb-1">Description (EN):</label>
                  <textarea
                    id="edit-item-desc-en"
                    rows={3}
                    value={editDescEn}
                    onChange={(e) => setEditDescEn(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl leading-relaxed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="edit-item-sku" className="block text-xs font-semibold text-slate-700 mb-1">Mã SKU:</label>
                  <input
                    id="edit-item-sku"
                    type="text"
                    placeholder="VD: CCH-CF01"
                    value={editSku}
                    onChange={(e) => setEditSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-sale-price" className="block text-xs font-semibold text-slate-700 mb-1">Giá khuyến mãi (VND):</label>
                  <input
                    id="edit-item-sale-price"
                    type="number"
                    step="1000"
                    placeholder="Để trống nếu không giảm"
                    value={editSalePriceVnd}
                    onChange={(e) => setEditSalePriceVnd(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-stock" className="block text-xs font-semibold text-slate-700 mb-1">Số lượng tồn kho:</label>
                  <input
                    id="edit-item-stock"
                    type="number"
                    min={0}
                    value={editStockQty}
                    onChange={(e) => setEditStockQty(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="edit-item-origin" className="block text-xs font-semibold text-slate-700 mb-1">Vùng nguyên liệu (Origin):</label>
                  <input
                    id="edit-item-origin"
                    type="text"
                    value={editOriginRegion}
                    onChange={(e) => setEditOriginRegion(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-tasting" className="block text-xs font-semibold text-slate-700 mb-1">Hương vị (Tasting Notes):</label>
                  <input
                    id="edit-item-tasting"
                    type="text"
                    value={editTastingNotes}
                    onChange={(e) => setEditTastingNotes(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="edit-item-serving" className="block text-xs font-semibold text-slate-700 mb-1">Khẩu phần (Serving Size):</label>
                  <input
                    id="edit-item-serving"
                    type="text"
                    value={editServingSize}
                    onChange={(e) => setEditServingSize(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label htmlFor="edit-item-allow-ordering" className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    id="edit-item-allow-ordering"
                    type="checkbox"
                    checked={editAllowOrdering}
                    onChange={(e) => setEditAllowOrdering(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Cho phép đặt món (allowOrdering)</span>
                </label>
                <label htmlFor="edit-item-featured" className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    id="edit-item-featured"
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Món nổi bật (Featured)</span>
                </label>
              </div>

              {/* Variants & Option Groups CRUD (Thuần chữ, không ảnh) */}
              <div className="border-t pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold uppercase text-emerald-800">
                    Biến thể (ProductVariant) &amp; Tùy chọn (ProductOptionGroup)
                  </h4>
                  {variantsLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
                </div>

                {/* Variants list */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="text-[11px] font-bold text-slate-700">Biến thể theo kích cỡ / định lượng ({itemVariants.length})</div>
                  {itemVariants.length > 0 && (
                    <div className="divide-y divide-slate-200 bg-white rounded-lg border border-slate-200">
                      {itemVariants.map((v) => (
                        <div key={v.id} className="p-2 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-semibold text-slate-900">{v.nameVi}</span>
                            {v.nameEn && <span className="ml-1 text-slate-500">({v.nameEn})</span>}
                            <span className="ml-2 font-mono font-bold text-emerald-700">
                              {Number(v.priceVnd).toLocaleString('vi-VN')}đ
                            </span>
                            {v.sku && <span className="ml-2 font-mono text-[11px] text-slate-400">SKU: {v.sku}</span>}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleVariantActive(v)}
                              className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                                v.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {v.isActive ? 'Đang bật' : 'Tắt'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(v.id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded"
                              title="Xóa biến thể"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs items-end">
                    <div>
                      <label htmlFor="new-variant-vi" className="block text-[11px] text-slate-600 mb-0.5">Tên (VI)</label>
                      <input
                        id="new-variant-vi"
                        type="text"
                        placeholder="VD: Cỡ Lớn / Nóng"
                        value={newVariantNameVi}
                        onChange={(e) => setNewVariantNameVi(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-variant-en" className="block text-[11px] text-slate-600 mb-0.5">Tên (EN)</label>
                      <input
                        id="new-variant-en"
                        type="text"
                        placeholder="Large / Hot"
                        value={newVariantNameEn}
                        onChange={(e) => setNewVariantNameEn(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-variant-price" className="block text-[11px] text-slate-600 mb-0.5">Giá (VNĐ)</label>
                      <input
                        id="new-variant-price"
                        type="number"
                        placeholder={String(editPrice)}
                        value={newVariantPriceVnd}
                        onChange={(e) => setNewVariantPriceVnd(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-variant-sku" className="block text-[11px] text-slate-600 mb-0.5">SKU / Tồn</label>
                      <input
                        id="new-variant-sku"
                        type="text"
                        placeholder="SKU-L"
                        value={newVariantSku}
                        onChange={(e) => setNewVariantSku(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddVariant}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm biến thể
                    </button>
                  </div>
                </div>

                {/* Option Groups */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="text-[11px] font-bold text-slate-700">
                    Nhóm tùy chọn áp dụng cho món ({assignedOptionIds.length} đã chọn)
                  </div>
                  {allOptionGroups.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {allOptionGroups.map((grp) => {
                        const checked = assignedOptionIds.includes(grp.id);
                        return (
                          <label
                            key={grp.id}
                            htmlFor={`assign-opt-${grp.id}`}
                            className={`px-2.5 py-1.5 rounded-lg border cursor-pointer flex items-center gap-1.5 ${
                              checked
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <input
                              id={`assign-opt-${grp.id}`}
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...assignedOptionIds, grp.id]
                                  : assignedOptionIds.filter((id) => id !== grp.id);
                                handleSaveOptionAssignment(next);
                              }}
                              className="accent-emerald-600"
                            />
                            <span>{grp.nameVi}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end pt-1 border-t border-slate-200">
                    <div>
                      <label htmlFor="new-optgroup-name" className="block text-[11px] text-slate-600 mb-0.5">Nhóm tùy chọn mới</label>
                      <input
                        id="new-optgroup-name"
                        type="text"
                        placeholder="VD: Độ ngọt / Lượng đá"
                        value={newOptGroupNameVi}
                        onChange={(e) => setNewOptGroupNameVi(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-optgroup-type" className="block text-[11px] text-slate-600 mb-0.5">Kiểu chọn</label>
                      <select
                        id="new-optgroup-type"
                        value={newOptGroupType}
                        onChange={(e) => setNewOptGroupType(e.target.value as 'SINGLE' | 'MULTIPLE')}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      >
                        <option value="SINGLE">Chọn 1 (SINGLE)</option>
                        <option value="MULTIPLE">Chọn nhiều (MULTIPLE)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="new-optgroup-opts" className="block text-[11px] text-slate-600 mb-0.5">Các lựa chọn (Tên:+Giá)</label>
                      <input
                        id="new-optgroup-opts"
                        type="text"
                        placeholder="Ít đường:+0, Thêm shot:+10000"
                        value={newOptGroupOptionsText}
                        onChange={(e) => setNewOptGroupOptionsText(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateOptionGroup}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tạo nhóm
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold"
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-mono uppercase text-[11px] border-b border-slate-200">
              <tr>
                <th className="p-4">Món Ăn / Đồ Uống</th>
                <th className="p-4">Nhóm</th>
                <th className="p-4">Giá Niêm Yết (VND)</th>
                <th className="p-4 text-center">Trạng Thái Phục Vụ</th>
                <th className="p-4 text-center">Đặt Món</th>
                <th className="p-4 text-center">Hiển Thị Trên Menu</th>
                <th className="p-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const isLoading = loadingItemId === item.id;
                const isItemAvailable = itemOverrides[item.id]?.isAvailable ?? item.isAvailable ?? item.inStock ?? true;
                const isAllowOrdering = itemOverrides[item.id]?.allowOrdering ?? item.allowOrdering ?? true;
                const isItemVisible = itemOverrides[item.id]?.isVisible ?? item.isVisible ?? true;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name & Highlight */}
                    <td className="p-4 font-medium text-slate-900">
                      <div className="font-bold flex items-center gap-2">
                        <span>{item.vietnameseTitle}</span>
                        {item.nameEn && (
                          <span className="text-[11px] font-normal text-slate-400 font-serif italic">
                            ({item.nameEn})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 italic line-clamp-1">
                        {item.description}
                      </div>
                      {item.highlight && (
                        <span className="inline-block mt-1 text-[10px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          {item.highlight} {item.highlightEn ? `• ${item.highlightEn}` : ''}
                        </span>
                      )}
                    </td>

                    {/* Category */}
                    <td className="p-4 font-mono text-slate-600 uppercase text-[11px]">
                      {item.categoryId}
                    </td>

                    {/* Price */}
                    <td className="p-4 font-mono">
                      <span className="font-bold text-slate-900">
                        {item.price.toLocaleString('vi-VN')}đ
                      </span>
                    </td>

                    {/* Available / Sold Out Status Switch */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleStock(item)}
                        disabled={isLoading}
                        title={isItemAvailable ? 'Đang còn món (Bấm để báo tạm hết)' : 'Đang tạm hết (Bấm để mở phục vụ)'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] font-bold transition-all ${
                          isItemAvailable
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        {isLoading ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : isItemAvailable ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-600" />
                            <span>Còn món</span>
                          </>
                        ) : (
                          <>
                            <span className="w-2 h-2 rounded-full bg-red-600" />
                            <span>Tạm hết</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Allow Ordering Switch */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleOrdering(item)}
                        disabled={isLoading}
                        title={isAllowOrdering ? 'Đang mở đặt (Bấm để tắt đặt)' : 'Đang tắt đặt (Bấm để mở đặt)'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] font-bold border transition-all ${
                          isAllowOrdering
                            ? 'bg-teal-50 text-teal-800 border-teal-300 hover:bg-teal-100'
                            : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        {isLoading ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <>
                            <span className={`w-2 h-2 rounded-full ${isAllowOrdering ? 'bg-teal-600' : 'bg-amber-600'}`} />
                            <span>{isAllowOrdering ? 'Mở đặt' : 'Tắt đặt'}</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Visibility Switch */}
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleToggleVisible(item)}
                        disabled={isLoading}
                        title={isItemVisible ? 'Đang hiển thị trên menu (Bấm để ẩn)' : 'Đang ẩn khỏi menu (Bấm để hiển thị)'}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] font-bold border transition-all ${
                          isItemVisible
                            ? 'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100'
                            : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {isLoading ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : isItemVisible ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-sky-600" />
                            <span>Đang hiện</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                            <span>Đang ẩn</span>
                          </>
                        )}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => startEditItem(item)}
                          className="px-2.5 py-1 text-xs text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 font-medium"
                          title="Sửa song ngữ & giá"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Sửa VI/EN</span>
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id, item.vietnameseTitle)}
                          className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50"
                          title="Xóa món"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
