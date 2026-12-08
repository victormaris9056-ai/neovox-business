import type { CurrencyCode } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  flag: string;
  name: string;
  rateFromUsd: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'USD', symbol: '$', flag: '🇺🇸', name: 'USD', rateFromUsd: 1 },
  { code: 'GBP', symbol: '£', flag: '🇬🇧', name: 'GBP', rateFromUsd: 0.79 },
  { code: 'EUR', symbol: '€', flag: '🇪🇺', name: 'EUR', rateFromUsd: 0.92 },
  { code: 'NGN', symbol: '₦', flag: '🇳🇬', name: 'NGN', rateFromUsd: 1550 },
  { code: 'KES', symbol: 'KES ', flag: '🇰🇪', name: 'KES', rateFromUsd: 129 },
  { code: 'GHS', symbol: 'GHS ', flag: '🇬🇭', name: 'GHS', rateFromUsd: 15.2 },
  { code: 'ZAR', symbol: 'ZAR ', flag: '🇿🇦', name: 'ZAR', rateFromUsd: 18.1 },
  { code: 'AED', symbol: 'AED ', flag: '🇦🇪', name: 'AED', rateFromUsd: 3.67 },
];

export function getCurrencyConfig(code: CurrencyCode): CurrencyConfig {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function formatMoneyFromUsd(amountUsd: number, currencyCode: CurrencyCode, decimals = 0): string {
  const cfg = getCurrencyConfig(currencyCode);
  const converted = amountUsd * cfg.rateFromUsd;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.round(converted * Math.pow(10, decimals)) / Math.pow(10, decimals));
  return `${cfg.symbol}${formatted}`;
}

export function toUsdFromCurrency(localAmount: number, currencyCode: CurrencyCode): number {
  const cfg = getCurrencyConfig(currencyCode);
  return localAmount / cfg.rateFromUsd;
}

export const WORLDWIDE_TIMEZONES = [
  { label: 'Worldwide (UTC)', location: 'Worldwide', timezone: 'UTC' },
  { label: 'Worldwide (UTC+1)', location: 'Worldwide', timezone: 'Etc/GMT-1' },
  { label: 'Worldwide (UTC+3)', location: 'Worldwide', timezone: 'Etc/GMT-3' },
  { label: 'Worldwide (UTC+4)', location: 'Worldwide', timezone: 'Etc/GMT-4' },
  { label: 'Worldwide (UTC+8)', location: 'Worldwide', timezone: 'Etc/GMT-8' },
  { label: 'Worldwide (UTC-5)', location: 'Worldwide', timezone: 'Etc/GMT+5' },
];
