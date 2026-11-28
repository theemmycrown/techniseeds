import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, Ban, ChevronLeft, ChevronRight, Download, Pencil, Plus } from 'lucide-react';
import { createMovement, saveItem, stockLevels, useDb, voidMovement, type MovementInput } from '../lib/store';
import { useUser } from '../lib/auth';
import { can, type Item, type Movement, type MovementType } from '../lib/types';
import { addDays, currentMonth, fmtDate, monthRange, today } from '../lib/dates';
import { downloadCsv, fmtNum } from '../lib/format';
import { Badge, Button, Card, CardHeader, Empty, ErrorText, Field, Input, Modal, PageHeader, Select, Stat, Tabs, Textarea, td, th, useAction } from '../components/ui';

type Tab = 'daily' | 'in' | 'out' | 'stock' | 'items';

export default function WarehousePage() {
  const user = useUser();
  const canWrite = can(user, 'warehouse.write');
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'daily';
  const [recording, setRecording] = useState<MovementType | null>(null);

  return (
    <>
      <PageHeader
        title="Warehouse"
        subtitle="Goods received, goods dispatched and stock on hand"
        actions={
          canWrite && (
            <>
              <Button onClick={() => setRecording('in')}><ArrowDownToLine className="h-4 w-4" />Goods received</Button>
              <Button variant="secondary" onClick={() => setRecording('out')}><ArrowUpFromLine className="h-4 w-4" />Goods dispatched</Button>
            </>
          )
        }
      />
      <Tabs<Tab>
        value={tab}
        onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[
          { value: 'daily', label: 'Daily record' },
          { value: 'in', label: 'Received' },
          { value: 'out', label: 'Dispatched' },
          { value: 'stock', label: 'Stock on hand' },
          { value: 'items', label: 'Items' },
        ]}
      />
      {tab === 'daily' && <Daily />}
      {(tab === 'in' || tab === 'out') && <MovementLog type={tab} />}
      {tab === 'stock' && <Stock />}
      {tab === 'items' && <Items />}
      {recording && <MovementForm type={recording} onClose={() => setRecording(null)} />}
    </>
  );
}

function useNames() {
  const db = useDb();
  return useMemo(() => ({ items: new Map(db.items.map((i) => [i.id, i])), users: new Map(db.users.map((u) => [u.id, u.name])) }), [db.items, db.users]);
}

