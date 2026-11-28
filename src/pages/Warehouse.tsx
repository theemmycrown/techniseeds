import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Ban, ChevronLeft, ChevronRight, Download, Pencil, Plus } from 'lucide-react';
import { createMovement, saveItem, stockLevels, useDb, voidMovement, type MovementInput } from '../lib/store';
import { useUser } from '../lib/auth';
import { can, type Item, type Movement, type MovementType } from '../lib/types';
import { addDays, currentMonth, fmtDate, monthRange, parseDate, today } from '../lib/dates';
import { downloadCsv, fmtNum } from '../lib/format';
import { Badge, Button, Checkbox, Empty, ErrorText, Field, IconButton, Input, Modal, PageHeader, Panel, PanelHeader, Select, Summary, Tabs, Textarea, table, td, th, tr, useAction, useToast } from '../components/ui';

type Tab = 'daily' | 'in' | 'out' | 'stock' | 'items';

export default function WarehousePage() {
  const db = useDb();
  const user = useUser();
  const canWrite = can(user, 'warehouse.write');
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'daily';
  const [recording, setRecording] = useState<MovementType | null>(null);
  const lowCount = useMemo(() => {
    const s = stockLevels(db);
    return db.items.filter((i) => i.active && s[i.id] <= i.reorderLevel).length;
  }, [db]);

  return (
    <>
      <PageHeader
        title="Stock and movements"
        description="Goods received into and dispatched from the warehouse"
        actions={
          canWrite && (
            <>
              <Button variant="secondary" onClick={() => setRecording('out')}>
                <ArrowUpRight />
                Record dispatch
              </Button>
              <Button onClick={() => setRecording('in')}>
                <ArrowDownLeft />
                Record delivery
              </Button>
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
          { value: 'stock', label: 'Stock on hand', count: lowCount || undefined },
          { value: 'items', label: 'Items', count: db.items.length },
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

function MovementTable({ rows, showType, showDate = true, empty }: { rows: Movement[]; showType?: boolean; showDate?: boolean; empty: { title: string; body?: string } }) {
  const user = useUser();
  const names = useNames();
  const [voiding, setVoiding] = useState<Movement | null>(null);
  const canWrite = can(user, 'warehouse.write');
  if (rows.length === 0) return <Empty title={empty.title}>{empty.body}</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className={`${table} min-w-[760px]`}>
        <thead>
          <tr>
            {showDate && <th className={`${th} w-28`}>Date</th>}
            {showType && <th className={`${th} w-32`}>Movement</th>}
            <th className={th}>Item</th>
            <th className={`${th} text-right`}>Quantity</th>
            <th className={th}>{showType ? 'From or to' : rows[0]?.type === 'in' ? 'Supplier' : 'Customer or destination'}</th>
            <th className={th}>Reference</th>
            <th className={th}>Recorded by</th>
            {canWrite && <th className={`${th} w-12`}><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => {
            const it = names.items.get(m.itemId);
            const isVoid = m.status === 'void';
            return (
              <tr key={m.id} className={`${tr} group ${isVoid ? 'text-faint' : ''}`}>
                {showDate && <td className={`${td} num whitespace-nowrap text-ink-2`}>{fmtDate(m.date)}</td>}
                {showType && (
                  <td className={td}>
                    {isVoid ? <Badge tone="red">Void</Badge> : m.type === 'in' ? <Badge tone="green" dot>Received</Badge> : <Badge tone="leaf" dot>Dispatched</Badge>}
                  </td>
                )}
                <td className={td}>
                  <p className={isVoid ? 'line-through' : 'text-ink'}>{it?.name ?? 'Unknown item'}</p>
                  {(m.notes || isVoid) && <p className="mt-0.5 text-xs text-muted">{isVoid ? `Voided: ${m.voidReason}` : m.notes}</p>}
                </td>
                <td className={`${td} num whitespace-nowrap text-right ${isVoid ? 'line-through' : ''}`}>
                  <span className={`font-medium ${isVoid ? '' : m.type === 'in' ? 'text-brand-700' : 'text-ink'}`}>
                    {m.type === 'in' ? '+' : '−'}
                    {fmtNum(m.quantity)}
                  </span>
                  <span className="ml-1.5 text-xs text-muted">{it?.unit}</span>
                </td>
                <td className={`${td} text-ink-2`}>{m.party}</td>
                <td className={`${td} num text-muted`}>{m.reference || '—'}</td>
                <td className={`${td} text-muted`}>{names.users.get(m.recordedBy) ?? '—'}</td>
                {canWrite && (
                  <td className={`${td} text-right`}>
                    {!isVoid && (
                      <IconButton label="Void record" className="opacity-60 group-hover:opacity-100 hover:!bg-red-50 hover:!text-red-700" onClick={() => setVoiding(m)}>
                        <Ban />
                      </IconButton>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {voiding && <VoidMovement movement={voiding} onClose={() => setVoiding(null)} />}
    </div>
  );
}

function DayPicker({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const t = today();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgba(22,33,27,.05)]">
        <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink" onClick={() => onChange(addDays(value, -1))} aria-label="Previous day">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <label className="relative flex h-full min-w-[12.5rem] items-center justify-center border-x border-line px-3 text-sm font-medium text-ink hover:bg-canvas">
          {parseDate(value).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
          <input type="date" aria-label="Choose day" value={value} max={t} onChange={(e) => e.target.value && onChange(e.target.value)} onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        <button className="flex h-full w-9 items-center justify-center text-muted hover:bg-canvas hover:text-ink disabled:opacity-30" disabled={value >= t} onClick={() => onChange(addDays(value, 1))} aria-label="Next day">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      {value !== t && (
        <Button variant="ghost" onClick={() => onChange(t)}>
          Today
        </Button>
      )}
    </div>
  );
}

function Daily() {
  const db = useDb();
  const [date, setDate] = useState(today());
  const rows = db.movements.filter((m) => m.date === date).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = rows.filter((m) => m.status === 'active');
  const of = (t: MovementType) => active.filter((m) => m.type === t);
  const units = (t: MovementType) => of(t).reduce((s, m) => s + m.quantity, 0);
  return (
    <>
      <div className="mb-4">
        <DayPicker value={date} onChange={setDate} />
      </div>
      <Summary
        items={[
          { label: 'Deliveries received', value: of('in').length, detail: `${fmtNum(units('in'))} units in` },
          { label: 'Dispatches', value: of('out').length, detail: `${fmtNum(units('out'))} units out` },
          { label: 'Items moved', value: new Set(active.map((m) => m.itemId)).size, detail: `of ${db.items.filter((i) => i.active).length} active items` },
          { label: 'Voided entries', value: rows.length - active.length, detail: 'Excluded from stock' },
        ]}
      />
      <Panel className="overflow-hidden">
        <PanelHeader title="Movements on this day" description="Newest first" />
        <MovementTable rows={rows} showType showDate={false} empty={{ title: 'Nothing received or dispatched on this day', body: 'Deliveries and dispatches recorded for this date will appear here.' }} />
      </Panel>
    </>
  );
}

function MovementLog({ type }: { type: MovementType }) {
  const db = useDb();
  const names = useNames();
  const [range, setRange] = useState<[string, string]>(() => monthRange(currentMonth()));
  const [itemId, setItemId] = useState('');
  const [showVoid, setShowVoid] = useState(false);
  const rows = db.movements
    .filter((m) => m.type === type && m.date >= range[0] && m.date <= range[1] && (!itemId || m.itemId === itemId) && (showVoid || m.status === 'active'))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const label = type === 'in' ? 'received' : 'dispatched';
  const exportCsv = () =>
    downloadCsv(`tecniseeds-goods-${label}-${range[0]}-to-${range[1]}.csv`, [
      ['Date', 'Item', 'Quantity', 'Unit', type === 'in' ? 'Supplier' : 'Customer or destination', 'Reference', 'Notes', 'Status', 'Recorded by'],
      ...rows.map((m) => {
        const it = names.items.get(m.itemId);
        return [m.date, it?.name ?? '', m.quantity, it?.unit ?? '', m.party, m.reference, m.notes, m.status === 'void' ? `Void: ${m.voidReason}` : 'Active', names.users.get(m.recordedBy) ?? ''];
      }),
    ]);
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-end gap-3">
        <Field label="From">
          <Input type="date" className="w-auto" value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} />
        </Field>
        <Field label="To">
          <Input type="date" className="w-auto" value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} />
        </Field>
        <Field label="Item">
          <Select className="w-auto min-w-[13rem]" value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">All items</option>
            {db.items.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </Select>
        </Field>
        <div className="flex h-9 items-center">
          <Checkbox label="Include voided" checked={showVoid} onChange={(e) => setShowVoid(e.target.checked)} />
        </div>
        <Button variant="secondary" className="sm:ml-auto" onClick={exportCsv} disabled={!rows.length}>
          <Download />
          Export
        </Button>
      </div>
      <Panel className="overflow-hidden">
        <MovementTable rows={rows} empty={{ title: `No goods ${label} in this period`, body: 'Try a wider date range or another item.' }} />
      </Panel>
    </>
  );
}

function Stock() {
  const db = useDb();
  const levels = useMemo(() => stockLevels(db), [db]);
  const items = db.items.filter((i) => i.active).sort((a, b) => {
    const la = levels[a.id] <= a.reorderLevel ? 0 : 1;
    const lb = levels[b.id] <= b.reorderLevel ? 0 : 1;
    return la - lb || a.name.localeCompare(b.name);
  });
  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Stock on hand"
        description="Every delivery received minus every dispatch, as of today"
        action={
          <Button variant="secondary" size="sm" onClick={() => downloadCsv(`tecniseeds-stock-${today()}.csv`, [['Item', 'Unit', 'In stock', 'Reorder level', 'Status'], ...items.map((i) => [i.name, i.unit, levels[i.id], i.reorderLevel, levels[i.id] <= i.reorderLevel ? 'Reorder' : 'OK'])])}>
            <Download />
            Export
          </Button>
        }
      />
      <div className="overflow-x-auto">
        <table className={`${table} min-w-[640px]`}>
          <thead>
            <tr>
              <th className={th}>Item</th>
              <th className={th}>Unit</th>
              <th className={`${th} text-right`}>In stock</th>
              <th className={`${th} w-[28%]`}>Level</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => {
              const q = levels[i.id] ?? 0;
              const low = q <= i.reorderLevel;
              const pct = Math.min(100, (q / Math.max(1, i.reorderLevel * 3)) * 100);
              return (
                <tr key={i.id} className={tr}>
                  <td className={`${td} font-medium text-ink`}>{i.name}</td>
                  <td className={`${td} text-muted`}>{i.unit}</td>
                  <td className={`${td} num text-right font-semibold text-ink`}>{fmtNum(q)}</td>
                  <td className={td}>
                    <div className="relative h-1.5 rounded-full bg-line-2" title={`Reorder at ${fmtNum(i.reorderLevel)}`}>
                      <div className={`h-full rounded-full ${q === 0 ? 'bg-red-500' : low ? 'bg-amber-500' : 'bg-brand-600'}`} style={{ width: `${Math.max(q ? 2 : 0, pct)}%` }} />
                      <span className="absolute -top-1 h-3.5 w-px bg-ink/40" style={{ left: '33.3%' }} />
                    </div>
                  </td>
                  <td className={td}>{q === 0 ? <Badge tone="red" dot>Out of stock</Badge> : low ? <Badge tone="amber" dot>Reorder</Badge> : <Badge tone="green" dot>In stock</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line-2 px-5 py-3 text-xs text-muted">The tick on each bar marks the item's reorder level.</p>
    </Panel>
  );
}

function Items() {
  const db = useDb();
  const user = useUser();
  const canManage = can(user, 'items.manage');
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  return (
    <Panel className="overflow-hidden">
      <PanelHeader
        title="Items"
        description="Each item is always recorded under the same name and unit"
        action={canManage && <Button size="sm" onClick={() => setEditing('new')}><Plus />Add item</Button>}
      />
      <table className={table}>
        <thead>
          <tr>
            <th className={th}>Name</th>
            <th className={th}>Unit</th>
            <th className={`${th} text-right`}>Reorder level</th>
            <th className={th}>Status</th>
            {canManage && <th className={`${th} w-12`}><span className="sr-only">Edit</span></th>}
          </tr>
        </thead>
        <tbody>
          {db.items.map((i) => (
            <tr key={i.id} className={`${tr} group`}>
              <td className={`${td} font-medium ${i.active ? 'text-ink' : 'text-faint'}`}>{i.name}</td>
              <td className={`${td} text-muted`}>{i.unit}</td>
              <td className={`${td} num text-right text-ink-2`}>{fmtNum(i.reorderLevel)}</td>
              <td className={td}>{i.active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
              {canManage && (
                <td className={`${td} text-right`}>
                  <IconButton label={`Edit ${i.name}`} className="opacity-60 group-hover:opacity-100" onClick={() => setEditing(i)}>
                    <Pencil />
                  </IconButton>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {editing && <ItemForm item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Panel>
  );
}

function ItemForm({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const user = useUser();
  const toast = useToast();
  const [f, setF] = useState({ name: item?.name ?? '', unit: item?.unit ?? '', reorderLevel: String(item?.reorderLevel ?? 0), active: item?.active ?? true });
  const { error, run } = useAction();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => saveItem(user, { id: item?.id, name: f.name, unit: f.unit, reorderLevel: Number(f.reorderLevel), active: f.active }))) {
      toast(item ? 'Item saved' : `${f.name.trim()} added`);
      onClose();
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={item ? 'Edit item' : 'Add item'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="item-form">{item ? 'Save item' : 'Add item'}</Button>
        </>
      }
    >
      <form id="item-form" onSubmit={submit} className="space-y-5">
        <Field label="Name">
          <Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="For example, hybrid maize seed" required />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Unit">
            <Input value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="bag (25 kg)" required />
          </Field>
          <Field label="Reorder level">
            <Input type="number" min={0} className="num" value={f.reorderLevel} onChange={(e) => setF({ ...f, reorderLevel: e.target.value })} />
          </Field>
        </div>
        <Checkbox label="Active, so it can be received and dispatched" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
        <ErrorText>{error}</ErrorText>
      </form>
    </Modal>
  );
}

function MovementForm({ type, onClose }: { type: MovementType; onClose: () => void }) {
  const db = useDb();
  const user = useUser();
  const toast = useToast();
  const levels = useMemo(() => stockLevels(db), [db]);
  const [f, setF] = useState<Omit<MovementInput, 'quantity'> & { quantity: string }>({ type, date: today(), itemId: '', quantity: '', party: '', reference: '', notes: '' });
  const { error, run } = useAction();
  const parties = useMemo(() => [...new Set(db.movements.filter((m) => m.type === type).map((m) => m.party))].sort(), [db.movements, type]);
  const item = db.items.find((i) => i.id === f.itemId);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => createMovement(user, { ...f, quantity: Number(f.quantity) }))) {
      toast(type === 'in' ? 'Delivery recorded' : 'Dispatch recorded');
      onClose();
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={type === 'in' ? 'Record delivery' : 'Record dispatch'}
      description={type === 'in' ? 'Goods received into the warehouse.' : 'Goods sent out of the warehouse.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="movement-form">{type === 'in' ? 'Record delivery' : 'Record dispatch'}</Button>
        </>
      }
    >
      <form id="movement-form" onSubmit={submit} className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Item" className="sm:col-span-2">
          <Select autoFocus value={f.itemId} onChange={(e) => setF({ ...f, itemId: e.target.value })} required>
            <option value="">Choose an item</option>
            {db.items.filter((i) => i.active).map((i) => (
              <option key={i.id} value={i.id}>{i.name}, {i.unit}</option>
            ))}
          </Select>
        </Field>
        <Field label={`Quantity${item ? `, in ${item.unit}` : ''}`} hint={item ? `${fmtNum(levels[item.id] ?? 0)} in stock now` : undefined}>
          <Input type="number" min={1} step="any" className="num" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} required />
        </Field>
        <Field label="Date">
          <Input type="date" max={today()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required />
        </Field>
        <Field label={type === 'in' ? 'Supplier' : 'Customer or destination'}>
          <Input list="parties" value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} required />
          <datalist id="parties">{parties.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label={type === 'in' ? 'Goods received note or waybill' : 'Delivery note or waybill'}>
          <Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} placeholder="Optional" />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <Textarea rows={2} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Optional" />
        </Field>
        {error && <div className="sm:col-span-2"><ErrorText>{error}</ErrorText></div>}
      </form>
    </Modal>
  );
}

function VoidMovement({ movement, onClose }: { movement: Movement; onClose: () => void }) {
  const user = useUser();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const { error, run } = useAction();
  const submit = () => {
    if (run(() => voidMovement(user, movement.id, reason))) {
      toast('Record voided');
      onClose();
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Void record"
      description="The record stays visible but no longer counts towards stock or reports."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={submit}>Void record</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Reason">
          <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="For example, wrong quantity entered" />
        </Field>
        <ErrorText>{error}</ErrorText>
      </div>
    </Modal>
  );
}
