const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 });
const nairaExact = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 2 });
const num = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 });

export const fmtNaira = (n: number) => naira.format(n);
export const fmtNairaExact = (n: number) => nairaExact.format(n);
export const fmtNum = (n: number) => num.format(n);

export function fmtNairaCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `₦${(n / 1e9).toFixed(1)}bn`;
  if (abs >= 1e6) return `₦${(n / 1e6).toFixed(1)}m`;
  if (abs >= 1e3) return `₦${(n / 1e3).toFixed(0)}k`;
  return `₦${n}`;
}

export function pctChange(curr: number, prev: number): number | null {
  if (!prev) return null;
  return ((curr - prev) / prev) * 100;
}

/** Download rows as a CSV file Excel opens directly. */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob(['﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
