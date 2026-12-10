'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Laptop, FileClock, Trash2, RefreshCw } from 'lucide-react';

export default function AdminSecurityAuditManager({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [auditQuery, setAuditQuery] = useState('');
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchAll = useCallback(async () => {
    const params = new URLSearchParams({ module: moduleFilter });
    if (auditQuery.trim()) params.set('q', auditQuery.trim());
    const [sRes, aRes] = await Promise.all([
      fetch('/api/admin/sessions', { cache: 'no-store', credentials: 'include' }),
      isSuperAdmin
        ? fetch(`/api/admin/audit-logs?${params.toString()}`, { cache: 'no-store', credentials: 'include' })
        : Promise.resolve(null),
    ]);
    const sJson = await sRes.json().catch(() => ({}));
    if (sJson.success) setSessions(sJson.data || []);
    if (aRes) {
      const aJson = await aRes.json().catch(() => ({}));
      if (aJson.success) setAuditLogs(aJson.data || []);
    }
  }, [isSuperAdmin, moduleFilter, auditQuery]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const revokeSession = async (id: string) => {
    const res = await fetch(`/api/admin/sessions?id=${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      showToast('Đã thu hồi phiên thiết bị');
      fetchAll();
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-mono shadow-xl">
          {toast}
        </div>
      )}

      {/* 1-Step Security & Lockout Card (Zero 2FA/OTP) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 font-bold uppercase">
          <ShieldCheck className="w-4 h-4" />
          <span>BẢO MẬT ĐĂNG NHẬP 1 BƯỚC &amp; KHÓA TỰ ĐỘNG</span>
        </div>
        <h3 className="text-lg font-bold text-slate-900">
          Trạng thái bảo vệ: ĐANG BẬT (Tự khóa 15 phút khi sai quá 5 lần)
        </h3>
        <p className="text-sm text-slate-600">
          Cổng quản trị sử dụng đăng nhập 1 bước gọn nhẹ kết hợp khóa tạm thời 15 phút theo IP &amp; tên đăng nhập nếu nhập sai quá 5 lần liên tiếp (đã gỡ bỏ xác thực OTP/2FA rườm rà).
        </p>
      </div>

      {/* Active Sessions */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Laptop className="w-4 h-4 text-emerald-700" />
            <span>Quản Lý Phiên Đăng Nhập Thiết Bị ({sessions.length})</span>
          </div>
          <button onClick={fetchAll} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y border rounded-xl">
          {sessions.length === 0 ? (
            <div className="p-4 text-xs text-slate-500">Chưa có phiên đăng nhập được lưu.</div>
          ) : (
            sessions.map((s) => (
              <div key={s.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 flex items-center gap-2">
                    <span>{s.fullName || s.username}</span>
                    <span className="font-mono text-[11px] text-slate-500">({s.role})</span>
                    {s.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                        Thiết bị hiện tại
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 truncate">
                    IP: {s.ipAddress || 'n/a'} · {s.userAgent || 'Browser'}
                  </div>
                </div>
                {!s.isCurrent && (
                  <button
                    onClick={() => revokeSession(s.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-mono font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Thu hồi
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Audit Log */}
      {isSuperAdmin && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileClock className="w-4 h-4 text-emerald-700" />
              <span>Nhật Ký Kiểm Toán Hệ Thống (Audit Log &amp; Diff)</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="audit-search-input" className="sr-only">Tìm kiếm nhật ký Audit</label>
              <input
                id="audit-search-input"
                type="text"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder="Tìm action, username..."
                className="px-3 py-1.5 border rounded-xl text-xs"
              />
              <label htmlFor="audit-module-filter" className="sr-only">Lọc theo phân hệ</label>
              <select
                id="audit-module-filter"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="px-3 py-1.5 border rounded-xl text-xs font-mono"
              >
                <option value="ALL">Tất cả phân hệ</option>
                <option value="AUTH">AUTH (Đăng nhập / Khóa IP)</option>
                <option value="PIM">PIM (Sản phẩm)</option>
                <option value="INVENTORY">INVENTORY (Kho)</option>
                <option value="OMS">OMS (Đơn hàng)</option>
                <option value="CRM">CRM (Khách hàng / Voucher)</option>
                <option value="SYSTEM">SYSTEM (Chế độ Kép / Cài đặt)</option>
              </select>
            </div>
          </div>

          <div className="divide-y border rounded-xl max-h-96 overflow-y-auto">
            {auditLogs.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">Chưa có bản ghi kiểm toán nào.</div>
            ) : (
              auditLogs.map((log) => {
                const hasDiff = Boolean(log.beforeData || log.afterData);
                const isExpanded = expandedDiffId === log.id;
                return (
                  <div key={log.id} className="p-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-white font-mono text-[10px] mr-2">
                          {log.module}
                        </span>
                        <span className="font-mono font-bold text-slate-900">{log.action}</span>
                        {log.details && <span className="ml-2 text-slate-500">{log.details}</span>}
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
                        {hasDiff && (
                          <button
                            type="button"
                            onClick={() => setExpandedDiffId(isExpanded ? null : log.id)}
                            className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold"
                          >
                            {isExpanded ? 'Ẩn Diff' : 'Xem Diff'}
                          </button>
                        )}
                        <span>
                          @{log.username || 'system'} · {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </div>

                    {isExpanded && hasDiff && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px]">
                        <div>
                          <div className="font-bold text-rose-700 mb-1">Trước (Before)</div>
                          <pre className="whitespace-pre-wrap break-all text-slate-700 max-h-40 overflow-auto">
                            {log.beforeData ? JSON.stringify(log.beforeData, null, 2) : '—'}
                          </pre>
                        </div>
                        <div>
                          <div className="font-bold text-emerald-700 mb-1">Sau (After)</div>
                          <pre className="whitespace-pre-wrap break-all text-slate-700 max-h-40 overflow-auto">
                            {log.afterData ? JSON.stringify(log.afterData, null, 2) : '—'}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
