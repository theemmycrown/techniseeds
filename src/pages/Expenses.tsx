import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Ban, Download, Pencil, Plus, Search, X } from 'lucide-react';
import { addCategory, createExpense, updateExpense, voidExpense, useDb, type ExpenseInput } from '../lib/store';
import { useUser } from '../lib/auth';
import { can, PAYMENT_METHODS, type Expense, type PaymentMethod } from '../lib/types';
import { currentMonth, fmtDate, fmtMonth, monthRange, today } from '../lib/dates';
import { downloadCsv, fmtNaira, fmtNairaExact } from '../lib/format';
import { Badge, Button, Checkbox, Empty, ErrorText, Field, IconButton, Input, Modal, PageHeader, Panel, Select, Textarea, table, td, th, tr, useAction, useToast } from '../components/ui';
import { MonthPicker } from './Dashboard';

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
  const active = rows.filter((e) => e.status === 'active');
  const total = active.reduce((s, e) => s + e.amount, 0);

  const exportCsv = () =>
    downloadCsv(`tecniseeds-expenses-${month}${category ? '-' + category.replace(/\W+/g, '-').toLowerCase() : ''}.csv`, [
      ['Date', 'Category', 'Description', 'Payee', 'Payment method', 'Reference', 'Amount (NGN)', 'Status', 'Recorded by'],
      ...rows.map((e) => [e.date, e.category, e.description, e.payee, e.paymentMethod, e.reference, e.amount, e.status === 'void' ? `Void: ${e.voidReason}` : 'Active', names.get(e.createdBy) ?? '']),
    ]);

  const filtered = !!(category || q || month === 'all');

  return (
    <>
      <PageHeader
        title="Expenses"
        description="Every payment the company makes, with what it was for and who was paid"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={!rows.length}>
              <Download />
              Export
            </Button>
            {canWrite && (
              <Button onClick={() => setEditing('new')}>
                <Plus />
                Record expense
              </Button>
            )}
          </>
        }
      />

      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        {month === 'all' ? (
          <Button variant="secondary" onClick={() => setParam('month', currentMonth())}>All months</Button>
        ) : (
          <MonthPicker value={month} onChange={(m) => setParam('month', m)} />
        )}
        <Select aria-label="Category" className="w-auto min-w-[11rem]" value={category} onChange={(e) => setParam('category', e.target.value)}>
          <option value="">All categories</option>
          {db.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input aria-label="Search" className="pl-9" placeholder="Search description, payee or reference" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex items-center gap-4 sm:ml-auto">
          {month !== 'all' && (
            <button className="text-[13px] font-medium text-muted hover:text-ink" onClick={() => setParam('month', 'all')}>
              Show all months
            </button>
          )}
          <Checkbox label="Include voided" checked={showVoid} onChange={(e) => setShowVoid(e.target.checked)} />
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-2 px-5 py-3">
          <p className="text-[13px] text-muted">
            {active.length} payment{active.length === 1 ? '' : 's'}
            {month !== 'all' && ` in ${fmtMonth(month)}`}
            {category && ` under ${category}`}
            {filtered && (
              <button
                className="ml-2 inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800"
                onClick={() => {
                  setQ('');
                  setParams(month === 'all' ? {} : { month }, { replace: true });
                }}
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </p>
          <p className="text-[13px] text-muted">
            Total <span className="num ml-1 text-[15px] font-semibold text-ink">{fmtNaira(total)}</span>
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className={`${table} min-w-[820px]`}>
            <thead>
              <tr>
                <th className={`${th} w-28`}>Date</th>
                <th className={th}>Description</th>
                <th className={th}>Paid to</th>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Amount</th>
                {canWrite && <th className={`${th} w-20`}><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const isVoid = e.status === 'void';
                return (
                  <tr key={e.id} className={`${tr} group ${isVoid ? 'text-faint' : ''}`}>
                    <td className={`${td} num whitespace-nowrap ${isVoid ? '' : 'text-ink-2'}`}>{fmtDate(e.date)}</td>
                    <td className={td}>
                      <p className={isVoid ? 'line-through' : 'text-ink'}>{e.description}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {isVoid ? (
                          <>Voided: {e.voidReason}</>
                        ) : (
                          <>
                            {e.paymentMethod}
                            {e.reference && <span className="num">, {e.reference}</span>}
                            <span className="text-faint">, by {names.get(e.createdBy) ?? 'unknown'}</span>
                          </>
                        )}
                      </p>
                    </td>
                    <td className={`${td} ${isVoid ? '' : 'text-ink-2'}`}>{e.payee}</td>
                    <td className={td}>{isVoid ? <Badge tone="red">Void</Badge> : <Badge>{e.category}</Badge>}</td>
                    <td className={`${td} num whitespace-nowrap text-right font-medium ${isVoid ? 'line-through' : 'text-ink'}`}>{fmtNairaExact(e.amount)}</td>
                    {canWrite && (
                      <td className={`${td} text-right`}>
                        {!isVoid && (
                          <div className="flex justify-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                            <IconButton label="Edit expense" onClick={() => setEditing(e)}>
                              <Pencil />
                            </IconButton>
                            <IconButton label="Void expense" className="hover:!bg-red-50 hover:!text-red-700" onClick={() => setVoiding(e)}>
                              <Ban />
                            </IconButton>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <Empty
              title={filtered ? 'No payments match these filters' : `No payments recorded in ${fmtMonth(month)}`}
              action={canWrite && !filtered ? <Button onClick={() => setEditing('new')}><Plus />Record expense</Button> : undefined}
            >
              {filtered ? 'Try another month or clear the filters.' : 'Payments the accounts team records will appear here.'}
            </Empty>
          )}
        </div>
      </Panel>

      {editing && <ExpenseForm expense={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {voiding && <VoidDialog expense={voiding} onClose={() => setVoiding(null)} />}
    </>
  );
}

function ExpenseForm({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const db = useDb();
  const user = useUser();
  const toast = useToast();
  const [f, setF] = useState<ExpenseInput>(expense ? { ...expense } : blank());
  const [amountText, setAmountText] = useState(expense ? String(expense.amount) : '');
  const [newCat, setNewCat] = useState<string | null>(null);
  const { error, run } = useAction();
  const set = <K extends keyof ExpenseInput>(k: K, v: ExpenseInput[K]) => setF((p) => ({ ...p, [k]: v }));
  const payees = useMemo(() => [...new Set(db.expenses.map((e) => e.payee))].sort(), [db.expenses]);
  const amount = Number(amountText.replace(/[,₦\s]/g, ''));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const ok = run(() => (expense ? updateExpense(user, expense.id, { ...f, amount }) : createExpense(user, { ...f, amount })));
    if (ok) {
      toast(expense ? 'Changes saved' : `Expense of ${fmtNaira(amount)} recorded`);
      onClose();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={expense ? 'Edit expense' : 'Record expense'}
      description={expense ? 'The change is kept in the audit log.' : 'Record a payment as soon as it is made.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="expense-form">{expense ? 'Save changes' : 'Record expense'}</Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label="Amount (₦)" hint={amount > 0 ? fmtNairaExact(amount) : undefined}>
          <Input className="num text-[15px] font-medium" inputMode="decimal" placeholder="0.00" autoFocus value={amountText} onChange={(e) => setAmountText(e.target.value)} required />
        </Field>
        <Field label="Date paid">
          <Input type="date" value={f.date} max={today()} onChange={(e) => set('date', e.target.value)} required />
        </Field>
        <Field label="What was it for?" className="sm:col-span-2">
          <Textarea rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="For example, diesel for the warehouse generator" required />
        </Field>
        <Field label="Paid to">
          <Input list="payees" value={f.payee} onChange={(e) => set('payee', e.target.value)} placeholder="Person or company" required />
          <datalist id="payees">{payees.map((p) => <option key={p} value={p} />)}</datalist>
        </Field>
        <Field label="Category">
          {newCat === null ? (
            <Select value={f.category} onChange={(e) => (e.target.value === '__new' ? setNewCat('') : set('category', e.target.value))} required>
              <option value="">Choose a category</option>
              {db.categories.map((c) => <option key={c}>{c}</option>)}
              <option value="__new">Add a new category…</option>
            </Select>
          ) : (
            <div className="flex gap-2">
              <Input autoFocus placeholder="Category name" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
              <Button
                variant="secondary"
                onClick={() =>
                  run(() => {
                    addCategory(user, newCat);
                    set('category', newCat.trim());
                    setNewCat(null);
                  })
                }
              >
                Add
              </Button>
            </div>
          )}
        </Field>
        <Field label="Payment method">
          <Select value={f.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
          </Select>
        </Field>
        <Field label="Reference" hint="Voucher, receipt or transfer number">
          <Input value={f.reference} onChange={(e) => set('reference', e.target.value)} placeholder="Optional" />
        </Field>
        {error && <div className="sm:col-span-2"><ErrorText>{error}</ErrorText></div>}
      </form>
    </Modal>
  );
}

function VoidDialog({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const user = useUser();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const { error, run } = useAction();
  const submit = () => {
    if (run(() => voidExpense(user, expense.id, reason))) {
      toast('Expense voided');
      onClose();
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="Void expense"
      description={`${fmtNaira(expense.amount)} to ${expense.payee} on ${fmtDate(expense.date)}. It stays on record but no longer counts in totals.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={submit}>Void expense</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Reason">
          <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="For example, entered twice" />
        </Field>
        <ErrorText>{error}</ErrorText>
      </div>
    </Modal>
  );
}
