import React from 'react';
import type { CurrencyCode } from '../types';
import { formatMoneyFromUsd } from '../lib/currencies';

interface ChartPoint {
  label: string;
  valueUsd: number;
  secondaryUsd?: number;
}

interface SalesChartProps {
  points: ChartPoint[];
  currency: CurrencyCode;
  height?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export const SalesChart: React.FC<SalesChartProps> = ({
  points,
  currency,
  height = 210,
  primaryLabel = 'Sales',
  secondaryLabel,
}) => {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const maxVal = Math.max(
    100,
    ...points.map((p) => Math.max(p.valueUsd, p.secondaryUsd ?? 0))
  );

  return (
    <div className="w-full">
      <div
        className="flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 border-b border-[#C0C0C8]/15"
        style={{ height }}
      >
        {points.map((pt, idx) => {
          const hPct = Math.max(6, Math.round((pt.valueUsd / maxVal) * 100));
          const secPct =
            pt.secondaryUsd !== undefined
              ? Math.max(6, Math.round((pt.secondaryUsd / maxVal) * 100))
              : null;
          const isDrop = pt.secondaryUsd !== undefined && pt.valueUsd < pt.secondaryUsd;
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={pt.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(isHovered ? null : idx)}
              className="relative flex-1 h-full flex flex-col justify-end items-center group"
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 bg-[#020617] border border-[#00E5FF]/55 text-[#E8E8ED] text-[11px] font-mono-num px-2.5 py-1 rounded-md whitespace-nowrap pointer-events-none">
                  <span className="text-[#00E5FF]">{pt.label}:</span>{' '}
                  {formatMoneyFromUsd(pt.valueUsd, currency)}
                  {pt.secondaryUsd !== undefined &&
                    ` (prev ${formatMoneyFromUsd(pt.secondaryUsd, currency)})`}
                </div>
              )}

              <div className="w-full flex items-end justify-center gap-1 h-full">
                {secPct !== null && (
                  <div
                    style={{ height: `${secPct}%` }}
                    className="w-3 sm:w-5 rounded-t bg-[#C0C0C8]/25"
                    title={`${secondaryLabel || 'Previous'}: ${formatMoneyFromUsd(pt.secondaryUsd || 0, currency)}`}
                  />
                )}
                <div
                  style={{ height: `${hPct}%` }}
                  className={`w-4 sm:w-7 rounded-t ${
                    isDrop
                      ? 'bg-red-500 group-hover:bg-red-400'
                      : 'bg-[#2E5BFF] group-hover:bg-[#00E5FF]'
                  }`}
                  title={`${primaryLabel}: ${formatMoneyFromUsd(pt.valueUsd, currency)}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 sm:gap-4">
        {points.map((pt) => (
          <div key={pt.label} className="flex-1 text-center text-[11px] font-medium text-[#94A3B8] truncate">
            {pt.label}
          </div>
        ))}
      </div>
    </div>
  );
};
