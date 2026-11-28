import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useDb } from '../lib/store';
import { addMonths, currentMonth, fmtDate, fmtMonth, monthKey, today } from '../lib/dates';
import { downloadCsv, fmtNaira, fmtNairaExact } from '../lib/format';
import { Button, Card, CardHeader, Empty, PageHeader, td, th } from '../components/ui';
import { LogoMark } from '../components/Logo';
import { MonthPicker } from './Dashboard';

export default function ExpenseReport() {
  const db = useDb();
  const [month, setMonth] = useState(currentMonth());
  const prevMonth = addMonths(month, -1);

  const { rows, cats, total, prevTotal } = useMemo(() => {
    const active = db.expenses.filter((e) => e.status === 'active');
    const rows = active.filter((e) => monthKey(e.date) === month).sort((a, b) => a.date.localeCompare(b.date));
    const prev = active.filter((e) => monthKey(e.date) === prevMonth);
    const total = rows.reduce((s, e) => s + e.amount, 0);
    const prevTotal = prev.reduce((s, e) => s + e.amount, 0);
    const cats = db.categories
      .map((c) => ({ name: c, count: rows.filter((e) => e.category === c).length, total: rows.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0), prev: prev.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0) }))
      .filter((c) => c.total || c.prev)
      .sort((a, b) => b.total - a.total);
    return { rows, cats, total, prevTotal };
  }, [db, month, prevMonth]);

  const exportCsv = () =>
    downloadCsv(`tecniseeds-expense-report-${month}.csv`, [
      ['Expense report', fmtMonth(month)],
      [],
      ['Category', 'Payments', `Total ${fmtMonth(month, true)} (NGN)`, `Total ${fmtMonth(prevMonth, true)} (NGN)`, 'Share of month'],
      ...cats.map((c) => [c.name, c.count, c.total, c.prev, total ? `${((c.total / total) * 100).toFixed(1)}%` : '']),
      ['Total', rows.length, total, prevTotal, '100%'],
      [],
      ['Date', 'Category', 'Description', 'Payee', 'Payment method', 'Reference', 'Amount (NGN)'],
      ...rows.map((e) => [e.date, e.category, e.description, e.payee, e.paymentMethod, e.reference, e.amount]),
    ]);

  return (
    <>
      <PageHeader title="Expense report" subtitle="Monthly summary for management" actions={
        <>
          <MonthPicker value={month} onChange={setMonth} />
          <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>
          <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button>
        </>
      } />

      <Card className="mb-6">
        <div className="hidden items-center gap-3 border-b border-stone-200 px-5 py-4 print:flex">
          <LogoMark className="h-14 w-14" withWordmark={false} />
          <div><p className="font-serif text-xl font-bold text-brand-700">Tecniseeds · Expense report</p><p className="text-xs text-stone-500">Printed {fmtDate(today())}</p></div>
        </div>
        <CardHeader title={`Summary · ${fmtMonth(month)}`} subtitle={`${fmtNaira(total)} across ${rows.length} payments; ${fmtMonth(prevMonth)} was ${fmtNaira(prevTotal)}`} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead className="bg-stone-50">
              <tr>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Payments</th>
                <th className={`${th} text-right`}>{fmtMonth(month, true)}</th>
                <th className={`${th} text-right`}>{fmtMonth(prevMonth, true)}</th>
                <th className={`${th} text-right`}>Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {cats.map((c) => (
                <tr key={c.name}>
                  <td className={`${td} font-medium text-stone-800`}>{c.name}</td>
                  <td className={`${td} text-right tabular-nums text-stone-500`}>{c.count}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{fmtNaira(c.total)}</td>
                  <td className={`${td} text-right tabular-nums text-stone-500`}>{fmtNaira(c.prev)}</td>
                  <td className={`${td} text-right tabular-nums text-stone-500`}>{total ? `${((c.total / total) * 100).toFixed(1)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-stone-200 bg-stone-50 text-sm font-semibold">
              <tr>
                <td className={td}>Total</td>
                <td className={`${td} text-right tabular-nums`}>{rows.length}</td>
                <td className={`${td} text-right tabular-nums text-brand-700`}>{fmtNaira(total)}</td>
                <td className={`${td} text-right tabular-nums`}>{fmtNaira(prevTotal)}</td>
                <td className={`${td} text-right`}>100%</td>
              </tr>
            </tfoot>
          </table>
          {cats.length === 0 && <Empty>No expenses in {fmtMonth(month)} or the month before.</Empty>}
        </div>
      </Card>

      <Card>
        <CardHeader title="All payments" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-stone-50"><tr><th className={th}>Date</th><th className={th}>Description</th><th className={th}>Payee</th><th className={th}>Category</th><th className={`${th} text-right`}>Amount</th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className={`${td} whitespace-nowrap`}>{fmtDate(e.date)}</td>
                  <td className={td}>{e.description}</td>
                  <td className={td}>{e.payee}</td>
                  <td className={`${td} text-stone-500`}>{e.category}</td>
                  <td className={`${td} text-right tabular-nums`}>{fmtNairaExact(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
