import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { stockLevels, useDb } from '../lib/store';
import { addDays, addMonths, currentMonth, fmtDate, fmtMonth, monthRange, today, weekStart } from '../lib/dates';
import { downloadCsv, fmtNum } from '../lib/format';
import { Button, Card, CardHeader, Field, Input, PageHeader, Tabs, td, th } from '../components/ui';
import { LogoMark } from '../components/Logo';

type Period = 'daily' | 'weekly' | 'monthly';

export default function WarehouseReports() {
  const db = useDb();
  const [period, setPeriod] = useState<Period>('daily');
  const [day, setDay] = useState(today());
  const [month, setMonth] = useState(currentMonth());

  const [from, to] = useMemo<[string, string]>(() => {
    if (period === 'daily') return [day, day];
    if (period === 'weekly') { const s = weekStart(day); return [s, addDays(s, 6)]; }
    return monthRange(month);
  }, [period, day, month]);

  const title = period === 'daily' ? `Daily report · ${fmtDate(from)}` : period === 'weekly' ? `Weekly report · ${fmtDate(from)} – ${fmtDate(to)}` : `Monthly report · ${fmtMonth(month)}`;

  const rows = useMemo(() => {
    const opening = stockLevels(db, addDays(from, -1));
    const closing = stockLevels(db, to);
    return db.items
      .map((i) => {
        const mv = db.movements.filter((m) => m.itemId === i.id && m.status === 'active' && m.date >= from && m.date <= to);
        const sum = (t: 'in' | 'out') => mv.filter((m) => m.type === t).reduce((s, m) => s + m.quantity, 0);
        return { item: i, opening: opening[i.id] ?? 0, received: sum('in'), dispatched: sum('out'), closing: closing[i.id] ?? 0, moves: mv.length };
      })
      .filter((r) => r.item.active || r.moves > 0);
  }, [db, from, to]);

  const totals = rows.reduce((t, r) => ({ received: t.received + r.received, dispatched: t.dispatched + r.dispatched, moves: t.moves + r.moves }), { received: 0, dispatched: 0, moves: 0 });

  const exportCsv = () =>
    downloadCsv(`tecniseeds-warehouse-${period}-${from}${from !== to ? '-to-' + to : ''}.csv`, [
      ['Item', 'Unit', 'Opening stock', 'Received', 'Dispatched', 'Closing stock'],
      ...rows.map((r) => [r.item.name, r.item.unit, r.opening, r.received, r.dispatched, r.closing]),
    ]);

  return (
    <>
      <PageHeader title="Warehouse reports" subtitle="Opening stock, goods in, goods out and closing stock per item" actions={
        <>
          <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button>
          <Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button>
        </>
      } />
      <div className="no-print flex flex-wrap items-end gap-4">
        <Tabs<Period> value={period} onChange={setPeriod} tabs={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
        <div className="mb-5 flex items-end gap-2">
          {period === 'monthly' ? (
            <Field label="Month"><Input type="month" max={currentMonth()} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field>
          ) : (
            <Field label={period === 'weekly' ? 'Any day in the week' : 'Day'}><Input type="date" max={today()} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>
          )}
          <Button variant="ghost" onClick={() => (period === 'monthly' ? setMonth(addMonths(month, -1)) : setDay(addDays(day, period === 'weekly' ? -7 : -1)))}>Previous</Button>
        </div>
      </div>

      <Card>
        <div className="hidden items-center gap-3 border-b border-stone-200 px-5 py-4 print:flex">
          <LogoMark className="h-14 w-14" withWordmark={false} />
          <div><p className="font-serif text-xl font-bold text-brand-700">Tecniseeds</p><p className="text-xs text-stone-500">Printed {fmtDate(today())}</p></div>
        </div>
        <CardHeader title={title} subtitle={`${totals.moves} movement${totals.moves === 1 ? '' : 's'} recorded`} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-stone-50">
              <tr>
                <th className={th}>Item</th>
                <th className={`${th} text-right`}>Opening</th>
                <th className={`${th} text-right`}>Received</th>
                <th className={`${th} text-right`}>Dispatched</th>
                <th className={`${th} text-right`}>Closing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => (
                <tr key={r.item.id}>
                  <td className={td}><span className="font-medium text-stone-800">{r.item.name}</span><span className="ml-2 text-xs text-stone-500">{r.item.unit}</span></td>
                  <td className={`${td} text-right tabular-nums text-stone-500`}>{fmtNum(r.opening)}</td>
                  <td className={`${td} text-right tabular-nums ${r.received ? 'font-medium text-brand-700' : 'text-stone-300'}`}>{r.received ? `+${fmtNum(r.received)}` : '0'}</td>
                  <td className={`${td} text-right tabular-nums ${r.dispatched ? 'font-medium text-leaf-600' : 'text-stone-300'}`}>{r.dispatched ? `−${fmtNum(r.dispatched)}` : '0'}</td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{fmtNum(r.closing)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-stone-200 bg-stone-50 text-sm font-semibold">
              <tr>
                <td className={td}>Total units</td>
                <td className={td} />
                <td className={`${td} text-right tabular-nums text-brand-700`}>+{fmtNum(totals.received)}</td>
                <td className={`${td} text-right tabular-nums text-leaf-600`}>−{fmtNum(totals.dispatched)}</td>
                <td className={td} />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
      <p className="mt-3 text-xs text-stone-500">Units differ by item, so totals are a count of units moved, not a weight. Voided records are excluded.</p>
    </>
  );
}
