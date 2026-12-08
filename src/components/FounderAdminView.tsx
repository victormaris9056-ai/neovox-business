import React from 'react';
import { Building2, Download, RefreshCw, ShieldCheck, Trash2, Users } from 'lucide-react';
import type { CurrencyCode, ReceiptRecord } from '../types';
import { formatMoneyFromUsd } from '../lib/currencies';
import {
  deleteSaleAsFounder,
  deleteWorkspaceAsFounder,
  fetchFounderPlatformOverview,
  type FounderOverviewData,
} from '../lib/firestoreService';
import { downloadDebtOrSaleReceiptPdf } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';

interface FounderAdminViewProps {
  userEmail?: string | null;
  currency: CurrencyCode;
  onSelectWorkspace?: (workspaceId: string) => void;
}

export const FOUNDER_EMAIL = 'victormaris9056@gmail.com';

export const FounderAdminView: React.FC<FounderAdminViewProps> = ({
  userEmail,
  currency,
  onSelectWorkspace,
}) => {
  const isFounder = (userEmail || '').toLowerCase() === FOUNDER_EMAIL;
  const [subTab, setSubTab] = React.useState<'companies' | 'users' | 'transactions'>('companies');
  const [data, setData] = React.useState<FounderOverviewData>({
    users: [],
    workspaces: [],
    transactions: [],
  });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [confirmDeleteWs, setConfirmDeleteWs] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    if (!isFounder) return;
    setLoading(true);
    setError('');
    try {
      const overview = await fetchFounderPlatformOverview();
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, [isFounder]);

  React.useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (!isFounder) {
    return (
      <div className="mercury-card rounded-xl p-8 text-center space-y-2">
        <ShieldCheck className="w-8 h-8 text-[#00E5FF] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#E8E8ED]">Founder Access Restricted</h2>
        <p className="text-sm text-[#94A3B8]">
          Sign in with verified founder credentials to manage platform users, companies, and transactions.
        </p>
      </div>
    );
  }

  const handleDeleteWorkspace = async (workspaceId: string) => {
    if (confirmDeleteWs !== workspaceId) {
      setConfirmDeleteWs(workspaceId);
      return;
    }
    try {
      await deleteWorkspaceAsFounder(workspaceId);
      setData((prev) => ({
        ...prev,
        workspaces: prev.workspaces.filter((w) => w.id !== workspaceId),
        transactions: prev.transactions.filter((t) => t.workspaceId !== workspaceId),
      }));
      setConfirmDeleteWs(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove workspace.');
    }
  };

  const handleDeleteSale = async (workspaceId: string, saleId: string) => {
    try {
      await deleteSaleAsFounder(workspaceId, saleId);
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== saleId),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove transaction.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#00E5FF] uppercase">
            <ShieldCheck className="w-4 h-4" />
            Founder Master Console ({FOUNDER_EMAIL})
          </div>
          <h2 className="font-display text-2xl font-bold text-[#E8E8ED] mt-1">
            Platform Users, Companies &amp; Transactions
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Refreshing...' : 'Refresh Platform Data'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mercury-card rounded-xl p-4">
          <div className="text-xs text-[#94A3B8]">Registered Users</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#E8E8ED]">{data.users.length}</div>
        </div>
        <div className="mercury-card rounded-xl p-4">
          <div className="text-xs text-[#94A3B8]">Active Companies</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#00E5FF]">{data.workspaces.length}</div>
        </div>
        <div className="mercury-card rounded-xl p-4">
          <div className="text-xs text-[#94A3B8]">All Company Transactions</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#E8E8ED]">{data.transactions.length}</div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'companies', label: `All Companies (${data.workspaces.length})`, icon: Building2 },
            { id: 'users', label: `All Users (${data.users.length})`, icon: Users },
            { id: 'transactions', label: `All Transactions (${data.transactions.length})`, icon: ShieldCheck },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === tab.id
                ? 'bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/40'
                : 'bg-[#0F172A] text-[#94A3B8] border border-[#C0C0C8]/15 hover:text-[#E8E8ED]'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {subTab === 'companies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.workspaces.map((ws) => (
            <div key={ws.id} className="mercury-card rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <CompanyStamp companyName={ws.name} size="sm" />
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-[#E8E8ED] truncate">{ws.name}</div>
                  <div className="text-xs text-[#94A3B8]">
                    Mode: <span className="uppercase text-[#00E5FF]">{ws.mode}</span> · Plan:{' '}
                    <span className="uppercase">{ws.plan}</span> · {ws.baseCurrency}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">Owner UID: {ws.ownerId}</div>
                </div>
              </div>

              <div className="flex flex-col gap-2 shrink-0">
                {onSelectWorkspace && (
                  <button
                    type="button"
                    onClick={() => onSelectWorkspace(ws.id)}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
                  >
                    Open
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDeleteWorkspace(ws.id)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-red-500/40 text-red-300 hover:bg-red-950/50 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{confirmDeleteWs === ws.id ? 'Confirm?' : 'Delete'}</span>
                </button>
              </div>
            </div>
          ))}
          {data.workspaces.length === 0 && !loading && (
            <div className="mercury-card rounded-xl p-6 text-sm text-[#94A3B8]">
              No cloud companies found yet.
            </div>
          )}
        </div>
      )}

      {subTab === 'users' && (
        <div className="mercury-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                  <th className="py-3 px-4">User Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Workspace ID</th>
                  <th className="py-3 px-4">UID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                {data.users.map((u) => (
                  <tr key={u.uid} className="hover:bg-white/5">
                    <td className="py-3 px-4 font-semibold text-[#E8E8ED]">{u.displayName || 'User'}</td>
                    <td className="py-3 px-4 text-[#00E5FF]">{u.email}</td>
                    <td className="py-3 px-4 text-xs font-mono-num text-[#94A3B8]">
                      {u.activeWorkspaceId || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-num text-[#94A3B8]">{u.uid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'transactions' && (
        <div className="mercury-card rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                  <th className="py-3 px-4">Stamp</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Item &amp; Customer</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                {data.transactions.map((tx) => {
                  const receiptPayload: ReceiptRecord = {
                    id: tx.id,
                    ownerId: tx.ownerId,
                    receiptNumber: `NVX-ADM-${tx.id.slice(-4).toUpperCase()}`,
                    receiptType: 'sale',
                    customerName: tx.customerName,
                    itemsSummary: tx.productName,
                    totalUsd: tx.amountUsd,
                    amountOwingUsd: 0,
                    paymentMethod: tx.paymentMethod,
                    companyName: tx.companyName,
                    dateIso: tx.createdAtIso,
                  };
                  return (
                    <tr key={`${tx.workspaceId}-${tx.id}`} className="hover:bg-white/5">
                      <td className="py-2.5 px-4">
                        <CompanyStamp companyName={tx.companyName} size="xs" />
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#E8E8ED]">{tx.companyName}</td>
                      <td className="py-2.5 px-4">
                        <div className="text-[#E8E8ED]">{tx.productName}</div>
                        <div className="text-xs text-[#94A3B8]">{tx.customerName}</div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#94A3B8]">{tx.paymentMethod}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold text-[#00E5FF]">
                        {formatMoneyFromUsd(tx.amountUsd, currency)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => downloadDebtOrSaleReceiptPdf(receiptPayload, currency)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg mercury-outline-btn cursor-pointer"
                          >
                            <Download className="w-3 h-3 text-[#00E5FF]" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSale(tx.workspaceId, tx.id)}
                            className="p-1.5 text-red-400 hover:text-red-300 cursor-pointer"
                            aria-label="Delete transaction"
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
      )}
    </div>
  );
};
