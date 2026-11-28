import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useDb } from '../lib/store';
import { useUser } from '../lib/auth';
import { addMonths, currentMonth, fmtDate, fmtMonth, monthKey, today } from '../lib/dates';
import { downloadCsv, fmtNaira, fmtNairaExact, pctChange } from '../lib/format';
import { Button, Empty, PageHeader, Panel, PanelHeader, table, td, th, tr } from '../components/ui';
import { LogoMark, Wordmark } from '../components/Logo';
import { MonthPicker } from './Dashboard';

/** Letterhead that only appears on printed reports. */
export function PrintHeader({ title }: { title: string }) {
  const user = useUser();
  return (
    <div className="hidden items-center justify-between border-b border-line px-5 py-4 print:flex">
      <div className="flex items-center gap-3">
        <LogoMark className="h-12 w-12" withWordmark={false} />
        <div>
          <Wordmark className="text-xl" />
          <p className="text-xs text-muted">{title}</p>
        </div>
      </div>
      <p className="text-right text-xs text-muted">
        Printed {fmtDate(today())}
        <br />
        by {user.name}
      </p>
    </div>
  );
}

export default function ExpenseReport() {
  const db = useDb();
  const [month, setMonth] = useState(currentMonth());
  const prevMonth = addMonths(month, -1);

  const { rows, cats, total, prevTotal } = useMemo(() => {
    const active = db.expenses.filter((e) => e.status === 'active');
    const rows = active.filter((e) => monthKey(e.date) === month).sort((a, b) => a.date.localeCompare(b.date));
    const prev = active.filter((e) => monthKey(e.date) === prevMonth);
    const sum = (xs: typeof rows) => xs.reduce((s, e) => s + e.amount, 0);
    const cats = db.categories
      .map((c) => ({ name: c, count: rows.filter((e) => e.category === c).length, total: sum(rows.filter((e) => e.category === c)), prev: sum(prev.filter((e) => e.category === c)) }))
      .filter((c) => c.total || c.prev)
      .sort((a, b) => b.total - a.total);
    return { rows, cats, total: sum(rows), prevTotal: sum(prev) };
  }, [db, month, prevMonth]);

  const exportCsv = () =>
    downloadCsv(`tecniseeds-expense-report-${month}.csv`, [
      ['Expense report', fmtMonth(month)],
      [],
      ['Category', 'Payments', `${fmtMonth(month)} (NGN)`, `${fmtMonth(prevMonth)} (NGN)`, 'Share of month'],
      ...cats.map((c) => [c.name, c.count, c.total, c.prev, total ? `${((c.total / total) * 100).toFixed(1)}%` : '']),
      ['Total', rows.length, total, prevTotal, '100%'],
      [],
      ['Date', 'Category', 'Description', 'Payee', 'Payment method', 'Reference', 'Amount (NGN)'],
      ...rows.map((e) => [e.date, e.category, e.description, e.payee, e.paymentMethod, e.reference, e.amount]),
    ]);

  const delta = (a: number, b: number) => {
    const p = pctChange(a, b);
    if (p === null) return <span className="text-faint">—</span>;
    if (Math.abs(p) < 0.05) return <span className="text-muted">No change</span>;
    const digits = Math.abs(p) < 10 ? 1 : 0;
    return <span className={p > 0 ? 'text-red-700' : 'text-brand-700'}>{p > 0 ? '+' : '−'}{Math.abs(p).toFixed(digits)}%</span>;
  };

  return (
    <>
      <PageHeader
        title="Expense report"
        description="Monthly spending by category, compared with the month before"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv}><Download />Export</Button>
            <Button variant="secondary" onClick={() => window.print()}><Printer />Print</Button>
          </>
        }
      />
      <div className="no-print mb-4">
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <Panel className="print-flat mb-6 overflow-hidden">
        <PrintHeader title={`Expense report, ${fmtMonth(month)}`} />
        <div className="grid gap-6 border-b border-line-2 px-5 py-5 sm:grid-cols-3">
          <div>
            <p className="text-[13px] text-muted">Total for {fmtMonth(month)}</p>
            <p className="num mt-1 text-[28px] font-semibold leading-8 tracking-[-0.02em]">{fmtNaira(total)}</p>
          </div>
          <div>
            <p className="text-[13px] text-muted">{fmtMonth(prevMonth)}</p>
            <p className="num mt-1 text-xl font-semibold leading-8 text-ink-2">{fmtNaira(prevTotal)}</p>
          </div>
          <div>
            <p className="text-[13px] text-muted">Change</p>
            <p className="num mt-1 text-xl font-semibold leading-8">{delta(total, prevTotal)}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className={`${table} min-w-[640px]`}>
            <thead>
              <tr>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Payments</th>
                <th className={`${th} text-right`}>{fmtMonth(month, true)}</th>
                <th className={`${th} text-right`}>{fmtMonth(prevMonth, true)}</th>
                <th className={`${th} text-right`}>Change</th>
                <th className={`${th} text-right`}>Share</th>
              </tr>
            </thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.name} className={tr}>
                  <td className={`${td} font-medium text-ink`}>{c.name}</td>
                  <td className={`${td} num text-right text-muted`}>{c.count}</td>
                  <td className={`${td} num text-right font-medium text-ink`}>{fmtNaira(c.total)}</td>
                  <td className={`${td} num text-right text-muted`}>{fmtNaira(c.prev)}</td>
                  <td className={`${td} num text-right`}>{delta(c.total, c.prev)}</td>
                  <td className={`${td} num text-right text-muted`}>{total ? `${((c.total / total) * 100).toFixed(1)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
            {cats.length > 0 && (
              <tfoot>
                <tr className="bg-canvas/70 font-semibold">
                  <td className={td}>Total</td>
                  <td className={`${td} num text-right`}>{rows.length}</td>
                  <td className={`${td} num text-right`}>{fmtNaira(total)}</td>
                  <td className={`${td} num text-right text-ink-2`}>{fmtNaira(prevTotal)}</td>
                  <td className={`${td} num text-right`}>{delta(total, prevTotal)}</td>
                  <td className={`${td} num text-right`}>100%</td>
                </tr>
              </tfoot>
            )}
          </table>
          {cats.length === 0 && <Empty title={`No spending in ${fmtMonth(month)} or the month before`} />}
        </div>
      </Panel>

      {rows.length > 0 && (
        <Panel className="print-flat overflow-hidden">
          <PanelHeader title="All payments" description={`${rows.length} in ${fmtMonth(month)}, oldest first`} />
          <div className="overflow-x-auto">
            <table className={`${table} min-w-[720px]`}>
              <thead>
                <tr>
                  <th className={`${th} w-28`}>Date</th>
                  <th className={th}>Description</th>
                  <th className={th}>Paid to</th>
                  <th className={th}>Category</th>
                  <th className={`${th} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className={tr}>
                    <td className={`${td} num whitespace-nowrap text-ink-2`}>{fmtDate(e.date)}</td>
                    <td className={`${td} text-ink`}>{e.description}</td>
                    <td className={`${td} text-ink-2`}>{e.payee}</td>
                    <td className={`${td} text-muted`}>{e.category}</td>
                    <td className={`${td} num whitespace-nowrap text-right font-medium`}>{fmtNairaExact(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
