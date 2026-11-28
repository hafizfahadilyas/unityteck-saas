import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Search, Download, Eye } from 'lucide-react';
import { usePrefs } from '../../../i18n/PrefsContext';
import { useToast } from '../../common/ToastProvider';
import { GlobalModal } from '../../common/GlobalModal';
import {
  listStockMovementsApi,
  listWarehousesApi,
  type StockMovementRow,
  type WarehouseRow,
} from '../../../services/inventoryWarehousesApi';
import { WindowedPagination } from '../../common/WindowedPagination';

function typeLabel(type: string, isAr: boolean): string {
  const t = type.toLowerCase();
  const map: Record<string, [string, string]> = {
    addition: ['إضافة مخزون', 'Stock Addition'],
    stock_addition: ['إضافة مخزون', 'Stock Addition'],
    deduction: ['خصم مخزون', 'Stock Deduction'],
    stock_deduction: ['خصم مخزون', 'Stock Deduction'],
    transfer: ['نقل مخزون', 'Stock Transfer'],
    stock_transfer: ['نقل مخزون', 'Stock Transfer'],
    adjustment: ['تعديل مخزون', 'Stock Adjustment'],
    stock_adjustment: ['تعديل مخزون', 'Stock Adjustment'],
    stocktaking: ['جرد', 'Stocktaking'],
    reserved: ['محجوز للطلب', 'Reserved for Order'],
    fulfilled: ['تنفيذ الطلب', 'Fulfilled for Order'],
    return: ['مرتجع عميل', 'Customer Return'],
  };
  const pair = map[t];
  if (!pair) return type || '—';
  return isAr ? pair[0] : pair[1];
}

