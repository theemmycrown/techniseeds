import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, PackageX } from 'lucide-react';
import { stockLevels, useDb } from '../lib/store';
import { useUser } from '../lib/auth';
import { can } from '../lib/types';
import { addMonths, currentMonth, fmtDate, fmtMonth, monthKey } from '../lib/dates';
import { fmtNaira, fmtNairaCompact, pctChange } from '../lib/format';
import { Card, CardHeader, Empty, PageHeader, Stat, td, th } from '../components/ui';

export function MonthPicker({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  const max = currentMonth();
  return (
    <div className="inline-flex items-center rounded-lg bg-white ring-1 ring-stone-300">
      <button className="rounded-l-lg p-2 hover:bg-stone-50" onClick={() => onChange(addMonths(value, -1))} aria-label="Previous month">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <input type="month" value={value} max={max} onChange={(e) => e.target.value && onChange(e.target.value)} className="border-x border-stone-200 px-2 py-1.5 text-sm font-medium focus:outline-none" />
      <button className="rounded-r-lg p-2 hover:bg-stone-50 disabled:opacity-30" disabled={value >= max} onClick={() => onChange(addMonths(value, 1))} aria-label="Next month">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function Dashboard() {
  const db = useDb();
  const user = useUser();
  const [month, setMonth] = useState(currentMonth());

  const data = useMemo(() => {
    const active = db.expenses.filter((e) => e.status === 'active');
    const byMonth = new Map<string, number>();
    for (const e of active) byMonth.set(monthKey(e.date), (byMonth.get(monthKey(e.date)) ?? 0) + e.amount);
    const inMonth = active.filter((e) => monthKey(e.date) === month);
    const total = inMonth.reduce((s, e) => s + e.amount, 0);
    const prev = byMonth.get(addMonths(month, -1)) ?? 0;
    const group = (key: 'category' | 'payee') => {
      const m = new Map<string, { total: number; count: number }>();
      for (const e of inMonth) {
        const g = m.get(e[key]) ?? { total: 0, count: 0 };
        g.total += e.amount;
        g.count++;
        m.set(e[key], g);
      }
      return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total);
    };
    const trend = Array.from({ length: 6 }, (_, i) => {
      const m = addMonths(month, i - 5);
      return { month: m, label: fmtMonth(m, true), total: byMonth.get(m) ?? 0 };
    });
    const sixAvg = trend.slice(0, 5).reduce((s, t) => s + t.total, 0) / Math.max(1, trend.slice(0, 5).filter((t) => t.total > 0).length);
    return { inMonth, total, prev, byCategory: group('category'), byPayee: group('payee'), trend, sixAvg };
  }, [db.expenses, month]);

  const lowStock = useMemo(() => {
    const s = stockLevels(db);
    return db.items.filter((i) => i.active && s[i.id] <= i.reorderLevel).map((i) => ({ ...i, qty: s[i.id] }));
  }, [db]);

  const change = pctChange(data.total, data.prev);
  const maxCat = data.byCategory[0]?.total ?? 1;

  return (
    <>
      <PageHeader title="Financial dashboard" subtitle={`Spending for ${fmtMonth(month)}`} actions={<MonthPicker value={month} onChange={setMonth} />} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total spent" tone="green" value={fmtNaira(data.total)} sub={`${data.inMonth.length} expense${data.inMonth.length === 1 ? '' : 's'} recorded`} />
        <Stat
          label={`Compared with ${fmtMonth(addMonths(month, -1), true)}`}
          value={change === null ? '—' : <span className={`inline-flex items-center gap-1 ${change > 0 ? 'text-red-600' : 'text-brand-600'}`}>{change > 0 ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}{Math.abs(change).toFixed(1)}%</span>}
          sub={`${fmtNaira(data.prev)} last month`}
        />
        <Stat label="Largest category" tone="leaf" value={<span className="text-lg">{data.byCategory[0]?.name ?? '—'}</span>} sub={data.byCategory[0] ? `${fmtNaira(data.byCategory[0].total)} · ${((data.byCategory[0].total / (data.total || 1)) * 100).toFixed(0)}% of spend` : undefined} />
        <Stat label="Average of previous 5 months" value={fmtNaira(Math.round(data.sixAvg || 0))} sub="Months with spending only" />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-5">
        <Card className="flex flex-col xl:col-span-3">
          <CardHeader title="Monthly spend" subtitle="Last six months; select a bar to open that month" />
          <div className="h-72 flex-1 px-2 py-4 xl:min-h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trend} margin={{ left: 8, right: 16 }} onClick={(s) => { const m = data.trend[Number(s?.activeTooltipIndex)]?.month; if (m) setMonth(m); }}>
                <CartesianGrid vertical={false} stroke="#e7e5e4" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickFormatter={fmtNairaCompact} tickLine={false} axisLine={false} fontSize={12} width={60} />
                <Tooltip formatter={(v) => [fmtNaira(Number(v)), 'Spent']} cursor={{ fill: '#eef8f1' }} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={56} className="cursor-pointer">
                  {data.trend.map((t) => (
                    <Cell key={t.month} fill={t.month === month ? '#00873f' : '#c4de8e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="By category" subtitle="Select a category to see its expenses" />
          {data.byCategory.length === 0 ? (
            <Empty>No expenses recorded for {fmtMonth(month)}.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.byCategory.map((c) => (
                <li key={c.name}>
                  <Link to={`/expenses?month=${month}&category=${encodeURIComponent(c.name)}`} className="block px-5 py-2.5 hover:bg-stone-50">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-stone-700">{c.name}</span>
                      <span className="tabular-nums text-stone-900">{fmtNaira(c.total)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-stone-100">
                      <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${(c.total / maxCat) * 100}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Where the money went" subtitle="Top payees this month" />
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-stone-50">
                <tr>
                  <th className={th}>Payee</th>
                  <th className={`${th} text-right`}>Payments</th>
                  <th className={`${th} text-right`}>Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.byPayee.slice(0, 8).map((p) => (
                  <tr key={p.name}>
                    <td className={td}>{p.name}</td>
                    <td className={`${td} text-right tabular-nums text-stone-500`}>{p.count}</td>
                    <td className={`${td} text-right font-medium tabular-nums`}>{fmtNaira(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.byPayee.length === 0 && <Empty>Nothing to show.</Empty>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Latest expenses" action={<Link to={`/expenses?month=${month}`} className="text-sm font-medium text-brand-600 hover:underline">View all</Link>} />
          <ul className="divide-y divide-stone-100">
            {[...data.inMonth].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 7).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-800">{e.description}</p>
                  <p className="truncate text-xs text-stone-500">{fmtDate(e.date)} · {e.payee} · {e.category}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{fmtNaira(e.amount)}</span>
              </li>
            ))}
          </ul>
          {data.inMonth.length === 0 && <Empty>No expenses yet this month.</Empty>}
        </Card>
      </div>

      {can(user, 'warehouse.view') && lowStock.length > 0 && (
        <Card className="mt-6 border-amber-200">
          <CardHeader title={<span className="inline-flex items-center gap-2"><PackageX className="h-4 w-4 text-amber-600" />Warehouse: items at or below reorder level</span>} action={<Link to="/warehouse?tab=stock" className="text-sm font-medium text-brand-600 hover:underline">Open stock</Link>} />
          <div className="flex flex-wrap gap-2 px-5 py-4">
            {lowStock.map((i) => (
              <span key={i.id} className="rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900">
                {i.name}: <strong className="tabular-nums">{i.qty}</strong> {i.unit}
              </span>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
