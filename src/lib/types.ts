export type Role = 'md' | 'admin' | 'accountant' | 'warehouse';

export const ROLE_LABEL: Record<Role, string> = {
  md: 'Managing Director',
  admin: 'Administrator',
  accountant: 'Accountant',
  warehouse: 'Warehouse staff',
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Demo mode only. In live mode passwords are held by Supabase Auth, never in the app. */
  password: string;
  createdAt: string;
}

export type PaymentMethod = 'Bank transfer' | 'Cash' | 'Cheque' | 'POS / Card';
export const PAYMENT_METHODS: PaymentMethod[] = ['Bank transfer', 'Cash', 'Cheque', 'POS / Card'];

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number; // naira
  category: string;
  description: string;
  payee: string;
  paymentMethod: PaymentMethod;
  reference: string;
  status: 'active' | 'void';
  voidReason?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Item {
  id: string;
  name: string;
  unit: string;
  reorderLevel: number;
  active: boolean;
}

export type MovementType = 'in' | 'out';

export interface Movement {
  id: string;
  type: MovementType;
  date: string; // YYYY-MM-DD
  itemId: string;
  quantity: number;
  /** Supplier / source for goods in; customer / destination for goods out. */
  party: string;
  reference: string; // waybill, invoice or delivery note number
  notes: string;
  status: 'active' | 'void';
  voidReason?: string;
  recordedBy: string;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  userId: string;
  userName: string;
  action: string;
  entity: 'expense' | 'movement' | 'item' | 'user' | 'category' | 'session';
  entityId: string;
  summary: string;
}

export interface Db {
  version: 1;
  users: User[];
  expenses: Expense[];
  categories: string[];
  items: Item[];
  movements: Movement[];
  audit: AuditEntry[];
}

export type Permission =
  | 'finance.view'
  | 'expenses.write'
  | 'warehouse.view'
  | 'warehouse.write'
  | 'items.manage'
  | 'users.manage'
  | 'audit.view';

/** The access matrix from the PRD. Warehouse staff never get a finance permission. */
export const PERMISSIONS: Record<Role, Permission[]> = {
  md: ['finance.view', 'warehouse.view', 'users.manage', 'audit.view'],
  admin: ['finance.view', 'expenses.write', 'warehouse.view', 'items.manage', 'users.manage', 'audit.view'],
  accountant: ['finance.view', 'expenses.write'],
  warehouse: ['warehouse.view', 'warehouse.write', 'items.manage'],
};

export function can(user: Pick<User, 'role'> | null | undefined, p: Permission): boolean {
  return !!user && PERMISSIONS[user.role].includes(p);
}
