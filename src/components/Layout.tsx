import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, ClipboardList, FileText, LayoutDashboard, LogOut, Menu, Receipt, ShieldCheck, Users, Warehouse, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { can, ROLE_LABEL, type Permission } from '../lib/types';
import { LogoMark, Wordmark } from './Logo';
import { IS_DEMO } from '../lib/mode';

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; perm: Permission }[] = [
  { to: '/dashboard', label: 'Financial dashboard', icon: LayoutDashboard, perm: 'finance.view' },
  { to: '/expenses', label: 'Expenses', icon: Receipt, perm: 'finance.view' },
  { to: '/warehouse', label: 'Warehouse', icon: Warehouse, perm: 'warehouse.view' },
  { to: '/reports/warehouse', label: 'Warehouse reports', icon: ClipboardList, perm: 'warehouse.view' },
  { to: '/reports/expenses', label: 'Expense report', icon: FileText, perm: 'finance.view' },
  { to: '/users', label: 'Users', icon: Users, perm: 'users.manage' },
  { to: '/audit', label: 'Audit log', icon: ShieldCheck, perm: 'audit.view' },
];

export default function Layout() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const links = NAV.filter((n) => can(user, n.perm));

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-brand-50/80 hover:bg-white/10 hover:text-white'}`
          }
        >
          <Icon className="h-4.5 w-4.5 shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-900 py-5">
      <div className="mb-6 flex items-center gap-3 px-5">
        <LogoMark className="h-10 w-10" withWordmark={false} />
        <div>
          <Wordmark className="text-xl [&>span:first-child]:text-white" />
          <p className="text-[11px] uppercase tracking-wider text-leaf-300">Management system</p>
        </div>
      </div>
      {nav}
      <div className="mx-3 mt-4 rounded-xl bg-white/5 p-3">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs text-brand-100/70">{ROLE_LABEL[user.role]}</p>
        <button onClick={signOut} className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-brand-50/80 hover:bg-white/10 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-full">
      <aside className="no-print fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72">{sidebar}</div>
          <button className="absolute right-4 top-4 rounded-md bg-white/90 p-1.5" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-md p-1.5 hover:bg-stone-100" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <LogoMark className="h-8 w-8" withWordmark={false} />
          <Wordmark className="text-lg" />
        </header>
        {IS_DEMO && (
          <div className="no-print flex items-center gap-2 border-b border-leaf-300 bg-leaf-100 px-4 py-1.5 text-xs text-stone-700 sm:px-8">
            <BarChart3 className="h-3.5 w-3.5 text-leaf-600" />
            Demo mode: sample data, saved only in this browser.
          </div>
        )}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
