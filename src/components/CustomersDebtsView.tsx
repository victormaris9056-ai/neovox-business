import React from 'react';
import { BookmarkCheck, Check, Copy, Download, Mail, MessageCircle, Plus, Save, Sparkles, X } from 'lucide-react';
import type { Branch, CurrencyCode, Customer, ReceiptRecord, Workspace } from '../types';
import { formatMoneyFromUsd, getCurrencyConfig, toUsdFromCurrency } from '../lib/currencies';
import { downloadDebtOrSaleReceiptPdf } from '../lib/pdfStamp';
import { CompanyStamp } from './CompanyStamp';

interface CustomersDebtsViewProps {
  customers: Customer[];
  branches: Branch[];
  workspace: Workspace;
  currency: CurrencyCode;
  onAddCustomer: (c: Omit<Customer, 'id' | 'ownerId'>) => Promise<void>;
  onMarkPaid: (customerId: string) => Promise<void>;
  onSaveReceipt: (r: Omit<ReceiptRecord, 'id' | 'ownerId'>) => Promise<void>;
}

export const CustomersDebtsView: React.FC<CustomersDebtsViewProps> = ({
  customers,
  branches,
  workspace,
  currency,
  onAddCustomer,
  onMarkPaid,
  onSaveReceipt,
}) => {
  const [showAdd, setShowAdd] = React.useState(false);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [owingLocal, setOwingLocal] = React.useState('');
  const [orderSummary, setOrderSummary] = React.useState('');

  const [savedReceiptIds, setSavedReceiptIds] = React.useState<Record<string, boolean>>({});
  const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);
  const [draftLoading, setDraftLoading] = React.useState(false);
  const [draftError, setDraftError] = React.useState('');
  const [reminder, setReminder] = React.useState<{
    emailSubject: string;
    emailBody: string;
  } | null>(null);
  const [copiedType, setCopiedType] = React.useState<'email' | null>(null);

  const buildCustomerReceipt = (c: Customer): Omit<ReceiptRecord, 'id' | 'ownerId'> => ({
    receiptNumber: `NVX-DEBT-${c.id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase() || '001'}`,
    receiptType: c.amountOwingUsd > 0 ? 'debt' : 'sale',
    customerId: c.id,
    customerName: c.name,
    customerPhone: c.phone || '',
    itemsSummary: c.lastOrderSummary || 'Items bought / Account balance',
    totalUsd: Math.max(c.totalSpentUsd, c.amountOwingUsd),
    amountOwingUsd: c.amountOwingUsd,
    paymentMethod: c.amountOwingUsd > 0 ? 'Owing / Credit' : 'Transfer',
    companyName: workspace.name,
    dateIso: new Date().toISOString(),
  });

  const handleSaveDebtReceipt = async (c: Customer) => {
    const receipt = buildCustomerReceipt(c);
    await onSaveReceipt(receipt);
    setSavedReceiptIds((prev) => ({ ...prev, [c.id]: true }));
  };

  const handleDownloadPdf = (c: Customer) => {
    const base = buildCustomerReceipt(c);
    downloadDebtOrSaleReceiptPdf({ ...base, id: c.id, ownerId: c.ownerId }, currency);
  };

  const buildWhatsAppHref = (c: Customer) => {
    const cleanPhone = (c.phone || '').replace(/[^\d]/g, '');
    const dateText = new Date().toLocaleDateString('en-US');
    const totalAmount = Math.max(c.totalSpentUsd, c.amountOwingUsd);
    const text = [
      `Official Owing Receipt - ${workspace.name}`,
      `Customer: ${c.name}`,
      `Items Bought: ${c.lastOrderSummary || 'Recent order'}`,
      `Total: ${formatMoneyFromUsd(totalAmount, currency, 2)}`,
      `Amount Owing: ${formatMoneyFromUsd(c.amountOwingUsd, currency, 2)}`,
      `Date: ${dateText}`,
      `Thank you for your business.`,
    ].join('\n');
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const owingUsd = owingLocal ? toUsdFromCurrency(Number(owingLocal), currency) : 0;
    const branch = branches[0];
    await onAddCustomer({
      managerUid: branch?.managerUid || '',
      branchId: branch?.id || 'branch-1',
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      totalSpentUsd: owingUsd > 0 ? owingUsd : 250,
      amountOwingUsd: Math.max(0, owingUsd),
      lastVisitDaysAgo: 1,
      purchaseCount: 1,
      lastOrderSummary: orderSummary.trim() || 'Recent order',
    });
    setName('');
    setEmail('');
    setPhone('');
    setOwingLocal('');
    setOrderSummary('');
    setShowAdd(false);
  };

  const handleDraftReminder = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setDraftLoading(true);
    setDraftError('');
    setReminder(null);
    try {
      const res = await fetch('/api/ai/payment-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customer.name,
          amountFormatted: formatMoneyFromUsd(customer.amountOwingUsd, currency, 2),
          businessName: workspace.name,
          country: workspace.country,
          lastOrderSummary: customer.lastOrderSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not draft reminder.');
      setReminder(data);
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : 'Unable to generate payment reminder.');
    } finally {
      setDraftLoading(false);
    }
  };

  const handleCopy = (text: string, type: 'email') => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1800);
  };

  const totalOwingUsd = customers.reduce((sum, c) => sum + c.amountOwingUsd, 0);
  const currCfg = getCurrencyConfig(currency);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <CompanyStamp companyName={workspace.name} size="sm" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#E8E8ED]">Customers &amp; Owing</h2>
            <p className="text-sm text-[#94A3B8]">
              Total outstanding across {customers.filter((c) => c.amountOwingUsd > 0).length} owing customers:{' '}
              <span className="font-mono-num font-bold text-[#00E5FF]">
                {formatMoneyFromUsd(totalOwingUsd, currency)}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
          <span className="btn-arrow" aria-hidden="true">→</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddSubmit}
          className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Customer Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jessica Williams"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jessica@example.com"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 000 555 0100"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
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
              placeholder="0"
              className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Items Bought / Invoice Note</label>
            <input
              type="text"
              value={orderSummary}
              onChange={(e) => setOrderSummary(e.target.value)}
              placeholder="e.g. 3 Product Bundles (Balance due)"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-[#E8E8ED] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
            >
              <span>Save Customer</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}

      <div className="mercury-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                <th className="py-3 px-4">Customer &amp; Contact</th>
                <th className="py-3 px-4">Items Bought &amp; History</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Amount Owing</th>
                <th className="py-3 px-4 text-right">Debt Receipt &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-white/5">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-[#E8E8ED]">{c.name}</div>
                    <div className="text-xs text-[#94A3B8]">
                      {c.email || 'No email'} {c.phone ? `· ${c.phone}` : ''}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="text-[#E8E8ED]">{c.lastOrderSummary || 'Regular customer'}</div>
                    <div className="text-xs text-[#94A3B8]">
                      {c.purchaseCount} orders · Last visit {c.lastVisitDaysAgo} days ago
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num text-[#94A3B8]">
                    {formatMoneyFromUsd(c.totalSpentUsd, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-bold">
                    {c.amountOwingUsd > 0 ? (
                      <span className="text-red-400">{formatMoneyFromUsd(c.amountOwingUsd, currency)}</span>
                    ) : (
                      <span className="text-[#00E5FF]">Settled</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {c.amountOwingUsd > 0 ? (
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSaveDebtReceipt(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg mercury-outline-btn whitespace-nowrap cursor-pointer"
                        >
                          {savedReceiptIds[c.id] ? (
                            <BookmarkCheck className="w-3.5 h-3.5 text-[#00E5FF]" />
                          ) : (
                            <Save className="w-3.5 h-3.5 text-[#00E5FF]" />
                          )}
                          <span>{savedReceiptIds[c.id] ? 'Saved' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg mercury-btn whitespace-nowrap cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                        <a
                          href={buildWhatsAppHref(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg mercury-outline-btn text-[#00E5FF] whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDraftReminder(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg mercury-outline-btn whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" />
                          <span>Email AI</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onMarkPaid(c.id)}
                          className="px-2.5 py-1.5 text-xs font-semibold mercury-outline-btn rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg mercury-outline-btn whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#00E5FF]" />
                        <span>Receipt PDF</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Payment Reminder Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
          <div className="mercury-card rounded-xl max-w-xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedCustomer(null)}
              aria-label="Close reminder modal"
              className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-xl font-bold text-[#E8E8ED]">
              AI Payment Reminder — {selectedCustomer.name}
            </h3>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Balance owing:{' '}
              <span className="font-mono-num font-semibold text-red-400">
                {formatMoneyFromUsd(selectedCustomer.amountOwingUsd, currency, 2)}
              </span>
            </p>

            {draftLoading && (
              <div className="my-8 text-center text-sm text-[#94A3B8]">
                Drafting polite international English email reminder...
              </div>
            )}

            {draftError && (
              <div className="mt-4 p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
                {draftError}
              </div>
            )}

            {reminder && (
              <div className="mt-5 space-y-5">
                <div className="p-4 rounded-lg border border-[#C0C0C8]/15 bg-[#020617]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E8E8ED]">
                      <Mail className="w-4 h-4 text-[#00E5FF]" />
                      Polite Email
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`Subject: ${reminder.emailSubject}\n\n${reminder.emailBody}`, 'email')
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#00E5FF] cursor-pointer"
                    >
                      {copiedType === 'email' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedType === 'email' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-[#00E5FF] mb-1">
                    Subject: {reminder.emailSubject}
                  </div>
                  <p className="text-sm text-[#94A3B8] whitespace-pre-wrap">{reminder.emailBody}</p>
                  {selectedCustomer.email && (
                    <a
                      href={`mailto:${selectedCustomer.email}?subject=${encodeURIComponent(
                        reminder.emailSubject
                      )}&body=${encodeURIComponent(reminder.emailBody)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF] hover:underline"
                    >
                      Open Email Client
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
