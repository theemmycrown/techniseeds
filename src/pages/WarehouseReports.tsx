import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import { stockLevels, useDb } from '../lib/store';
import { addDays, addMonths, currentMonth, fmtDate, fmtMonth, monthRange, today, weekStart } from '../lib/dates';
import { downloadCsv, fmtNum } from '../lib/format';
import { Button, PageHeader, Panel, Segmented, table, td, th, tr } from '../components/ui';
import { PrintHeader } from './ExpenseReport';

type Period = 'daily' | 'weekly' | 'monthly';

export default function WarehouseReports() {
  const db = useDb();
  const [period, setPeriod] = useState<Period>('daily');
  const [day, setDay] = useState(today());
  const [month, setMonth] = useState(currentMonth());

  const [from, to] = useMemo<[string, string]>(() => {
    if (period === 'daily') return [day, day];
    if (period === 'weekly') {
      const s = weekStart(day);
      return [s, addDays(s, 6)];
    }
    return monthRange(month);
  }, [period, day, month]);

  const title = period === 'daily' ? fmtDate(from) : period === 'weekly' ? `Week of ${fmtDate(from)} to ${fmtDate(to)}` : fmtMonth(month);
  const reportName = { daily: 'Daily warehouse report', weekly: 'Weekly warehouse report', monthly: 'Monthly warehouse report' }[period];
  const atEnd = period === 'monthly' ? month >= currentMonth() : (period === 'weekly' ? addDays(weekStart(day), 7) : addDays(day, 1)) > today();
  const step = (dir: 1 | -1) => (period === 'monthly' ? setMonth(addMonths(month, dir)) : setDay(addDays(day, (period === 'weekly' ? 7 : 1) * dir)));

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
  const moves = rows.reduce((s, r) => s + r.moves, 0);

  const exportCsv = () =>
    downloadCsv(`tecniseeds-warehouse-${period}-${from}${from !== to ? '-to-' + to : ''}.csv`, [
      ['Item', 'Unit', 'Opening stock', 'Received', 'Dispatched', 'Closing stock'],
      ...rows.map((r) => [r.item.name, r.item.unit, r.opening, r.received, r.dispatched, r.closing]),
    ]);

  return (
    <>
      <PageHeader
        title="Warehouse reports"
        description="Opening stock, goods in, goods out and closing stock for each item"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv}><Download />Export</Button>
            <Button variant="secondary" onClick={() => window.print()}><Printer />Print</Button>
          </>
        }
      />
      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <Segmented<Period> label="Report period" value={period} onChange={setPeriod} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} />
        <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgba(22,33,27,.05)]">
          <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink" onClick={() => step(-1)} aria-label="Previous period"><ChevronLeft className="h-4 w-4" /></button>
          <label className="relative flex h-full min-w-[12rem] items-center justify-center border-x border-line px-3 text-sm font-medium hover:bg-canvas">
            {period === 'monthly' ? fmtMonth(month) : period === 'weekly' ? `${fmtDate(from).replace(/ \d{4}$/, '')} to ${fmtDate(to)}` : fmtDate(day)}
            {period === 'monthly' ? (
              <input type="month" aria-label="Choose month" max={currentMonth()} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()} className="absolute inset-0 cursor-pointer opacity-0" />
            ) : (
              <input type="date" aria-label="Choose day" max={today()} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()} className="absolute inset-0 cursor-pointer opacity-0" />
            )}
          </label>
          <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink disabled:opacity-30" disabled={atEnd} onClick={() => step(1)} aria-label="Next period"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      <Panel className="print-flat overflow-hidden">
        <PrintHeader title={reportName} />
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line-2 px-5 py-4">
          <h2 className="text-[15px] font-semibold text-ink">{reportName}, {title}</h2>
          <p className="text-[13px] text-muted">{moves} movement{moves === 1 ? '' : 's'} recorded</p>
        </div>
        <div className="overflow-x-auto">
          <table className={`${table} min-w-[680px]`}>
            <thead>
              <tr>
                <th className={th}>Item</th>
                <th className={th}>Unit</th>
                <th className={`${th} text-right`}>Opening</th>
                <th className={`${th} text-right`}>Received</th>
                <th className={`${th} text-right`}>Dispatched</th>
                <th className={`${th} text-right`}>Closing</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.item.id} className={tr}>
                  <td className={`${td} font-medium text-ink`}>{r.item.name}</td>
                  <td className={`${td} text-muted`}>{r.item.unit}</td>
                  <td className={`${td} num text-right text-muted`}>{fmtNum(r.opening)}</td>
                  <td className={`${td} num text-right ${r.received ? 'font-medium text-brand-700' : 'text-faint'}`}>{r.received ? `+${fmtNum(r.received)}` : '—'}</td>
                  <td className={`${td} num text-right ${r.dispatched ? 'font-medium text-ink' : 'text-faint'}`}>{r.dispatched ? `−${fmtNum(r.dispatched)}` : '—'}</td>
                  <td className={`${td} num text-right font-semibold text-ink`}>{fmtNum(r.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line-2 px-5 py-3 text-xs text-muted">Quantities are in each item's own unit. Voided records are left out.</p>
      </Panel>
    </>
  );
}
