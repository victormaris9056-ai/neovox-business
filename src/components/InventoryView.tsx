import React from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import type { Branch, CurrencyCode, InventoryItem } from '../types';
import { formatMoneyFromUsd, getCurrencyConfig, toUsdFromCurrency } from '../lib/currencies';

interface InventoryViewProps {
  inventory: InventoryItem[];
  branches: Branch[];
  currency: CurrencyCode;
  onAddItem: (item: Omit<InventoryItem, 'id' | 'ownerId'>) => Promise<void>;
  onUpdateQuantity: (itemId: string, nextQty: number) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  branches,
  currency,
  onAddItem,
  onUpdateQuantity,
  onDeleteItem,
}) => {
  const [showAdd, setShowAdd] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [name, setName] = React.useState('');
  const [category, setCategory] = React.useState('General');
  const [quantity, setQuantity] = React.useState('25');
  const [reorderLevel, setReorderLevel] = React.useState('10');
  const [unitPriceLocal, setUnitPriceLocal] = React.useState('45');

  const currCfg = getCurrencyConfig(currency);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const branch = branches[0];
    await onAddItem({
      managerUid: branch?.managerUid || '',
      branchId: branch?.id || 'branch-1',
      name: name.trim(),
      category: category.trim() || 'General',
      quantity: Math.max(0, Math.round(Number(quantity) || 0)),
      reorderLevel: Math.max(1, Math.round(Number(reorderLevel) || 5)),
      unitPriceUsd: Math.max(0, toUsdFromCurrency(Number(unitPriceLocal) || 0, currency)),
    });
    setName('');
    setShowAdd(false);
  };

  const filtered = inventory.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = inventory.filter((i) => i.quantity <= i.reorderLevel).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#E8E8ED]">Stock &amp; Inventory</h2>
          <p className="text-sm text-[#94A3B8]">
            {inventory.length} products tracked ·{' '}
            <span className={lowStockCount > 0 ? 'font-semibold text-[#00E5FF]' : 'text-[#94A3B8]'}>
              {lowStockCount} low stock alerts
            </span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="px-3 py-2 text-sm bg-[#0F172A] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
          />
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Product Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Standard Product Unit"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Category</label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Quantity</label>
            <input
              type="number"
              min="0"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">
              Low Alert / Price ({currCfg.code})
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1"
                required
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                title="Low stock alert threshold"
                className="w-full px-2.5 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={unitPriceLocal}
                onChange={(e) => setUnitPriceLocal(e.target.value)}
                title="Unit price"
                className="w-full px-2.5 py-2 text-sm font-mono-num bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-5 flex justify-end gap-3">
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
              <span>Save Product</span>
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
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Unit Price</th>
                <th className="py-3 px-4 text-right">In Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
              {filtered.map((item) => {
                const isLow = item.quantity <= item.reorderLevel;
                return (
                  <tr key={item.id} className="hover:bg-white/5">
                    <td className="py-3.5 px-4 font-semibold text-[#E8E8ED]">{item.name}</td>
                    <td className="py-3.5 px-4 text-[#94A3B8]">{item.category}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#94A3B8]">
                      {formatMoneyFromUsd(item.unitPriceUsd, currency, 2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#E8E8ED]">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-4">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#00E5FF]" />
                          Low Stock (Alert &le; {item.reorderLevel})
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#94A3B8]">Healthy</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1))}
                          className="px-2.5 py-1 text-xs font-semibold border border-[#C0C0C8]/15 bg-[#020617] text-[#E8E8ED] rounded hover:border-[#00E5FF]/50 cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 10)}
                          className="px-2.5 py-1 text-xs font-semibold mercury-outline-btn rounded cursor-pointer"
                        >
                          +10 Restock
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1.5 text-[#94A3B8] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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
};
