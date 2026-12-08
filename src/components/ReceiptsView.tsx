import React from 'react';
import { Download, FileCheck2, MessageCircle, Plus } from 'lucide-react';
import type { CurrencyCode, PaymentMethod, ReceiptRecord, Sale, Workspace } from '../types';
import { formatMoneyFromUsd, getCurrencyConfig, toUsdFromCurrency } from '../lib/currencies';
import { downloadDebtOrSaleReceiptPdf } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';

interface ReceiptsViewProps {
  workspace: Workspace;
  receipts: ReceiptRecord[];
  sales: Sale[];
  currency: CurrencyCode;
  onAddReceipt: (r: Omit<ReceiptRecord, 'id' | 'ownerId'>) => Promise<void>;
}

export const ReceiptsView: React.FC<ReceiptsViewProps> = ({
  workspace,
  receipts,
  sales,
  currency,
  onAddReceipt,
}) => {
  const [filter, setFilter] = React.useState<'all' | 'debt' | 'sale'>('all');
  const [showCreate, setShowCreate] = React.useState(false);
  const [receiptType, setReceiptType] = React.useState<'debt' | 'sale'>('debt');
  const [customerName, setCustomerName] = React.useState('');
  const [customerPhone, setCustomerPhone] = React.useState('');
  const [itemsSummary, setItemsSummary] = React.useState('');
  const [totalLocal, setTotalLocal] = React.useState('');
  const [owingLocal, setOwingLocal] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod | 'Owing / Credit'>('Owing / Credit');
  const [saving, setSaving] = React.useState(false);

  const currCfg = getCurrencyConfig(currency);

  // Merge explicitly saved receipts with live stamped sale receipts
  const combinedReceipts = React.useMemo<ReceiptRecord[]>(() => {
    const savedMap = new Set(receipts.map((r) => `${r.customerName}|${r.itemsSummary}|${Math.round(r.totalUsd)}`));
    const saleDerived: ReceiptRecord[] = sales
      .filter((s) => !savedMap.has(`${s.customerName}|${s.productName}|${Math.round(s.amountUsd)}`))
      .map((s) => ({
        id: `auto-${s.id}`,
        ownerId: s.ownerId,
        receiptNumber: `NVX-TX-${s.id.slice(-5).toUpperCase()}`,
        receiptType: 'sale',
        customerName: s.customerName,
        itemsSummary: s.productName,
        totalUsd: s.amountUsd,
        amountOwingUsd: 0,
        paymentMethod: s.paymentMethod,
        companyName: workspace.name,
        dateIso: s.createdAtIso,
      }));

    return [...receipts, ...saleDerived]
      .map((r) => ({ ...r, companyName: workspace.name }))
      .sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime());
  }, [receipts, sales, workspace.name]);

  const filteredReceipts = combinedReceipts.filter((r) => {
    if (filter === 'debt') return r.receiptType === 'debt' || r.amountOwingUsd > 0;
    if (filter === 'sale') return r.receiptType === 'sale' && r.amountOwingUsd <= 0;
    return true;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !itemsSummary.trim() || !totalLocal) return;
    setSaving(true);
    try {
      const totalUsd = Math.max(0, toUsdFromCurrency(Number(totalLocal), currency));
      const amountOwingUsd =
        receiptType === 'debt'
          ? Math.max(0, toUsdFromCurrency(Number(owingLocal || totalLocal), currency))
          : 0;
      await onAddReceipt({
        receiptNumber: `NVX-${receiptType === 'debt' ? 'DEBT' : 'SALE'}-${Date.now().toString().slice(-4)}`,
        receiptType,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        itemsSummary: itemsSummary.trim(),
        totalUsd,
        amountOwingUsd,
        paymentMethod: receiptType === 'debt' ? 'Owing / Credit' : paymentMethod,
        companyName: workspace.name,
        dateIso: new Date().toISOString(),
      });
      setCustomerName('');
      setCustomerPhone('');
      setItemsSummary('');
      setTotalLocal('');
      setOwingLocal('');
      setShowCreate(false);
    } finally {
      setSaving(false);
    }
  };

  const buildWhatsAppLink = (r: ReceiptRecord) => {
    const cleanPhone = (r.customerPhone || '').replace(/[^\d]/g, '');
    const msg = [
      `Official Owing Receipt from ${r.companyName}`,
      `Receipt No: ${r.receiptNumber}`,
      `Customer: ${r.customerName}`,
      `Items Bought: ${r.itemsSummary}`,
      `Total: ${formatMoneyFromUsd(r.totalUsd, currency, 2)}`,
      `Amount Owing: ${formatMoneyFromUsd(r.amountOwingUsd, currency, 2)}`,
      `Date: ${new Date(r.dateIso).toLocaleDateString('en-US')}`,
      `Please find your stamped PDF receipt attached.`,
    ].join('\n');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <CompanyStamp companyName={workspace.name} size="sm" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#E8E8ED]">
              Stamped Receipts Ledger
            </h2>
            <p className="text-sm text-[#94A3B8]">
              Every sale &amp; owing receipt automatically carries{' '}
              <span className="text-[#00E5FF] font-semibold">{workspace.name}</span>&apos;s verified company stamp.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Stamped Receipt</span>
          <span className="btn-arrow" aria-hidden="true">→</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Receipt Type</label>
            <select
              value={receiptType}
              onChange={(e) => {
                const next = e.target.value as 'debt' | 'sale';
                setReceiptType(next);
                setPaymentMethod(next === 'debt' ? 'Owing / Credit' : 'Transfer');
              }}
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            >
              <option value="debt">Owing / Debt Receipt</option>
              <option value="sale">Paid Sale Receipt</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Customer Name</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer full name"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Customer Phone (for WhatsApp)</label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+1 555 010 2938"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Items Bought</label>
            <input
              type="text"
              required
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder="e.g. 4x Wholesale Units + Priority Delivery"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">
              Total Invoice ({currCfg.code})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={totalLocal}
              onChange={(e) => setTotalLocal(e.target.value)}
              placeholder="500"
              className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          {receiptType === 'debt' && (
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                Amount Owing ({currCfg.code})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={owingLocal}
                onChange={(e) => setOwingLocal(e.target.value)}
                placeholder={totalLocal || '250'}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-[#E8E8ED] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer disabled:opacity-60"
            >
              <span>{saving ? 'Saving...' : 'Save Stamped Receipt'}</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Receipts (${combinedReceipts.length})` },
            {
              id: 'debt',
              label: `Owing / Debt (${combinedReceipts.filter((r) => r.receiptType === 'debt' || r.amountOwingUsd > 0).length})`,
            },
            {
              id: 'sale',
              label: `Paid Sales (${combinedReceipts.filter((r) => r.receiptType === 'sale' && r.amountOwingUsd <= 0).length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              filter === tab.id
                ? 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40'
                : 'bg-[#0F172A] text-[#94A3B8] border border-[#C0C0C8]/15 hover:text-[#E8E8ED]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredReceipts.map((r) => {
          const isOwing = r.amountOwingUsd > 0 || r.receiptType === 'debt';
          const dateLabel = new Date(r.dateIso).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          return (
            <div key={r.id} className="mercury-card rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-xs font-mono-num font-bold text-[#00E5FF]">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      {r.receiptNumber}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        isOwing
                          ? 'bg-red-950/60 text-red-300 border border-red-500/30'
                          : 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/30'
                      }`}
                    >
                      {isOwing ? 'Owing Receipt' : 'Paid Receipt'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[#E8E8ED] truncate">
                    {r.customerName}
                  </h3>
                  <p className="text-xs text-[#94A3B8] mt-0.5">{r.itemsSummary}</p>
                  <p className="text-xs text-[#94A3B8] mt-1">Date: {dateLabel}</p>
                </div>

                <CompanyStamp companyName={workspace.name} dateLabel={dateLabel} size="sm" />
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                <div>
                  <div className="text-[11px] text-[#94A3B8]">Total</div>
                  <div className="font-mono-num text-sm font-bold text-[#E8E8ED]">
                    {formatMoneyFromUsd(r.totalUsd, currency, 2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#94A3B8]">Amount Owing</div>
                  <div
                    className={`font-mono-num text-sm font-bold ${
                      isOwing ? 'text-red-400' : 'text-[#00E5FF]'
                    }`}
                  >
                    {formatMoneyFromUsd(r.amountOwingUsd, currency, 2)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadDebtOrSaleReceiptPdf(r, currency)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                {isOwing && (
                  <a
                    href={buildWhatsAppLink(r)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg mercury-outline-btn text-[#00E5FF] hover:border-[#00E5FF]/50"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Send on WhatsApp</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
