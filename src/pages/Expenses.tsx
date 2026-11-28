import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Ban, Download, Pencil, Plus, Search } from 'lucide-react';
import { addCategory, createExpense, updateExpense, voidExpense, useDb, type ExpenseInput } from '../lib/store';
import { useUser } from '../lib/auth';
import { can, PAYMENT_METHODS, type Expense, type PaymentMethod } from '../lib/types';
import { currentMonth, fmtDate, fmtMonth, monthRange, today } from '../lib/dates';
import { downloadCsv, fmtNaira, fmtNairaExact } from '../lib/format';
import { Badge, Button, Card, Empty, ErrorText, Field, Input, Modal, PageHeader, Select, Textarea, td, th, useAction } from '../components/ui';

const blank = (): ExpenseInput => ({ date: today(), amount: 0, category: '', description: '', payee: '', paymentMethod: 'Bank transfer', reference: '' });

export default function Expenses() {
  const db = useDb();
  const user = useUser();
  const canWrite = can(user, 'expenses.write');
  const [params, setParams] = useSearchParams();
  const month = params.get('month') ?? currentMonth();
  const category = params.get('category') ?? '';
  const [q, setQ] = useState('');
  const [showVoid, setShowVoid] = useState(false);
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const [voiding, setVoiding] = useState<Expense | null>(null);

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const names = useMemo(() => new Map(db.users.map((u) => [u.id, u.name])), [db.users]);
  const rows = useMemo(() => {
    const [from, to] = month === 'all' ? ['0000', '9999'] : monthRange(month);
    const needle = q.trim().toLowerCase();
    return db.expenses
      .filter((e) => e.date >= from && e.date <= to)
      .filter((e) => !category || e.category === category)
      .filter((e) => showVoid || e.status === 'active')
      .filter((e) => !needle || `${e.description} ${e.payee} ${e.reference}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [db.expenses, month, category, q, showVoid]);
  const total = rows.filter((e) => e.status === 'active').reduce((s, e) => s + e.amount, 0);

  const exportCsv = () =>
    downloadCsv(`tecniseeds-expenses-${month}${category ? '-' + category.replace(/\W+/g, '-').toLowerCase() : ''}.csv`, [
      ['Date', 'Category', 'Description', 'Payee', 'Payment method', 'Reference', 'Amount (NGN)', 'Status', 'Recorded by'],
      ...rows.map((e) => [e.date, e.category, e.description, e.payee, e.paymentMethod, e.reference, e.amount, e.status === 'void' ? `Void: ${e.voidReason}` : 'Active', names.get(e.createdBy) ?? '']),
    ]);

  return (
    <>
      <PageHeader
        title="Expenses"
        subtitle={`${month === 'all' ? 'All time' : fmtMonth(month)}${category ? ` · ${category}` : ''}`}
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</Button>
            {canWrite && <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Record expense</Button>}
          </>
        }
      />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Month">
            <div className="flex gap-2">
              <Input type="month" value={month === 'all' ? '' : month} onChange={(e) => setParam('month', e.target.value || 'all')} />
              <Button variant={month === 'all' ? 'primary' : 'secondary'} onClick={() => setParam('month', month === 'all' ? currentMonth() : 'all')}>All</Button>
            </div>
          </Field>
          <Field label="Category">
            <Select value={category} onChange={(e) => setParam('category', e.target.value)}>
              <option value="">All categories</option>
              {db.categories.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <Input className="pl-9" placeholder="Description, payee, reference" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </Field>
          <div className="flex items-end">
            <label className="flex items-center gap-2 pb-2 text-sm text-stone-600">
              <input type="checkbox" checked={showVoid} onChange={(e) => setShowVoid(e.target.checked)} className="h-4 w-4 accent-brand-600" />
              Show voided expenses
            </label>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3 text-sm">
          <span className="text-stone-500">{rows.length} record{rows.length === 1 ? '' : 's'}</span>
          <span>Total <strong className="ml-1 tabular-nums text-stone-900">{fmtNaira(total)}</strong></span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-stone-50">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Description</th>
                <th className={th}>Paid to</th>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Amount</th>
                {canWrite && <th className={`${th} w-24`}><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((e) => (
                <tr key={e.id} className={e.status === 'void' ? 'bg-stone-50 text-stone-400' : 'hover:bg-stone-50/60'}>
                  <td className={`${td} whitespace-nowrap`}>{fmtDate(e.date)}</td>
                  <td className={td}>
                    <p className={`font-medium ${e.status === 'void' ? 'line-through' : 'text-stone-800'}`}>{e.description}</p>
                    <p className="text-xs text-stone-500">
                      {e.paymentMethod}{e.reference && ` · ${e.reference}`} · by {names.get(e.createdBy) ?? 'unknown'}
                      {e.status === 'void' && <> · <Badge tone="red">Void</Badge> {e.voidReason}</>}
                    </p>
                  </td>
                  <td className={td}>{e.payee}</td>
                  <td className={td}><Badge tone="green">{e.category}</Badge></td>
                  <td className={`${td} text-right font-semibold tabular-nums ${e.status === 'void' ? 'line-through' : ''}`}>{fmtNairaExact(e.amount)}</td>
                  {canWrite && (
                    <td className={`${td} text-right`}>
                      {e.status === 'active' && (
                        <div className="flex justify-end gap-1">
                          <button className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 hover:text-brand-700" onClick={() => setEditing(e)} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                          <button className="rounded-md p-1.5 text-stone-500 hover:bg-red-50 hover:text-red-600" onClick={() => setVoiding(e)} aria-label="Void"><Ban className="h-4 w-4" /></button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>No expenses match these filters.</Empty>}
        </div>
      </Card>

      {editing && <ExpenseForm expense={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {voiding && <VoidDialog expense={voiding} onClose={() => setVoiding(null)} />}
    </>
  );
}

function ExpenseForm({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const db = useDb();
  const user = useUser();
  const [f, setF] = useState<ExpenseInput>(expense ? { ...expense } : blank());
  const [amountText, setAmountText] = useState(expense ? String(expense.amount) : '');
  const [newCat, setNewCat] = useState<string | null>(null);
  const { error, run } = useAction();
  const set = <K extends keyof ExpenseInput>(k: K, v: ExpenseInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const payees = useMemo(() => [...new Set(db.expenses.map((e) => e.payee))].sort(), [db.expenses]);

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const amount = Number(amountText.replace(/[,₦\s]/g, ''));
    const ok = run(() => (expense ? updateExpense(user, expense.id, { ...f, amount }) : createExpense(user, { ...f, amount })));
    if (ok) onClose();
  };

  return (
    <Modal open onClose={onClose} title={expense ? 'Edit expense' : 'Record an expense'} wide>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Date"><Input type="date" value={f.date} max={today()} onChange={(e) => set('date', e.target.value)} required /></Field>
        <Field label="Amount (₦)">
          <Input inputMode="decimal" placeholder="0.00" value={amountText} onChange={(e) => setAmountText(e.target.value)} required />
        </Field>
        <div className="sm:col-span-2">
          <Field label="What was it for?"><Textarea rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="e.g. Diesel for warehouse generator" required /></Field>
        </div>
        <Field label="Category">
          {newCat === null ? (
            <Select value={f.category} onChange={(e) => (e.target.value === '__new' ? setNewCat('') : set('category', e.target.value))} required>
              <option value="">Choose…</option>
              {db.categories.map((c) => <option key={c}>{c}</option>)}
              <option value="__new">+ Add a new category</option>
            </Select>
          ) : (
            <div className="flex gap-2">
              <Input autoFocus placeholder="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
              <Button type="button" onClick={() => run(() => { addCategory(user, newCat); set('category', newCat.trim()); setNewCat(null); })}>Add</Button>
            </div>
          )}
        </Field>
        <Field label="Paid to (payee)">
          <Input list="payees" value={f.payee} onChange={(e) => set('payee', e.target.value)} placeholder="Person or company" required />
          <datalist id="payees">{payees.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label="Payment method">
          <Select value={f.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </Field>
        <Field label="Reference" hint="Voucher, receipt or transfer number (optional)"><Input value={f.reference} onChange={(e) => set('reference', e.target.value)} /></Field>
        <div className="sm:col-span-2 space-y-3">
          <ErrorText>{error}</ErrorText>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit">{expense ? 'Save changes' : 'Record expense'}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function VoidDialog({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const user = useUser();
  const [reason, setReason] = useState('');
  const { error, run } = useAction();
  return (
    <Modal open onClose={onClose} title="Void this expense?">
      <p className="mb-4 text-sm text-stone-600">
        {fmtNaira(expense.amount)} to {expense.payee} on {fmtDate(expense.date)}. Voided expenses stay on record but no longer count in totals.
      </p>
      <Field label="Reason"><Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Entered twice" /></Field>
      <div className="mt-4 space-y-3">
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={() => run(() => voidExpense(user, expense.id, reason)) && onClose()}>Void expense</Button>
        </div>
      </div>
    </Modal>
  );
}