function MovementTable({ rows, showType, emptyText }: { rows: Movement[]; showType?: boolean; emptyText: string }) {
  const user = useUser();
  const names = useNames();
  const [voiding, setVoiding] = useState<Movement | null>(null);
  const canWrite = can(user, 'warehouse.write');
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead className="bg-stone-50">
          <tr>
            <th className={th}>Date</th>
            {showType && <th className={th}>Type</th>}
            <th className={th}>Item</th>
            <th className={`${th} text-right`}>Quantity</th>
            <th className={th}>From / to</th>
            <th className={th}>Reference</th>
            <th className={th}>Recorded by</th>
            {canWrite && <th className={th}><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {rows.map((m) => {
            const it = names.items.get(m.itemId);
            const isVoid = m.status === 'void';
            return (
              <tr key={m.id} className={isVoid ? 'bg-stone-50 text-stone-400' : ''}>
                <td className={`${td} whitespace-nowrap`}>{fmtDate(m.date)}</td>
                {showType && <td className={td}>{m.type === 'in' ? <Badge tone="green">Received</Badge> : <Badge tone="leaf">Dispatched</Badge>}</td>}
                <td className={td}>
                  <span className={`font-medium ${isVoid ? 'line-through' : 'text-stone-800'}`}>{it?.name ?? 'Unknown item'}</span>
                  {(m.notes || isVoid) && <p className="text-xs text-stone-500">{isVoid ? <><Badge tone="red">Void</Badge> {m.voidReason}</> : m.notes}</p>}
                </td>
                <td className={`${td} whitespace-nowrap text-right font-semibold tabular-nums ${isVoid ? 'line-through' : ''}`}>
                  {m.type === 'in' ? '+' : '−'}{fmtNum(m.quantity)} <span className="font-normal text-stone-500">{it?.unit}</span>
                </td>
                <td className={td}>{m.party}</td>
                <td className={`${td} text-stone-500`}>{m.reference || '—'}</td>
                <td className={`${td} text-stone-500`}>{names.users.get(m.recordedBy) ?? '—'}</td>
                {canWrite && (
                  <td className={`${td} text-right`}>
                    {!isVoid && <button className="rounded-md p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600" onClick={() => setVoiding(m)} aria-label="Void"><Ban className="h-4 w-4" /></button>}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <Empty>{emptyText}</Empty>}
      {voiding && <VoidMovement movement={voiding} onClose={() => setVoiding(null)} />}
    </div>
  );
}

function Daily() {
  const db = useDb();
  const [date, setDate] = useState(today());
  const rows = db.movements.filter((m) => m.date === date).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = rows.filter((m) => m.status === 'active');
  const units = (t: MovementType) => active.filter((m) => m.type === t).reduce((s, m) => s + m.quantity, 0);
  const count = (t: MovementType) => active.filter((m) => m.type === t).length;
  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <Button variant="secondary" className="px-2.5" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></Button>
        <input type="date" className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <Button variant="secondary" className="px-2.5" disabled={date >= today()} onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><ChevronRight className="h-4 w-4" /></Button>
        {date !== today() && <Button variant="ghost" onClick={() => setDate(today())}>Today</Button>}
      </div>
      <div className="mb-4 grid grid-cols-3 gap-2 sm:gap-4">
        <Stat label="Deliveries received" tone="green" value={count('in')} sub={`${fmtNum(units('in'))} units in`} />
        <Stat label="Dispatches" tone="leaf" value={count('out')} sub={`${fmtNum(units('out'))} units out`} />
        <Stat label="Items moved" value={new Set(active.map((m) => m.itemId)).size} sub={fmtDate(date)} />
      </div>
      <Card>
        <CardHeader title={`Daily record · ${fmtDate(date)}`} />
        <MovementTable rows={rows} showType emptyText="Nothing received or dispatched on this day." />
      </Card>
    </>
  );
}

function MovementLog({ type }: { type: MovementType }) {
  const db = useDb();
  const names = useNames();
  const [range, setRange] = useState<[string, string]>(() => monthRange(currentMonth()));
  const [itemId, setItemId] = useState('');
  const rows = db.movements
    .filter((m) => m.type === type && m.date >= range[0] && m.date <= range[1] && (!itemId || m.itemId === itemId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const label = type === 'in' ? 'received' : 'dispatched';
  const exportCsv = () =>
    downloadCsv(`tecniseeds-goods-${label}-${range[0]}-to-${range[1]}.csv`, [
      ['Date', 'Item', 'Quantity', 'Unit', type === 'in' ? 'Supplier / source' : 'Customer / destination', 'Reference', 'Notes', 'Status', 'Recorded by'],
      ...rows.map((m) => {
        const it = names.items.get(m.itemId);
        return [m.date, it?.name ?? '', m.quantity, it?.unit ?? '', m.party, m.reference, m.notes, m.status === 'void' ? `Void: ${m.voidReason}` : 'Active', names.users.get(m.recordedBy) ?? ''];
      }),
    ]);
  return (
    <Card>
      <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="From"><Input type="date" value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} /></Field>
        <Field label="To"><Input type="date" value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} /></Field>
        <Field label="Item">
          <Select value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">All items</option>
            {db.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </Select>
        </Field>
        <div className="flex items-end"><Button variant="secondary" onClick={exportCsv} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</Button></div>
      </div>
      <MovementTable rows={rows} emptyText={`No goods ${label} in this period.`} />
    </Card>
  );
}

function Stock() {
  const db = useDb();
  const levels = useMemo(() => stockLevels(db), [db]);
  const items = db.items.filter((i) => i.active).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Card>
      <CardHeader title="Stock on hand" subtitle="Calculated from every receipt minus every dispatch" action={
        <Button variant="secondary" onClick={() => downloadCsv(`tecniseeds-stock-${today()}.csv`, [['Item', 'Unit', 'In stock', 'Reorder level', 'Status'], ...items.map((i) => [i.name, i.unit, levels[i.id], i.reorderLevel, levels[i.id] <= i.reorderLevel ? 'Reorder' : 'OK'])])}>
          <Download className="h-4 w-4" />Export CSV
        </Button>
      } />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead className="bg-stone-50">
            <tr><th className={th}>Item</th><th className={`${th} text-right`}>In stock</th><th className={`${th} text-right`}>Reorder level</th><th className={th}>Status</th></tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {items.map((i) => {
              const q = levels[i.id] ?? 0;
              const low = q <= i.reorderLevel;
              return (
                <tr key={i.id}>
                  <td className={td}><span className="font-medium text-stone-800">{i.name}</span><span className="ml-2 text-xs text-stone-500">{i.unit}</span></td>
                  <td className={`${td} text-right font-semibold tabular-nums`}>{fmtNum(q)}</td>
                  <td className={`${td} text-right tabular-nums text-stone-500`}>{fmtNum(i.reorderLevel)}</td>
                  <td className={td}>{q === 0 ? <Badge tone="red">Out of stock</Badge> : low ? <Badge tone="amber">Reorder</Badge> : <Badge tone="green">OK</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Items() {
  const db = useDb();
  const user = useUser();
  const canManage = can(user, 'items.manage');
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  return (
    <Card>
      <CardHeader title="Items" subtitle="The goods the warehouse handles. Each is always recorded under the same name and unit." action={canManage && <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add item</Button>} />
      <ul className="divide-y divide-stone-100">
        {db.items.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-4 px-5 py-3">
            <div>
              <p className={`text-sm font-medium ${i.active ? 'text-stone-800' : 'text-stone-400 line-through'}`}>{i.name}</p>
              <p className="text-xs text-stone-500">{i.unit} · reorder at {fmtNum(i.reorderLevel)}{!i.active && ' · inactive'}</p>
            </div>
            {canManage && <button className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100" onClick={() => setEditing(i)} aria-label={`Edit ${i.name}`}><Pencil className="h-4 w-4" /></button>}
          </li>
        ))}
      </ul>
      {editing && <ItemForm item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Card>
  );
}

function ItemForm({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const user = useUser();
  const [f, setF] = useState({ name: item?.name ?? '', unit: item?.unit ?? '', reorderLevel: String(item?.reorderLevel ?? 0), active: item?.active ?? true });
  const { error, run } = useAction();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => saveItem(user, { id: item?.id, name: f.name, unit: f.unit, reorderLevel: Number(f.reorderLevel), active: f.active }))) onClose();
  };
  return (
    <Modal open onClose={onClose} title={item ? 'Edit item' : 'Add item'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Hybrid maize seed" required /></Field>
        <Field label="Unit"><Input value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="e.g. bag (25 kg)" required /></Field>
        <Field label="Reorder level" hint="Flag this item when stock falls to this quantity"><Input type="number" min={0} value={f.reorderLevel} onChange={(e) => setF({ ...f, reorderLevel: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Active (can be received and dispatched)</label>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></div>
      </form>
    </Modal>
  );
}

function MovementForm({ type, onClose }: { type: MovementType; onClose: () => void }) {
  const db = useDb();
  const user = useUser();
  const levels = useMemo(() => stockLevels(db), [db]);
  const [f, setF] = useState<Omit<MovementInput, 'quantity'> & { quantity: string }>({ type, date: today(), itemId: '', quantity: '', party: '', reference: '', notes: '' });
  const { error, run } = useAction();
  const parties = useMemo(() => [...new Set(db.movements.filter((m) => m.type === type).map((m) => m.party))].sort(), [db.movements, type]);
  const item = db.items.find((i) => i.id === f.itemId);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => createMovement(user, { ...f, quantity: Number(f.quantity) }))) onClose();
  };
  return (
    <Modal open onClose={onClose} title={type === 'in' ? 'Record goods received' : 'Record goods dispatched'} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Date"><Input type="date" max={today()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></Field>
        <Field label="Item">
          <Select value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })} required>
            <option value="">Choose…</option>
            {db.items.filter((i) => i.active).map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
          </Select>
        </Field>
        <Field label={`Quantity${item ? ` (${item.unit})` : ''}`} hint={item ? `${fmtNum(levels[item.id] ?? 0)} in stock now` : undefined}>
          <Input type="number" min={1} step="any" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} required />
        </Field>
        <Field label={type === 'in' ? 'Supplier / source' : 'Customer / destination'}>
          <Input list="parties" value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} required />
          <datalist id="parties">{parties.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label={type === 'in' ? 'Goods received note / waybill no.' : 'Delivery note / waybill no.'}><Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <Field label="Notes"><Textarea rows={1} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Optional" /></Field>
        <div className="space-y-3 sm:col-span-2">
          <ErrorText>{error}</ErrorText>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save record</Button></div>
        </div>
      </form>
    </Modal>
  );
}

function VoidMovement({ movement, onClose }: { movement: Movement; onClose: () => void }) {
  const user = useUser();
  const [reason, setReason] = useState('');
  const { error, run } = useAction();
  return (
    <Modal open onClose={onClose} title="Void this record?">
      <p className="mb-4 text-sm text-stone-600">The record stays visible but no longer counts towards stock or reports.</p>
      <Field label="Reason"><Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Wrong quantity entered" /></Field>
      <div className="mt-4 space-y-3">
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => run(() => voidMovement(user, movement.id, reason)) && onClose()}>Void record</Button></div>
      </div>
    </Modal>
  );
}
