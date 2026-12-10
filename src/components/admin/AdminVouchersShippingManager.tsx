'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Tag, Truck, Plus, Trash2, Edit2, X } from 'lucide-react';

export default function AdminVouchersShippingManager() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Create Voucher state
  const [code, setCode] = useState('');
  const [nameVi, setNameVi] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FIXED' | 'FREE_SHIP'>('PERCENT');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('100000');
  const [usageLimit, setUsageLimit] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  // Edit Voucher Modal state
  const [editingVoucher, setEditingVoucher] = useState<any | null>(null);
  const [editVNameVi, setEditVNameVi] = useState('');
  const [editVType, setEditVType] = useState<'PERCENT' | 'FIXED' | 'FREE_SHIP'>('PERCENT');
  const [editVValue, setEditVValue] = useState('10');
  const [editVMinOrder, setEditVMinOrder] = useState('0');
  const [editVUsageLimit, setEditVUsageLimit] = useState('');
  const [editVExpiresAt, setEditVExpiresAt] = useState('');

  // Create Shipping Zone state
  const [zoneName, setZoneName] = useState('');
  const [zoneFee, setZoneFee] = useState('15000');
  const [zoneFree, setZoneFree] = useState('300000');

  // Edit Shipping Zone state
  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [editZoneName, setEditZoneName] = useState('');
  const [editZoneFee, setEditZoneFee] = useState('15000');
  const [editZoneFree, setEditZoneFree] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAll = useCallback(async () => {
    const [vRes, zRes] = await Promise.all([
      fetch('/api/admin/commerce/vouchers', { cache: 'no-store', credentials: 'include' }),
      fetch('/api/admin/commerce/shipping-zones', { cache: 'no-store', credentials: 'include' }),
    ]);
    const vJson = await vRes.json().catch(() => ({}));
    const zJson = await zRes.json().catch(() => ({}));
    if (vJson.success) setVouchers(vJson.data || []);
    if (zJson.success) setZones(zJson.data || []);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleAddVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/commerce/vouchers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        code,
        nameVi,
        discountType,
        discountValue: Number(discountValue) || 0,
        minOrderAmount: Number(minOrder) || 0,
        usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
        expiresAt: expiresAt || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setCode('');
      setNameVi('');
      setUsageLimit('');
      setExpiresAt('');
      showToast(json.message || 'Đã tạo mã khuyến mãi');
      fetchAll();
    } else {
      showToast(json.error || 'Lỗi tạo mã khuyến mãi');
    }
  };

  const handleSaveEditVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVoucher) return;
    const res = await fetch('/api/admin/commerce/vouchers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        id: editingVoucher.id,
        nameVi: editVNameVi,
        discountType: editVType,
        discountValue: Number(editVValue) || 0,
        minOrderAmount: Number(editVMinOrder) || 0,
        usageLimit: editVUsageLimit.trim() ? Number(editVUsageLimit) : null,
        expiresAt: editVExpiresAt || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setEditingVoucher(null);
      showToast('Đã cập nhật mã khuyến mãi');
      fetchAll();
    } else {
      showToast(json.error || 'Lỗi cập nhật voucher');
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/commerce/shipping-zones', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        nameVi: zoneName,
        fee: Number(zoneFee) || 0,
        freeShipThreshold: zoneFree.trim() ? Number(zoneFree) : null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setZoneName('');
      showToast('Đã thêm khu vực giao hàng');
      fetchAll();
    } else {
      showToast(json.error || 'Lỗi thêm khu vực');
    }
  };

  const handleSaveEditZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingZone) return;
    const res = await fetch('/api/admin/commerce/shipping-zones', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        id: editingZone.id,
        nameVi: editZoneName,
        fee: Number(editZoneFee) || 0,
        freeShipThreshold: editZoneFree.trim() ? Number(editZoneFree) : null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.success) {
      setEditingZone(null);
      showToast('Đã cập nhật khu vực giao hàng');
      fetchAll();
    } else {
      showToast(json.error || 'Lỗi cập nhật khu vực');
    }
  };

  return (
    <div className="space-y-8">
      {toast && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-mono shadow-xl">
          {toast}
        </div>
      )}

      {/* Vouchers */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Tag className="w-4 h-4 text-emerald-700" />
          <span>Mã Giảm Giá &amp; Chương Trình Khuyến Mãi (Vouchers)</span>
        </div>

        <form onSubmit={handleAddVoucher} className="grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs items-end">
          <div>
            <label htmlFor="voucher-create-code" className="block font-mono text-[11px] text-slate-600 mb-1">Mã Code</label>
            <input
              id="voucher-create-code"
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CAMCU10"
              className="w-full px-3 py-2 border rounded-xl font-mono uppercase"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="voucher-create-name" className="block font-mono text-[11px] text-slate-600 mb-1">Tên chiến dịch</label>
            <input
              id="voucher-create-name"
              type="text"
              required
              value={nameVi}
              onChange={(e) => setNameVi(e.target.value)}
              placeholder="Giảm 10% cuối tuần"
              className="w-full px-3 py-2 border rounded-xl"
            />
          </div>
          <div>
            <label htmlFor="voucher-create-type" className="block font-mono text-[11px] text-slate-600 mb-1">Loại giảm</label>
            <select
              id="voucher-create-type"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
              className="w-full px-3 py-2 border rounded-xl"
            >
              <option value="PERCENT">% Giảm</option>
              <option value="FIXED">VNĐ cố định</option>
              <option value="FREE_SHIP">Freeship</option>
            </select>
          </div>
          <div>
            <label htmlFor="voucher-create-value" className="block font-mono text-[11px] text-slate-600 mb-1">Giá trị</label>
            <input
              id="voucher-create-value"
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="10"
              className="w-full px-3 py-2 border rounded-xl font-mono"
            />
          </div>
          <div>
            <label htmlFor="voucher-create-min" className="block font-mono text-[11px] text-slate-600 mb-1">Đơn tối thiểu</label>
            <input
              id="voucher-create-min"
              type="number"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              placeholder="100000"
              className="w-full px-3 py-2 border rounded-xl font-mono"
            />
          </div>
          <div>
            <label htmlFor="voucher-create-limit" className="block font-mono text-[11px] text-slate-600 mb-1">Lượt tối đa</label>
            <input
              id="voucher-create-limit"
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Không giới hạn"
              className="w-full px-3 py-2 border rounded-xl font-mono"
            />
          </div>
          <div>
            <label htmlFor="voucher-create-expires" className="block font-mono text-[11px] text-slate-600 mb-1">Hạn dùng</label>
            <input
              id="voucher-create-expires"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-2 py-2 border rounded-xl font-mono"
            />
          </div>
          <div className="sm:col-span-4 lg:col-span-8 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Tạo mã khuyến mãi
            </button>
          </div>
        </form>

        <div className="divide-y border rounded-xl">
          {vouchers.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">Chưa có mã khuyến mãi nào.</div>
          ) : (
            vouchers.map((v) => (
              <div key={v.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono font-bold text-emerald-700 mr-2">{v.code}</span>
                  <span className="text-slate-800 font-semibold">{v.nameVi}</span>
                  <span className="ml-2 font-mono text-slate-500">
                    ({v.discountType}: {v.discountValue} · Đã dùng: {v.usedCount}
                    {v.usageLimit ? `/${v.usageLimit}` : ''}
                    {v.expiresAt ? ` · HSD: ${new Date(v.expiresAt).toLocaleDateString('vi-VN')}` : ''})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVoucher(v);
                      setEditVNameVi(v.nameVi || '');
                      setEditVType(v.discountType || 'PERCENT');
                      setEditVValue(String(v.discountValue ?? 0));
                      setEditVMinOrder(String(v.minOrderAmount ?? 0));
                      setEditVUsageLimit(v.usageLimit ? String(v.usageLimit) : '');
                      setEditVExpiresAt(v.expiresAt ? new Date(v.expiresAt).toISOString().slice(0, 10) : '');
                    }}
                    className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    title="Chỉnh sửa Voucher"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/admin/commerce/vouchers', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ id: v.id, isActive: !v.isActive }),
                      });
                      fetchAll();
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold ${
                      v.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {v.isActive ? 'Đang bật' : 'Đang tắt'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/commerce/vouchers?id=${v.id}`, {
                        method: 'DELETE',
                        credentials: 'include',
                      });
                      fetchAll();
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Xóa Voucher"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Shipping Zones */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Truck className="w-4 h-4 text-emerald-700" />
          <span>Khu Vực &amp; Biểu Phí Giao Hàng</span>
        </div>

        <form onSubmit={handleAddZone} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs items-end">
          <div>
            <label htmlFor="zone-create-name" className="block font-mono text-[11px] text-slate-600 mb-1">Tên khu vực</label>
            <input
              id="zone-create-name"
              type="text"
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              placeholder="VD: P. Nghĩa Trung"
              className="w-full px-3 py-2 border rounded-xl"
            />
          </div>
          <div>
            <label htmlFor="zone-create-fee" className="block font-mono text-[11px] text-slate-600 mb-1">Phí ship (VNĐ)</label>
            <input
              id="zone-create-fee"
              type="number"
              value={zoneFee}
              onChange={(e) => setZoneFee(e.target.value)}
              placeholder="15000"
              className="w-full px-3 py-2 border rounded-xl font-mono"
            />
          </div>
          <div>
            <label htmlFor="zone-create-free" className="block font-mono text-[11px] text-slate-600 mb-1">Freeship từ (VNĐ)</label>
            <input
              id="zone-create-free"
              type="number"
              value={zoneFree}
              onChange={(e) => setZoneFree(e.target.value)}
              placeholder="300000"
              className="w-full px-3 py-2 border rounded-xl font-mono"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">
            + Thêm khu vực
          </button>
        </form>

        <div className="divide-y border rounded-xl">
          {zones.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">Chưa có khu vực giao hàng nào.</div>
          ) : (
            zones.map((z) => (
              <div key={z.id} className="p-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{z.nameVi}</span>
                  <span className="ml-2 font-mono text-emerald-700">
                    Phí: {Number(z.fee).toLocaleString('vi-VN')}đ
                  </span>
                  {z.freeShipThreshold && (
                    <span className="ml-2 font-mono text-slate-500">
                      (Freeship từ {Number(z.freeShipThreshold).toLocaleString('vi-VN')}đ)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingZone(z);
                      setEditZoneName(z.nameVi || '');
                      setEditZoneFee(String(z.fee ?? 0));
                      setEditZoneFree(z.freeShipThreshold ? String(z.freeShipThreshold) : '');
                    }}
                    className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    title="Sửa khu vực"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/commerce/shipping-zones?id=${z.id}`, {
                        method: 'DELETE',
                        credentials: 'include',
                      });
                      fetchAll();
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Xóa khu vực"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Voucher Modal */}
      {editingVoucher && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditVoucher} className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">Sửa Voucher: {editingVoucher.code}</h3>
              <button type="button" onClick={() => setEditingVoucher(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label htmlFor="voucher-edit-name" className="block font-mono text-slate-600 mb-1">Tên chiến dịch</label>
              <input
                id="voucher-edit-name"
                type="text"
                required
                value={editVNameVi}
                onChange={(e) => setEditVNameVi(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="voucher-edit-type" className="block font-mono text-slate-600 mb-1">Loại giảm</label>
                <select
                  id="voucher-edit-type"
                  value={editVType}
                  onChange={(e) => setEditVType(e.target.value as any)}
                  className="w-full px-3 py-2 border rounded-xl"
                >
                  <option value="PERCENT">% Giảm</option>
                  <option value="FIXED">VNĐ cố định</option>
                  <option value="FREE_SHIP">Freeship</option>
                </select>
              </div>
              <div>
                <label htmlFor="voucher-edit-value" className="block font-mono text-slate-600 mb-1">Giá trị</label>
                <input
                  id="voucher-edit-value"
                  type="number"
                  value={editVValue}
                  onChange={(e) => setEditVValue(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
              <div>
                <label htmlFor="voucher-edit-min" className="block font-mono text-slate-600 mb-1">Đơn tối thiểu (VNĐ)</label>
                <input
                  id="voucher-edit-min"
                  type="number"
                  value={editVMinOrder}
                  onChange={(e) => setEditVMinOrder(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
              <div>
                <label htmlFor="voucher-edit-limit" className="block font-mono text-slate-600 mb-1">Giới hạn lượt dùng</label>
                <input
                  id="voucher-edit-limit"
                  type="number"
                  value={editVUsageLimit}
                  onChange={(e) => setEditVUsageLimit(e.target.value)}
                  placeholder="Để trống = Không giới hạn"
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
            </div>
            <div>
              <label htmlFor="voucher-edit-expires" className="block font-mono text-slate-600 mb-1">Ngày hết hạn</label>
              <input
                id="voucher-edit-expires"
                type="date"
                value={editVExpiresAt}
                onChange={(e) => setEditVExpiresAt(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingVoucher(null)} className="px-4 py-2 border rounded-xl">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold">
                Lưu Voucher
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Shipping Zone Modal */}
      {editingZone && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEditZone} className="bg-white w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">Sửa Khu Vực Giao Hàng</h3>
              <button type="button" onClick={() => setEditingZone(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label htmlFor="zone-edit-name" className="block font-mono text-slate-600 mb-1">Tên khu vực</label>
              <input
                id="zone-edit-name"
                type="text"
                required
                value={editZoneName}
                onChange={(e) => setEditZoneName(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="zone-edit-fee" className="block font-mono text-slate-600 mb-1">Phí ship (VNĐ)</label>
                <input
                  id="zone-edit-fee"
                  type="number"
                  value={editZoneFee}
                  onChange={(e) => setEditZoneFee(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
              <div>
                <label htmlFor="zone-edit-free" className="block font-mono text-slate-600 mb-1">Freeship từ (VNĐ)</label>
                <input
                  id="zone-edit-free"
                  type="number"
                  value={editZoneFree}
                  onChange={(e) => setEditZoneFree(e.target.value)}
                  placeholder="Để trống nếu không áp dụng"
                  className="w-full px-3 py-2 border rounded-xl font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingZone(null)} className="px-4 py-2 border rounded-xl">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold">
                Lưu khu vực
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
