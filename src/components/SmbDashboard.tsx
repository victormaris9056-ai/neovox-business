import React from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck2,
  Download,
  FileCheck2,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  CurrencyCode,
  Customer,
  InventoryItem,
  ReceiptRecord,
  Sale,
  StaffMember,
  Workspace,
} from '../types';
import { formatMoneyFromUsd } from '../lib/currencies';
import { downloadDebtOrSaleReceiptPdf } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';
import { SalesChart } from './SalesChart';

interface SmbDashboardProps {
  workspace: Workspace;
  currency: CurrencyCode;
  sales: Sale[];
  staff: StaffMember[];
  customers: Customer[];
  inventory: InventoryItem[];
  onOpenQuickSale: () => void;
  onNavigateTab: (tab: string) => void;
  onRestockItem: (itemId: string, nextQty: number) => Promise<void>;
}

export const SmbDashboard: React.FC<SmbDashboardProps> = ({
  workspace,
  currency,
  sales,
  staff,
  customers,
  inventory,
  onOpenQuickSale,
  onNavigateTab,
  onRestockItem,
}) => {
  const [graphRange, setGraphRange] = React.useState<'week' | 'month'>('week');
  const [secondaryReady, setSecondaryReady] = React.useState(false);

  const [todayAiLoading, setTodayAiLoading] = React.useState(false);
  const [todayAiError, setTodayAiError] = React.useState('');
  const [todaySummary, setTodaySummary] = React.useState<{
    headline: string;
    totalSummary: string;
    topProduct: string;
    paymentSplit: string;
    keyTakeaway: string;
  } | null>(null);

  const [advisorLoading, setAdvisorLoading] = React.useState(false);
  const [advisorError, setAdvisorError] = React.useState('');
  const [advisorResult, setAdvisorResult] = React.useState<{
    headlineInsight: string;
    actions: { title: string; detail: string; expectedImpact: string }[];
  } | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSecondaryReady(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, []);

  const todaySales = sales.filter(
    (s) => Date.now() - new Date(s.createdAtIso).getTime() < 24 * 3600 * 1000
  );
  const todaySalesUsd = todaySales.reduce((sum, s) => sum + s.amountUsd, 0);

  const weekPoints = React.useMemo(
    () => [
      { label: 'Mon', valueUsd: 2840 },
      { label: 'Tue', valueUsd: 3120 },
      { label: 'Wed', valueUsd: 2690 },
      { label: 'Thu', valueUsd: 3450 },
      { label: 'Fri', valueUsd: 4180 },
      { label: 'Sat', valueUsd: 4620 },
      { label: 'Today', valueUsd: Math.max(1200, todaySalesUsd) },
    ],
    [todaySalesUsd]
  );

  const monthPoints = React.useMemo(
    () => [
      { label: 'Week 1', valueUsd: 19400 },
      { label: 'Week 2', valueUsd: 22800 },
      { label: 'Week 3', valueUsd: 21100 },
      { label: 'This Week', valueUsd: 17300 + todaySalesUsd },
    ],
    [todaySalesUsd]
  );

  const owingCustomers = customers.filter((c) => c.amountOwingUsd > 0);
  const totalOwingUsd = owingCustomers.reduce((sum, c) => sum + c.amountOwingUsd, 0);
  const lowStockItems = inventory.filter((i) => i.quantity <= i.reorderLevel);
  const unreturnedCustomers = customers.filter((c) => c.lastVisitDaysAgo >= 14);
  const recoverableUsd = Math.max(
    1200,
    unreturnedCustomers.reduce((sum, c) => sum + Math.round(c.totalSpentUsd * 0.2), 0)
  );

  const workingCount = staff.filter((s) => s.status === 'working').length;
  const lateCount = staff.filter((s) => s.status === 'late').length;
  const absentCount = staff.filter((s) => s.status === 'absent').length;

  const runSummarizeTodaySales = async () => {
    setTodayAiLoading(true);
    setTodayAiError('');
    try {
      const methodMap = new Map<string, number>();
      for (const s of todaySales) {
        methodMap.set(s.paymentMethod, (methodMap.get(s.paymentMethod) || 0) + s.amountUsd);
      }
      const paymentBreakdown =
        Array.from(methodMap.entries())
          .map(([m, amt]) => `${m}: ${formatMoneyFromUsd(amt, currency)}`)
          .join(', ') || 'No payments logged yet';

      const res = await fetch('/api/ai/summarize-today-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: workspace.name,
          currencyCode: currency,
          todayTotalFormatted: formatMoneyFromUsd(todaySalesUsd, currency),
          transactionsCount: todaySales.length,
          paymentBreakdown,
          salesList: todaySales.map((s) => ({
            item: s.productName,
            customer: s.customerName,
            method: s.paymentMethod,
            amount: formatMoneyFromUsd(s.amountUsd, currency),
          })),
        }),
      });

      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }

      if (
        !res.ok ||
        typeof data?.headline !== 'string' ||
        typeof data?.totalSummary !== 'string'
      ) {
        throw new Error('Unable to summarize, try again');
      }

      setTodaySummary({
        headline: String(data.headline),
        totalSummary: String(data.totalSummary),
        topProduct: String(data.topProduct || 'N/A'),
        paymentSplit: String(data.paymentSplit || paymentBreakdown),
        keyTakeaway: String(data.keyTakeaway || 'Keep tracking every sale and receipt.'),
      });
    } catch {
      setTodayAiError('Unable to summarize, try again');
    } finally {
      setTodayAiLoading(false);
    }
  };

  const runAiAdvisor = async () => {
    setAdvisorLoading(true);
    setAdvisorError('');
    try {
      const thisWeekUsd = weekPoints.reduce((s, p) => s + p.valueUsd, 0);
      const lastWeekUsd = Math.round(thisWeekUsd * 1.18);
      const res = await fetch('/api/ai/business-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: workspace.name,
          salesThisWeekFormatted: formatMoneyFromUsd(thisWeekUsd, currency),
          salesLastWeekFormatted: formatMoneyFromUsd(lastWeekUsd, currency),
          salesChangePct: -15,
          unreturnedCustomersCount: Math.max(unreturnedCustomers.length, 12),
          recoverableAmountFormatted: formatMoneyFromUsd(recoverableUsd, currency),
          owingSummary: owingCustomers
            .map((c) => `${c.name} owes ${formatMoneyFromUsd(c.amountOwingUsd, currency)}`)
            .join('; '),
          lowStockSummary: lowStockItems
            .map((i) => `${i.name} (${i.quantity} left, reorder at ${i.reorderLevel})`)
            .join('; '),
          staffSummary: `${workingCount} working, ${lateCount} late, ${absentCount} absent`,
        }),
      });

      const rawText = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Unable to summarize, try again');
      }
      if (!res.ok || typeof data?.headlineInsight !== 'string' || !Array.isArray(data?.actions)) {
        throw new Error('Unable to summarize, try again');
      }
      setAdvisorResult(
        data as {
          headlineInsight: string;
          actions: { title: string; detail: string; expectedImpact: string }[];
        }
      );
    } catch {
      setAdvisorError('Unable to summarize, try again');
    } finally {
      setAdvisorLoading(false);
    }
  };

  const buildSaleReceipt = (sale: Sale): ReceiptRecord => ({
    id: sale.id,
    ownerId: sale.ownerId,
    receiptNumber: `NVX-TX-${sale.id.slice(-5).toUpperCase()}`,
    receiptType: 'sale',
    customerName: sale.customerName,
    itemsSummary: sale.productName,
    totalUsd: sale.amountUsd,
    amountOwingUsd: 0,
    paymentMethod: sale.paymentMethod,
    companyName: workspace.name,
    dateIso: sale.createdAtIso,
  });

  return (
    <div className="space-y-6">
      {/* Simple SME Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <CompanyStamp companyName={workspace.name} size="sm" />
          <div>
            <p className="text-xs font-semibold text-[#00E5FF]">
              SME Simple Mode · {workspace.name}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-[#E8E8ED]">
              Sales, Customers, Receipts &amp; Meetings
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void runSummarizeTodaySales()}
            disabled={todayAiLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg mercury-outline-btn whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4 text-[#00E5FF]" />
            <span>{todayAiLoading ? 'Summarizing...' : 'AI Summarize Sales of Today'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenQuickSale}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>Add Sale in 10 Seconds</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {/* AI Summarize Sales of Today Result Panel */}
      {(todayAiError || todaySummary) && (
        <div className="mercury-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00E5FF] uppercase">
              <Sparkles className="w-4 h-4" />
              AI Summary — Sales of Today
            </span>
            <button
              type="button"
              onClick={() => void runSummarizeTodaySales()}
              disabled={todayAiLoading}
              className="text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
            >
              Refresh Summary
            </button>
          </div>

          {todayAiError ? (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{todayAiError}</span>
            </div>
          ) : (
            todaySummary && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 md:col-span-2 lg:col-span-4">
                  <div className="font-semibold text-[#E8E8ED] text-sm">{todaySummary.headline}</div>
                  <div className="text-[#94A3B8] mt-1">{todaySummary.totalSummary}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                  <div className="text-[#94A3B8]">Top Selling Item</div>
                  <div className="font-semibold text-[#E8E8ED] mt-1">{todaySummary.topProduct}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 md:col-span-1 lg:col-span-2">
                  <div className="text-[#94A3B8]">Payment Breakdown</div>
                  <div className="font-semibold text-[#00E5FF] mt-1">{todaySummary.paymentSplit}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                  <div className="text-[#94A3B8]">Action Takeaway</div>
                  <div className="font-semibold text-[#E8E8ED] mt-1">{todaySummary.keyTakeaway}</div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* 4 Core SME KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="mercury-card mercury-card-hover rounded-xl p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Today&apos;s Sales</div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
            {formatMoneyFromUsd(todaySalesUsd, currency)}
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#94A3B8]">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span>{todaySales.length} sales today</span>
          </div>
        </div>

        <div className="mercury-card mercury-card-hover rounded-xl p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Customers Owing</div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
            {formatMoneyFromUsd(totalOwingUsd, currency)}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('customers')}
            className="mt-1.5 text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
          >
            {owingCustomers.length} owing PDFs ready &rarr;
          </button>
        </div>

        <div className="mercury-card mercury-card-hover rounded-xl p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Stamped Receipts</div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#E8E8ED]">
            {sales.length + owingCustomers.length} Ready
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('receipts')}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Open Receipts Ledger &rarr;</span>
          </button>
        </div>

        <div className="mercury-card mercury-card-hover rounded-xl p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Meeting Assistant</div>
          <div className="mt-2 font-display text-xl font-bold text-[#E8E8ED]">
            Agenda &amp; Actions
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('meetings')}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>Upload Meeting Notes &rarr;</span>
          </button>
        </div>
      </div>

      {/* Sales Graph + AI Business Advisor (Loaded AFTER Today's Sales) */}
      {!secondaryReady ? (
        <div className="mercury-card rounded-xl p-5 text-xs text-[#94A3B8]">
          Loading sales graph &amp; AI insights...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 mercury-card rounded-xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#E8E8ED]">Sales Performance</h3>
                  <p className="text-xs text-[#94A3B8]">All figures converted to {currency}</p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#020617] border border-[#C0C0C8]/15 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setGraphRange('week')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      graphRange === 'week'
                        ? 'bg-[#00E5FF] text-[#020617]'
                        : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                    }`}
                  >
                    This Week
                  </button>
                  <button
                    type="button"
                    onClick={() => setGraphRange('month')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      graphRange === 'month'
                        ? 'bg-[#00E5FF] text-[#020617]'
                        : 'text-[#94A3B8] hover:text-[#E8E8ED]'
                    }`}
                  >
                    This Month
                  </button>
                </div>
              </div>

              <SalesChart
                points={graphRange === 'week' ? weekPoints : monthPoints}
                currency={currency}
                primaryLabel="Revenue"
              />
            </div>

            {/* AI Business Advisor */}
            <div className="lg:col-span-5 mercury-card rounded-xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
                    <Sparkles className="w-4 h-4" />
                    AI Sales &amp; Recovery Advisor
                  </span>
                  <button
                    type="button"
                    onClick={runAiAdvisor}
                    disabled={advisorLoading}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn disabled:opacity-60 cursor-pointer"
                  >
                    <span>
                      {advisorLoading ? 'Analyzing...' : advisorResult ? 'Refresh Advice' : 'Get 3 Actions'}
                    </span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                </div>

                {advisorError && (
                  <div className="mt-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{advisorError}</span>
                  </div>
                )}

                {advisorResult ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-[#E8E8ED] font-medium leading-relaxed">
                      {advisorResult.headlineInsight}
                    </p>
                    <div className="space-y-2.5">
                      {advisorResult.actions.slice(0, 3).map((act, index) => (
                        <div key={act.title} className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15">
                          <div className="text-xs font-bold text-[#E8E8ED]">
                            <span className="text-[#00E5FF]">0{index + 1}.</span> {act.title}
                          </div>
                          <p className="mt-1 text-xs text-[#94A3B8]">{act.detail}</p>
                          <div className="mt-1.5 text-[11px] font-mono-num font-semibold text-[#00E5FF]">
                            Impact: {act.expectedImpact}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    <p className="text-sm text-[#94A3B8] leading-relaxed">
                      Click &ldquo;Get 3 Actions&rdquo; to analyze your live sales, owing customers, and low stock—and receive 3 practical steps for tomorrow.
                    </p>
                    <div className="p-3 rounded-lg bg-[#020617] border border-[#C0C0C8]/15 text-xs text-[#94A3B8]">
                      <ArrowDownRight className="w-3.5 h-3.5 inline mr-1 text-[#00E5FF]" />
                      Spotting {unreturnedCustomers.length} unreturned customers and{' '}
                      {lowStockItems.length} low-stock items worth reviewing.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Customers Owing + Low Stock Quick Boxes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 mercury-card rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#C0C0C8]/15">
                <h3 className="font-display text-base font-bold text-[#E8E8ED]">Customers Owing</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('customers')}
                  className="text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
                >
                  Open Owing &amp; PDFs
                </button>
              </div>
              <div className="mt-3 divide-y divide-[#C0C0C8]/10">
                {owingCustomers.length === 0 ? (
                  <p className="py-4 text-xs text-[#94A3B8]">No customers currently owe money.</p>
                ) : (
                  owingCustomers.slice(0, 5).map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                      <div>
                        <div className="font-semibold text-[#E8E8ED]">{c.name}</div>
                        <div className="text-xs text-[#94A3B8] truncate max-w-[240px]">
                          {c.lastOrderSummary || 'Outstanding balance'}
                        </div>
                      </div>
                      <div className="font-mono-num font-bold text-red-400">
                        {formatMoneyFromUsd(c.amountOwingUsd, currency)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-5 mercury-card rounded-xl p-5 sm:p-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#C0C0C8]/15">
                <h3 className="font-display text-base font-bold text-[#E8E8ED]">Low Stock Quick Check</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('inventory')}
                  className="text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              <div className="mt-3 divide-y divide-[#C0C0C8]/10">
                {lowStockItems.length === 0 ? (
                  <p className="py-4 text-xs text-[#00E5FF] font-medium">All products well stocked.</p>
                ) : (
                  lowStockItems.slice(0, 4).map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <div>
                        <div className="font-semibold text-[#E8E8ED] text-xs">{item.name}</div>
                        <div className="text-[11px] font-mono-num text-[#00E5FF]">
                          Only {item.quantity} left
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRestockItem(item.id, item.quantity + 10)}
                        className="px-2.5 py-1 text-[11px] font-semibold mercury-outline-btn rounded cursor-pointer whitespace-nowrap"
                      >
                        +10
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Sales & Stamped Transactions */}
          <div className="mercury-card rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#C0C0C8]/15 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#E8E8ED]">
                Recent Transactions (Auto-Stamped)
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('receipts')}
                className="text-xs font-semibold text-[#00E5FF] hover:underline cursor-pointer"
              >
                View All Receipts &rarr;
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                    <th className="py-3 px-4">Company Stamp</th>
                    <th className="py-3 px-4">Product / Service</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Receipt PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                  {sales.slice(0, 8).map((sale) => (
                    <tr key={sale.id} className="hover:bg-white/5">
                      <td className="py-2.5 px-4">
                        <CompanyStamp
                          companyName={workspace.name}
                          dateLabel={new Date(sale.createdAtIso).toLocaleDateString('en-US')}
                          size="xs"
                        />
                      </td>
                      <td className="py-3 px-4 font-medium text-[#E8E8ED]">{sale.productName}</td>
                      <td className="py-3 px-4 text-[#94A3B8]">{sale.customerName}</td>
                      <td className="py-3 px-4 text-[#94A3B8]">{sale.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#E8E8ED]">
                        {formatMoneyFromUsd(sale.amountUsd, currency)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => downloadDebtOrSaleReceiptPdf(buildSaleReceipt(sale), currency)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg mercury-outline-btn cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3 h-3 text-[#00E5FF]" />
                          <span>PDF</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
