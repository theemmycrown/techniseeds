/**
 * Demo-mode data store. Keeps everything in this browser's localStorage so the app can be
 * tried with no server. Every write checks the caller's permission and writes the audit log,
 * mirroring the row-level security in supabase/migrations for live mode.
 */
import { useSyncExternalStore } from 'react';
import { buildSeed } from './seed';
import { can, type AuditEntry, type Db, type Expense, type Item, type Movement, type Permission, type User } from './types';
import { fmtNaira } from './format';

const KEY = 'tecniseeds:db:v3';
let db: Db = load();
const listeners = new Set<() => void>();

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Db;
      if (parsed.version === 1) return parsed;
    }
  } catch {
    /* storage unavailable or corrupt: fall back to fresh demo data */
  }
  return buildSeed();
}

function commit(next: Db) {
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* private mode: keep working in memory */
  }
  listeners.forEach((l) => l());
}

window.addEventListener('storage', (ev) => {
  if (ev.key === KEY) {
    db = load();
    listeners.forEach((l) => l());
  }
});

export function useDb(): Db {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => db,
  );
}

export function getDb(): Db {
  return db;
}

export function resetDemoData() {
  commit(buildSeed());
}

export class PermissionError extends Error {}

function assertCan(user: User, p: Permission) {
  const fresh = db.users.find((u) => u.id === user.id);
  if (!fresh || !fresh.active || !can(fresh, p)) throw new PermissionError('You do not have permission to do that.');
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function audit(user: User, action: string, entity: AuditEntry['entity'], entityId: string, summary: string): AuditEntry {
  return { id: uid('a'), at: new Date().toISOString(), userId: user.id, userName: user.name, action, entity, entityId, summary };
}

// ---------- Auth ----------

export function authenticate(email: string, password: string): User {
  const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u || u.password !== password) throw new Error('Email or password is incorrect.');
  if (!u.active) throw new Error('This account has been deactivated. Contact an administrator.');
  commit({ ...db, audit: [audit(u, 'signed in', 'session', u.id, `${u.name} signed in`), ...db.audit] });
  return u;
}

// ---------- Expenses ----------

export type ExpenseInput = Pick<Expense, 'date' | 'amount' | 'category' | 'description' | 'payee' | 'paymentMethod' | 'reference'>;

function validateExpense(x: ExpenseInput) {
  if (!x.date) throw new Error('Enter the date.');
  if (!(x.amount > 0)) throw new Error('Enter an amount greater than zero.');
  if (!x.category) throw new Error('Choose a category.');
  if (!x.description.trim()) throw new Error('Say what the money was for.');
  if (!x.payee.trim()) throw new Error('Enter who was paid.');
}

export function createExpense(user: User, x: ExpenseInput) {
  assertCan(user, 'expenses.write');
  validateExpense(x);
  const now = new Date().toISOString();
  const e: Expense = { ...x, id: uid('e'), description: x.description.trim(), payee: x.payee.trim(), reference: x.reference.trim(), status: 'active', createdBy: user.id, createdAt: now, updatedAt: now };
  commit({ ...db, expenses: [e, ...db.expenses], audit: [audit(user, 'created', 'expense', e.id, `${fmtNaira(e.amount)} to ${e.payee} (${e.category})`), ...db.audit] });
}

export function updateExpense(user: User, id: string, x: ExpenseInput) {
  assertCan(user, 'expenses.write');
  validateExpense(x);
  const old = db.expenses.find((e) => e.id === id);
  if (!old || old.status === 'void') throw new Error('This expense can no longer be edited.');
  const changes: string[] = [];
  (Object.keys(x) as (keyof ExpenseInput)[]).forEach((k) => {
    if (String(old[k]) !== String(x[k])) changes.push(`${k}: ${k === 'amount' ? fmtNaira(old.amount) : old[k]} → ${k === 'amount' ? fmtNaira(x.amount) : x[k]}`);
  });
  if (!changes.length) return;
  commit({
    ...db,
    expenses: db.expenses.map((e) => (e.id === id ? { ...e, ...x, updatedAt: new Date().toISOString() } : e)),
    audit: [audit(user, 'edited', 'expense', id, changes.join('; ')), ...db.audit],
  });
}

export function voidExpense(user: User, id: string, reason: string) {
  assertCan(user, 'expenses.write');
  if (!reason.trim()) throw new Error('Give a reason for voiding.');
  const e = db.expenses.find((x) => x.id === id);
  if (!e || e.status === 'void') return;
  commit({
    ...db,
    expenses: db.expenses.map((x) => (x.id === id ? { ...x, status: 'void', voidReason: reason.trim(), updatedAt: new Date().toISOString() } : x)),
    audit: [audit(user, 'voided', 'expense', id, `${fmtNaira(e.amount)} to ${e.payee}. Reason: ${reason.trim()}`), ...db.audit],
  });
}

export function addCategory(user: User, name: string) {
  assertCan(user, 'expenses.write');
  const n = name.trim();
  if (!n) throw new Error('Enter a category name.');
  if (db.categories.some((c) => c.toLowerCase() === n.toLowerCase())) throw new Error('That category already exists.');
  commit({ ...db, categories: [...db.categories, n], audit: [audit(user, 'created', 'category', n, `Category "${n}" added`), ...db.audit] });
}

// ---------- Warehouse ----------