export const InventoryMovementsPanel: React.FC<{ storeId: string }> = ({ storeId }) => {
  const { locale } = usePrefs();
  const { toast } = useToast();
  const isAr = locale === 'ar';

  const [rows, setRows] = useState<StockMovementRow[]>([]);
  const [meta, setMeta] = useState({ total: 0, additions: 0, deductions: 0, adjustments: 0, transfers: 0 });
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [warehouseId, setWarehouseId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [detail, setDetail] = useState<StockMovementRow | null>(null);

  const load = useCallback(async () => {
    if (!storeId) return;
    setBusy(true);
    try {
      const [mov, wh] = await Promise.all([
        listStockMovementsApi(storeId, {
          search: search.trim() || undefined,
          movement_type: typeFilter === 'all' ? undefined : typeFilter,
          warehouse_id: warehouseId === 'all' ? undefined : warehouseId,
          from: from || undefined,
          to: to || undefined,
          performed_by: performedBy.trim() || undefined,
        }),
        listWarehousesApi(storeId).catch(() => ({ data: [] as WarehouseRow[] })),
      ]);
      const data = Array.isArray(mov.data) ? mov.data : [];
      setRows(data);
      setMeta({
        total: mov.meta?.total ?? data.length,
        additions: mov.meta?.additions ?? 0,
        deductions: mov.meta?.deductions ?? 0,
        adjustments: mov.meta?.adjustments ?? 0,
        transfers: mov.meta?.transfers ?? 0,
      });
      setWarehouses(Array.isArray(wh.data) ? wh.data : []);
    } catch {
      setRows([]);
      setMeta({ total: 0, additions: 0, deductions: 0, adjustments: 0, transfers: 0 });
      toast(isAr ? 'تعذر تحميل حركات المخزون' : 'Failed to load stock movements', 'error');
    } finally {
      setBusy(false);
    }
  }, [storeId, search, typeFilter, warehouseId, from, to, performedBy, toast, isAr]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [search, typeFilter, warehouseId, from, to, performedBy]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, safePage, pageSize]);

  const exportCsv = () => {
    if (rows.length === 0) {
      toast(isAr ? 'لا توجد سجلات للتصدير' : 'No records to export', 'info');
      return;
    }
    const headers = isAr
      ? ['المعرف', 'المنتج', 'رمز المنتج', 'النوع', 'التغيير', 'قبل', 'بعد', 'المستودع', 'المرجع', 'بواسطة', 'التاريخ']
      : ['ID', 'Product', 'SKU', 'Type', 'Changed', 'Before', 'After', 'Warehouse', 'Reference', 'By', 'Date'];
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.id,
          `"${(r.product_name || '').replace(/"/g, '""')}"`,
          `"${(r.product_sku || '').replace(/"/g, '""')}"`,
          `"${typeLabel(String(r.movement_type), isAr)}"`,
          r.quantity_changed,
          r.quantity_before,
          r.quantity_after,
          `"${(r.warehouse_name || '').replace(/"/g, '""')}"`,
          `"${(r.reference || '').replace(/"/g, '""')}"`,
          `"${(r.performed_by || '').replace(/"/g, '""')}"`,
          `"${(r.created_at || '').replace(/"/g, '""')}"`,
        ].join(','),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-movements-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4" data-inventory-module="c5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-[color:var(--text)] flex items-center gap-2">
            <History className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            {isAr ? 'حركات المخزون' : 'Stock Movements'}
          </h2>
          <p className="text-xs text-[color:var(--muted)] mt-1">
            {isAr
              ? 'تتبع كل العمليات والتغييرات على كميات المنتجات عبر المستودعات'
              : 'Track all operations and changes affecting product quantities across warehouses'}
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[color:var(--border)] bg-[color:var(--surface)] flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {isAr ? 'تصدير السجل' : 'Export Movement History'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: isAr ? 'إجمالي العمليات' : 'Total Operations', value: meta.total },
          { label: isAr ? 'إضافات' : 'Stock Additions', value: meta.additions },
          { label: isAr ? 'خصومات' : 'Stock Deductions', value: meta.deductions },
          { label: isAr ? 'تعديلات' : 'Stock Adjustments', value: meta.adjustments },
          { label: isAr ? 'عمليات نقل' : 'Stock Transfers', value: meta.transfers },
        ].map((c) => (
          <div key={c.label} className="u-card p-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]">
            <span className="text-[11px] font-bold text-[color:var(--muted)] block">{c.label}</span>
            <span className="text-xl font-black text-[color:var(--text)] mt-1 block">{c.value.toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[color:var(--muted)] absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بالاسم أو رمز المنتج...' : 'Search by product name or SKU...'}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-[color:var(--border)] outline-none focus:ring-2"
            style={{ ['--tw-ring-color' as string]: 'var(--accent)' }}
          />
        </div>
        <select
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] cursor-pointer"
        >
          <option value="all">{isAr ? 'كل المستودعات' : 'All Warehouses'}</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {isAr && w.name_ar ? w.name_ar : w.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] cursor-pointer"
        >
          <option value="all">{isAr ? 'كل الأنواع' : 'All Types'}</option>
          <option value="addition">{isAr ? 'إضافة مخزون' : 'Stock Addition'}</option>
          <option value="deduction">{isAr ? 'خصم مخزون' : 'Stock Deduction'}</option>
          <option value="transfer">{isAr ? 'نقل مخزون' : 'Stock Transfer'}</option>
          <option value="adjustment">{isAr ? 'تعديل مخزون' : 'Stock Adjustment'}</option>
          <option value="reserved">{isAr ? 'محجوز للطلب' : 'Reserved for Order'}</option>
          <option value="fulfilled">{isAr ? 'تنفيذ الطلب' : 'Fulfilled for Order'}</option>
          <option value="return">{isAr ? 'مرتجع عميل' : 'Customer Return'}</option>
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]"
          aria-label={isAr ? 'من تاريخ' : 'From date'}
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]"
          aria-label={isAr ? 'إلى تاريخ' : 'To date'}
        />
        <input
          value={performedBy}
          onChange={(e) => setPerformedBy(e.target.value)}
          placeholder={isAr ? 'نفّذ بواسطة...' : 'Performed by...'}
          className="px-3 py-2 text-xs rounded-xl border border-[color:var(--border)] md:col-span-2 xl:col-span-5"
        />
      </div>

      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[color:var(--border)] text-[color:var(--muted)] font-bold uppercase">
              <tr>
                <th className="py-3 px-3 text-start">{isAr ? 'رقم العملية' : 'Transaction ID'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'المنتج' : 'Product'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'رمز المنتج' : 'SKU'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'النوع' : 'Type'}</th>
                <th className="py-3 px-3 text-center">{isAr ? 'التغيير' : 'Changed'}</th>
                <th className="py-3 px-3 text-center">{isAr ? 'قبل' : 'Before'}</th>
                <th className="py-3 px-3 text-center">{isAr ? 'بعد' : 'After'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'المستودع' : 'Warehouse'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'المرجع' : 'Reference'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'بواسطة' : 'Performed By'}</th>
                <th className="py-3 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-3 px-3 text-end">{isAr ? 'إجراء' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border)]">
              {busy ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-[color:var(--muted)]">
                    {isAr ? 'جاري التحميل…' : 'Loading…'}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-[color:var(--muted)]">
                    {isAr ? 'لا توجد حركات مخزون — في انتظار البيانات' : 'No inventory movements — Waiting for Data'}
                  </td>
                </tr>
              ) : (
                paged.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-3 font-mono text-[10px]">{r.id}</td>
                    <td className="py-3 px-3 font-bold text-[color:var(--text)]">{r.product_name || '—'}</td>
                    <td className="py-3 px-3 font-mono text-[color:var(--muted)]">{r.product_sku || '—'}</td>
                    <td className="py-3 px-3">{typeLabel(String(r.movement_type), isAr)}</td>
                    <td className="py-3 px-3 text-center font-black">{r.quantity_changed > 0 ? `+${r.quantity_changed}` : r.quantity_changed}</td>
                    <td className="py-3 px-3 text-center">{r.quantity_before}</td>
                    <td className="py-3 px-3 text-center">{r.quantity_after}</td>
                    <td className="py-3 px-3">{r.warehouse_name || '—'}</td>
                    <td className="py-3 px-3">{r.reference || '—'}</td>
                    <td className="py-3 px-3">{r.performed_by || '—'}</td>
                    <td className="py-3 px-3 whitespace-nowrap">{r.created_at || '—'}</td>
                    <td className="py-3 px-3 text-end">
                      <button
                        type="button"
                        onClick={() => setDetail(r)}
                        className="w-7 h-7 rounded-lg border border-[color:var(--border)] inline-flex items-center justify-center cursor-pointer"
                        title={isAr ? 'تفاصيل العملية' : 'View Transaction Details'}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <WindowedPagination
          currentPage={safePage}
          totalPages={pageCount}
          totalCount={rows.length}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          isAr={isAr}
          itemLabel={isAr ? 'حركة مخزون' : 'movements'}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </div>

      <GlobalModal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        aria-label={isAr ? 'تفاصيل حركة المخزون' : 'Stock movement details'}
        contentClassName="w-[min(480px,94vw)] rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-xl"
      >
        {detail && (
          <div className="space-y-2 text-xs">
            <h3 className="text-sm font-black text-[color:var(--text)]">
              {isAr ? 'تفاصيل العملية' : 'Transaction Details'}
            </h3>
            {(
              [
                [isAr ? 'المعرف' : 'ID', detail.id],
                [isAr ? 'المنتج' : 'Product', detail.product_name || '—'],
                [isAr ? 'رمز المنتج' : 'SKU', detail.product_sku || '—'],
                [isAr ? 'النوع' : 'Type', typeLabel(String(detail.movement_type), isAr)],
                [isAr ? 'التغيير' : 'Changed', String(detail.quantity_changed)],
                [isAr ? 'قبل' : 'Before', String(detail.quantity_before)],
                [isAr ? 'بعد' : 'After', String(detail.quantity_after)],
                [isAr ? 'المستودع' : 'Warehouse', detail.warehouse_name || '—'],
                [isAr ? 'المرجع' : 'Reference', detail.reference || '—'],
                [isAr ? 'بواسطة' : 'Performed By', detail.performed_by || '—'],
                [isAr ? 'التاريخ' : 'Date', detail.created_at || '—'],
                [isAr ? 'ملاحظات' : 'Notes', detail.notes || '—'],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-[color:var(--border)] py-1.5">
                <span className="text-[color:var(--muted)] font-bold">{k}</span>
                <span className="text-[color:var(--text)] text-end break-all">{v}</span>
              </div>
            ))}
            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setDetail(null)} className="unity-btn-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </GlobalModal>
    </div>
  );
};
