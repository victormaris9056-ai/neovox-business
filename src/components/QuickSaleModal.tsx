import React from 'react';
import { X, Zap } from 'lucide-react';
import type { Branch, CurrencyCode, InventoryItem, PaymentMethod } from '../types';
import { getCurrencyConfig, toUsdFromCurrency } from '../lib/currencies';

interface QuickSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currency: CurrencyCode;
  branches: Branch[];
  activeBranchId: string;
  inventory: InventoryItem[];
  onSubmitSale: (data: {
    productName: string;
    amountUsd: number;
    customerName: string;
    paymentMethod: PaymentMethod;
    branchId: string;
  }) => Promise<void>;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'Card', 'Transfer', 'PayPal', 'Stripe'];

export const QuickSaleModal: React.FC<QuickSaleModalProps> = ({
  isOpen,
  onClose,
  currency,
  branches,
  activeBranchId,
  inventory,
  onSubmitSale,
}) => {
  const [productName, setProductName] = React.useState('');
  const [localAmount, setLocalAmount] = React.useState('');
  const [customerName, setCustomerName] = React.useState('');
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('Card');
  const [branchId, setBranchId] = React.useState(activeBranchId);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setBranchId(activeBranchId || branches[0]?.id || 'branch-1');
  }, [activeBranchId, branches]);

  if (!isOpen) return null;

  const currencyCfg = getCurrencyConfig(currency);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(localAmount);
    if (!productName.trim() || !customerName.trim() || Number.isNaN(numeric) || numeric <= 0) {
      return;
    }
    setSaving(true);
    try {
      const amountUsd = toUsdFromCurrency(numeric, currency);
      await onSubmitSale({
        productName: productName.trim(),
        amountUsd,
        customerName: customerName.trim(),
        paymentMethod,
        branchId,
      });
      setProductName('');
      setLocalAmount('');
      setCustomerName('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#020617]/85 flex items-center justify-center p-4">
      <div className="mercury-card rounded-xl max-w-md w-full p-6 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Add Sale modal"
          className="absolute top-4 right-4 p-2 text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#00E5FF]">
          <Zap className="w-4 h-4" />
          Add Sale in 10 Seconds
        </div>
        <h3 className="mt-1 font-display text-xl font-bold text-[#E8E8ED]">Record New Sale</h3>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">
              Product or Service
            </label>
            <input
              type="text"
              required
              list="inventory-suggestions"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Standard Product Bundle or Consulting Service"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
            <datalist id="inventory-suggestions">
              {inventory.map((item) => (
                <option key={item.id} value={item.name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                Amount ({currencyCfg.flag} {currencyCfg.code})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={localAmount}
                onChange={(e) => setLocalAmount(e.target.value)}
                placeholder="150.00"
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">
                Customer Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in or Client Name"
                className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {branches.length > 1 && (
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Branch</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    paymentMethod === method
                      ? 'bg-[#00E5FF] text-[#020617] border-[#00E5FF]'
                      : 'bg-[#020617] text-[#94A3B8] border-[#C0C0C8]/15 hover:border-[#00E5FF]/50'
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 text-sm font-bold rounded-lg mercury-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{saving ? 'Saving Sale...' : 'Save Sale Now'}</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    </div>
  );
};