export function stockLevels(d: Db = db, asOf?: string): Record<string, number> {
  const s: Record<string, number> = {};
  for (const it of d.items) s[it.id] = 0;
  for (const mv of d.movements) {
    if (mv.status === 'void' || (asOf && mv.date > asOf)) continue;
    s[mv.itemId] = (s[mv.itemId] ?? 0) + (mv.type === 'in' ? mv.quantity : -mv.quantity);
  }
  return s;
}

export type MovementInput = Pick<Movement, 'type' | 'date' | 'itemId' | 'quantity' | 'party' | 'reference' | 'notes'>;

export function createMovement(user: User, x: MovementInput) {
  assertCan(user, 'warehouse.write');
  if (!x.date) throw new Error('Enter the date.');
  const item = db.items.find((i) => i.id === x.itemId);
  if (!item) throw new Error('Choose an item.');
  if (!(x.quantity > 0)) throw new Error('Enter a quantity greater than zero.');
  if (!x.party.trim()) throw new Error(x.type === 'in' ? 'Enter the supplier or source.' : 'Enter the customer or destination.');
  if (x.type === 'out') {
    const available = stockLevels(db, x.date)[x.itemId] ?? 0;
    if (x.quantity > available) throw new Error(`Only ${available} ${item.unit} of ${item.name} in stock on that date.`);
  }
  const mv: Movement = { ...x, id: uid('m'), party: x.party.trim(), reference: x.reference.trim(), notes: x.notes.trim(), status: 'active', recordedBy: user.id, createdAt: new Date().toISOString() };
  const verb = x.type === 'in' ? 'received' : 'dispatched';
  commit({ ...db, movements: [mv, ...db.movements], audit: [audit(user, verb, 'movement', mv.id, `${x.quantity} ${item.unit} ${item.name} ${x.type === 'in' ? 'from' : 'to'} ${mv.party}`), ...db.audit] });
}

export function voidMovement(user: User, id: string, reason: string) {
  assertCan(user, 'warehouse.write');
  if (!reason.trim()) throw new Error('Give a reason for voiding.');
  const mv = db.movements.find((m) => m.id === id);
  if (!mv || mv.status === 'void') return;
  if (mv.type === 'in') {
    const after = stockLevels({ ...db, movements: db.movements.filter((m) => m.id !== id) });
    if ((after[mv.itemId] ?? 0) < 0) throw new Error('Voiding this receipt would make stock negative. Void the later dispatches first.');
  }
  const item = db.items.find((i) => i.id === mv.itemId);
  commit({
    ...db,
    movements: db.movements.map((m) => (m.id === id ? { ...m, status: 'void', voidReason: reason.trim() } : m)),
    audit: [audit(user, 'voided', 'movement', id, `${mv.quantity} ${item?.unit ?? ''} ${item?.name ?? ''}. Reason: ${reason.trim()}`), ...db.audit],
  });
}

export function saveItem(user: User, x: Omit<Item, 'id'> & { id?: string }) {
  assertCan(user, 'items.manage');
  if (!x.name.trim()) throw new Error('Enter the item name.');
  if (!x.unit.trim()) throw new Error('Enter the unit, e.g. bag (25 kg).');
  if (db.items.some((i) => i.id !== x.id && i.name.toLowerCase() === x.name.trim().toLowerCase())) throw new Error('An item with that name already exists.');
  const item: Item = { id: x.id ?? uid('i'), name: x.name.trim(), unit: x.unit.trim(), reorderLevel: Math.max(0, x.reorderLevel || 0), active: x.active };
  const exists = db.items.some((i) => i.id === item.id);
  commit({
    ...db,
    items: exists ? db.items.map((i) => (i.id === item.id ? item : i)) : [...db.items, item],
    audit: [audit(user, exists ? 'edited' : 'created', 'item', item.id, `${item.name} (${item.unit})${item.active ? '' : ', inactive'}`), ...db.audit],
  });
}

// ---------- Users ----------

export function saveUser(user: User, x: Pick<User, 'name' | 'email' | 'role' | 'active'> & { id?: string; password?: string }) {
  assertCan(user, 'users.manage');
  if (!x.name.trim()) throw new Error('Enter the person\'s name.');
  if (!/^\S+@\S+\.\S+$/.test(x.email.trim())) throw new Error('Enter a valid email address.');
  if (db.users.some((u) => u.id !== x.id && u.email.toLowerCase() === x.email.trim().toLowerCase())) throw new Error('Another user already has that email.');
  if (x.id === user.id && (!x.active || x.role !== user.role)) throw new Error('You cannot change your own role or deactivate yourself.');
  const existing = db.users.find((u) => u.id === x.id);
  if (!existing && (!x.password || x.password.length < 8)) throw new Error('Set a temporary password of at least 8 characters.');
  const next: User = existing
    ? { ...existing, name: x.name.trim(), email: x.email.trim(), role: x.role, active: x.active, password: x.password || existing.password }
    : { id: uid('u'), name: x.name.trim(), email: x.email.trim(), role: x.role, active: x.active, password: x.password!, createdAt: new Date().toISOString() };
  commit({
    ...db,
    users: existing ? db.users.map((u) => (u.id === next.id ? next : u)) : [...db.users, next],
    audit: [audit(user, existing ? 'edited' : 'created', 'user', next.id, `${next.name}, ${next.role}${next.active ? '' : ', deactivated'}`), ...db.audit],
  });
}
