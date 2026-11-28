import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, FileBarChart, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Receipt, ScrollText, Users, Warehouse, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { can, ROLE_LABEL, type Permission } from '../lib/types';
import { IS_DEMO } from '../lib/mode';
import { LogoMark, Wordmark } from './Logo';

type NavItem = { to: string; label: string; icon: LucideIcon; perm: Permission };
const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Finance',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, perm: 'finance.view' },
      { to: '/expenses', label: 'Expenses', icon: Receipt, perm: 'finance.view' },
      { to: '/reports/expenses', label: 'Expense report', icon: FileBarChart, perm: 'finance.view' },
    ],
  },
  {
    label: 'Warehouse',
    items: [
      { to: '/warehouse', label: 'Stock and movements', icon: Warehouse, perm: 'warehouse.view' },
      { to: '/reports/warehouse', label: 'Warehouse reports', icon: ClipboardList, perm: 'warehouse.view' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/users', label: 'Users and roles', icon: Users, perm: 'users.manage' },
      { to: '/audit', label: 'Audit log', icon: ScrollText, perm: 'audit.view' },
    ],
  },
];

const KEY = 'tecniseeds:sidebar-collapsed';
function readCollapsed() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
}

function Sidebar({ collapsed, onToggle, onNavigate, mobile }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void; mobile?: boolean }) {
  const { user, signOut } = useAuth();
  if (!user) return null;
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => can(user, i.perm)) })).filter((g) => g.items.length);

  return (
    <div className="flex h-full flex-col border-r border-line bg-surface">
      <div className={`flex h-16 shrink-0 items-center ${collapsed ? 'justify-center' : 'gap-2.5 px-5'}`}>
        <LogoMark className="h-9 w-9 shrink-0" withWordmark={false} />
        {!collapsed && (
          <div className="min-w-0 leading-none">
            <Wordmark className="text-[19px]" />
            <p className="mt-1 text-2xs text-muted">Operations</p>
          </div>
        )}
      </div>

      <nav className={`flex-1 pb-4 pt-2 ${collapsed ? 'overflow-visible px-2.5' : 'overflow-y-auto px-3'}`} aria-label="Main">
        {groups.map((g, gi) => (
          <div key={g.label} className={gi ? 'mt-5' : ''}>
            {collapsed ? gi > 0 && <div className="mx-2 mb-3 border-t border-line-2" /> : <p className="mb-1 px-2.5 text-xs font-medium text-faint">{g.label}</p>}
            <ul className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon }) => (
                <li key={to} className="group relative">
                  <NavLink
                    to={to}
                    onClick={onNavigate}
                    aria-label={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `relative flex h-9 items-center rounded-lg text-sm transition-colors ${collapsed ? 'justify-center' : 'gap-3 px-2.5'} ${
                        isActive ? 'bg-brand-50 font-medium text-brand-800' : 'text-ink-2 hover:bg-line-2 hover:text-ink'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !collapsed && <span className="absolute -left-3 top-2 h-5 w-[3px] rounded-r-full bg-brand-600" />}
                        <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-brand-600' : 'text-muted group-hover:text-ink-2'}`} strokeWidth={isActive ? 2.1 : 1.8} />
                        {!collapsed && <span className="truncate">{label}</span>}
                      </>
                    )}
                  </NavLink>
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      {label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`shrink-0 border-t border-line-2 ${collapsed ? 'px-2.5 py-3' : 'p-3'}`}>
        {IS_DEMO && !collapsed && (
          <p className="mb-3 rounded-lg bg-leaf-50 px-3 py-2 text-xs leading-relaxed text-leaf-700">Demo data. Changes are saved in this browser only.</p>
        )}
        <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'gap-2.5'}`}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white" title={collapsed ? `${user.name}, ${ROLE_LABEL[user.role]}` : undefined}>
            {initials(user.name)}
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[13px] font-medium text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{ROLE_LABEL[user.role]}</p>
            </div>
          )}
          <button onClick={signOut} title="Sign out" aria-label="Sign out" className="flex h-8 w-8 items-center justify-center rounded-md text-faint hover:bg-line-2 hover:text-ink">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        {!mobile && onToggle && (
          <button
            onClick={onToggle}
            title={collapsed ? 'Expand menu ( [ )' : 'Collapse menu ( [ )'}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            className={`mt-2 flex h-8 w-full items-center rounded-md text-[13px] text-muted hover:bg-line-2 hover:text-ink ${collapsed ? 'justify-center' : 'gap-2.5 px-2'}`}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && 'Collapse'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();

  const toggle = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '[' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(t.tagName)) toggle();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  useEffect(() => setDrawer(false), [pathname]);

  if (!user) return null;

  return (
    <div className="min-h-full">
      <aside className={`no-print fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 ease-out lg:block ${collapsed ? 'w-[68px]' : 'w-[248px]'}`}>
        <Sidebar collapsed={collapsed} onToggle={toggle} />
      </aside>

      {drawer && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-[#0c1a12]/45" onClick={() => setDrawer(false)} />
          <div className="anim-pop absolute inset-y-0 left-0 w-[272px] shadow-xl">
            <Sidebar collapsed={false} mobile onNavigate={() => setDrawer(false)} />
          </div>
          <button className="absolute left-[284px] top-4 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow" onClick={() => setDrawer(false)} aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className={`flex min-h-full min-w-0 flex-col transition-[padding] duration-200 ease-out ${collapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]'}`}>
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setDrawer(true)} className="-ml-1 flex h-9 w-9 items-center justify-center rounded-md hover:bg-line-2" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <LogoMark className="h-7 w-7" withWordmark={false} />
          <Wordmark className="text-[17px]" />
        </header>
        <main className="mx-auto w-full min-w-0 max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
