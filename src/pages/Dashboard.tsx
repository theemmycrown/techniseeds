import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { stockLevels, useDb } from '../lib/store';
import { useUser } from '../lib/auth';
import { can } from '../lib/types';
import { addMonths, currentMonth, fmtDate, fmtMonth, monthKey } from '../lib/dates';
import { fmtNaira, fmtNairaCompact, fmtNum, pctChange } from '../lib/format';
import { Empty, PageHeader, Panel, PanelHeader, table, td, th, tr } from '../components/ui';

export function MonthPicker({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  const max = currentMonth();
  return (
    <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgba(22,33,27,.05)]">
      <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink" onClick={() => onChange(addMonths(value, -1))} aria-label="Previous month">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <label className="relative flex h-full min-w-[9.5rem] items-center justify-center border-x border-line px-3 text-sm font-medium text-ink hover:bg-canvas">
        {fmtMonth(value)}
        <input type="month" aria-label="Choose month" value={value} max={max} onChange={(e) => e.target.value && onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()} />
      </label>
      <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink disabled:opacity-30" disabled={value >= max} onClick={() => onChange(addMonths(value, 1))} aria-label="Next month">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function Sparkline({ values, labels }: { values: number[]; labels: string[] }) {
  if (values.length < 2) return null;
  const w = 600, h = 70, max = Math.max(...values) * 1.05, min = Math.min(...values) * 0.9;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - ((v - min) / (max - min || 1)) * h] as const);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <>
    <svg viewBox={`-6 -8 ${w + 12} ${h + 14}`} preserveAspectRatio="none" className="h-20 w-full" aria-hidden>
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#95c23d" stopOpacity=".35" />
          <stop offset="1" stopColor="#95c23d" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="url(#spark)" />
      <path d={d} fill="none" stroke="#95c23d" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r="5" fill="#fff" stroke="#95c23d" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
    <div className="mt-2 flex justify-between text-[9.5px] font-bold tracking-[0.14em] text-white/45">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
    </>
  );
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: { month: string; total: number } }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-white shadow-lg">
      <p className="text-xs text-white/65">{fmtMonth(p.month)}</p>
      <p className="num text-sm font-semibold">{fmtNaira(p.total)}</p>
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
    const trend = Array.from({ length: 12 }, (_, i) => {
      const m = addMonths(month, i - 11);
      return { month: m, label: fmtMonth(m, true).split(' ')[0], total: byMonth.get(m) ?? 0 };
    }).filter((t, i, a) => t.total > 0 || a.slice(0, i).some((x) => x.total > 0));
    const earlier = trend.slice(0, -1).filter((t) => t.total > 0);
    const avg = earlier.length ? earlier.reduce((s, t) => s + t.total, 0) / earlier.length : 0;
    return { inMonth, total, prev, byCategory: group('category'), byPayee: group('payee'), trend, avg };
  }, [db.expenses, month]);

  const lowStock = useMemo(() => {
    const s = stockLevels(db);
    return db.items.filter((i) => i.active && s[i.id] <= i.reorderLevel).map((i) => ({ ...i, qty: s[i.id] }));
  }, [db]);

  const change = pctChange(data.total, data.prev);
  const top = data.byCategory[0];
  const maxCat = top?.total ?? 1;

  return (
    <>
      <PageHeader title="Dashboard" description="Company spending, by month" actions={<MonthPicker value={month} onChange={setMonth} />} />

      <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="sidebar relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl p-5 sm:p-7 text-white shadow-[0_20px_44px_-20px_rgba(4,48,26,.6)]">
          <svg className="pointer-events-none absolute -right-10 -top-12 h-64 w-64 opacity-[0.08]" viewBox="0 0 100 100" aria-hidden>
            <g strokeLinecap="round" strokeWidth="8" fill="none" stroke="#fff">
              <path d="M8 52 L50 28" /><path d="M56 44 L82 29" /><path d="M36 58 L44 53.5" /><path d="M64 57 L71 53" /><path d="M46 70 L54 65.5" /><path d="M54 84 L82 68" />
            </g>
          </svg>
          <div className="relative">
            <div>
              <p className="text-[10.5px] font-bold tracking-[0.18em] text-leaf-300">Total spent, {fmtMonth(month)}</p>
              <p className="num mt-3 text-[34px] font-extrabold sm:text-[44px] leading-none tracking-[0.01em]">{fmtNaira(data.total)}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.08em]">
                {change === null ? (
                  <span className="text-white/60">No data for last month</span>
                ) : (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${change > 0 ? 'bg-[#ff6b5a]/20 text-[#ffb4a9]' : 'bg-leaf-500/20 text-leaf-300'}`}>
                    {change > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                    {change > 0 ? '+' : '−'}
                    {Math.abs(change).toFixed(1)}%
                  </span>
                )}
                <span className="text-white/60">vs {fmtNaira(data.prev)} in {fmtMonth(addMonths(month, -1), true)}</span>
              </div>
            </div>
          </div>
          <div className="relative">
            <Sparkline values={data.trend.map((t) => t.total)} labels={data.trend.map((t) => t.label)} />
          </div>
        </section>
        <Panel className="grid grid-cols-2">
          {[
            { label: 'Payments made', value: String(data.inMonth.length), detail: `${new Set(data.inMonth.map((e) => e.payee)).size} different payees` },
            { label: 'Monthly average', value: fmtNairaCompact(Math.round(data.avg)), detail: 'Earlier months' },
            { label: 'Largest category', value: top?.name ?? '—', detail: top ? `${((top.total / (data.total || 1)) * 100).toFixed(0)}% of the month` : 'No spending yet', wide: true },
          ].map((it, i) => (
            <div key={it.label} className={`min-w-0 px-6 py-5 ${it.wide ? 'col-span-2 border-t border-line-2' : i === 1 ? 'border-l border-line-2' : ''}`}>
              <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted">{it.label}</p>
              <p className="num mt-2 truncate text-[22px] font-extrabold leading-8 text-brand-900">{it.value}</p>
              <p className="mt-1 truncate text-[11px] font-medium tracking-[0.05em] text-muted">{it.detail}</p>
            </div>
          ))}
        </Panel>
      </div>

      <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel className="flex flex-col">
          <PanelHeader title="Spending by month" description="Select a month to update the dashboard" />
          <div className="h-[300px] min-h-[300px] flex-1 basis-auto px-3 pb-3 pt-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.trend}
                margin={{ left: 4, right: 12, top: 4 }}
                onClick={(s) => {
                  const m = data.trend[Number(s?.activeTooltipIndex)]?.month;
                  if (m) setMonth(m);
                }}
              >
                <CartesianGrid vertical={false} stroke="#eef1ed" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#e2e7e2' }} tick={{ fill: '#66736b', fontSize: 12 }} dy={4} />
                <YAxis tickFormatter={fmtNairaCompact} tickLine={false} axisLine={false} tick={{ fill: '#98a39c', fontSize: 12 }} width={56} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f5f7f4' }} />
                <Bar dataKey="total" radius={[5, 5, 0, 0]} maxBarSize={44} className="cursor-pointer">
                  {data.trend.map((t) => (
                    <Cell key={t.month} fill={t.month === month ? '#00873f' : '#cfe3bf'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Where it went" description="By category. Select one to see its payments." />
          {data.byCategory.length === 0 ? (
            <Empty title="No spending this month">Expenses recorded for {fmtMonth(month)} will appear here.</Empty>
          ) : (
            <ul className="py-2">
              {data.byCategory.map((c) => (
                <li key={c.name}>
                  <Link to={`/expenses?month=${month}&category=${encodeURIComponent(c.name)}`} className="group block px-5 py-2 transition-colors hover:bg-canvas">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-ink-2 group-hover:text-ink">{c.name}</span>
                      <span className="num shrink-0 font-medium text-ink">{fmtNaira(c.total)}</span>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line-2">
                      <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(1.5, (c.total / maxCat) * 100)}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Top payees" description={fmtMonth(month)} />
          {data.byPayee.length === 0 ? (
            <Empty title="No payees this month" />
          ) : (
            <div className="overflow-x-auto">
              <table className={table}>
                <thead>
                  <tr>
                    <th className={th}>Payee</th>
                    <th className={`${th} text-right`}>Payments</th>
                    <th className={`${th} text-right`}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byPayee.slice(0, 7).map((p) => (
                    <tr key={p.name} className={tr}>
                      <td className={`${td} text-ink`}>{p.name}</td>
                      <td className={`${td} num text-right text-muted`}>{p.count}</td>
                      <td className={`${td} num text-right font-medium`}>{fmtNaira(p.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Recent payments" action={<Link to={`/expenses?month=${month}`} className="text-[13px] font-medium text-brand-700 hover:text-brand-800">View all</Link>} />
          {data.inMonth.length === 0 ? (
            <Empty title="No payments this month" />
          ) : (
            <ul>
              {[...data.inMonth]
                .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
                .slice(0, 7)
                .map((e) => (
                  <li key={e.id} className="flex h-[49px] items-center gap-4 border-b border-line-2 px-5 last:border-0">
                    <div className="w-14 shrink-0 text-xs text-muted">{fmtDate(e.date).replace(/ \d{4}$/, '')}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{e.description}</p>
                      <p className="truncate text-xs text-muted">{e.payee}</p>
                    </div>
                    <span className="num shrink-0 text-sm font-medium">{fmtNaira(e.amount)}</span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      </div>

      {can(user, 'warehouse.view') && lowStock.length > 0 && (
        <Panel className="mt-6">
          <PanelHeader
            title={
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                {lowStock.length} item{lowStock.length === 1 ? '' : 's'} at or below reorder level
              </span>
            }
            action={<Link to="/warehouse?tab=stock" className="text-[13px] font-medium text-brand-700 hover:text-brand-800">Open stock</Link>}
          />
          <ul className="grid sm:grid-cols-2 xl:grid-cols-3">
            {lowStock.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 border-b border-line-2 px-5 py-3 text-sm">
                <span className="truncate text-ink-2">{i.name}</span>
                <span className="num shrink-0 text-muted">
                  <span className="font-medium text-amber-800">{fmtNum(i.qty)}</span> of {fmtNum(i.reorderLevel)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
