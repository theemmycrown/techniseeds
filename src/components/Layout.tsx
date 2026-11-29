import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, FileBarChart, LayoutDashboard, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Receipt, ScrollText, Users, Warehouse, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { can, ROLE_LABEL, type Permission } from '../lib/types';
import { IS_DEMO } from '../lib/mode';
import { LogoMark } from './Logo';
import { ThemeSwitch } from './ui';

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

function Sidebar({ collapsed, onNavigate, mobile }: { collapsed: boolean; onNavigate?: () => void; mobile?: boolean }) {
  const { user, signOut } = useAuth();
  const [tip, setTip] = useState<{ label: string; y: number } | null>(null);
  useEffect(() => setTip(null), [collapsed]);
  if (!user) return null;
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => can(user, i.perm)) })).filter((g) => g.items.length);

  return (
    <div className="sidebar relative flex h-full flex-col overflow-hidden text-white">
      <svg className="pointer-events-none absolute -bottom-10 -right-16 h-72 w-72 opacity-[0.07]" viewBox="0 0 100 100" aria-hidden>
        <g strokeLinecap="round" strokeWidth="8" fill="none" stroke="#fff">
          <path d="M8 52 L50 28" /><path d="M56 44 L82 29" /><path d="M36 58 L44 53.5" /><path d="M64 57 L71 53" /><path d="M46 70 L54 65.5" /><path d="M54 84 L82 68" />
        </g>
      </svg>

      <div className={`relative flex h-[72px] shrink-0 items-center ${collapsed ? 'justify-center' : 'gap-3 px-5'}`}>
        <span className="rounded-full bg-white p-0.5 shadow-[0_0_0_3px_rgba(149,194,61,.25)]">
          <LogoMark className="h-9 w-9 shrink-0" withWordmark={false} />
        </span>
        {!collapsed && (
          <div className="min-w-0 leading-none">
            <span className="font-logo text-xl font-bold normal-case tracking-[-0.01em]">
              <span className="text-white">tecni</span>
              <span className="text-leaf-500">seeds</span>
            </span>
            <p className="mt-1.5 text-[10px] font-semibold tracking-[0.18em] text-leaf-300/80">Operations suite</p>
          </div>
        )}
      </div>
      <div className="relative mx-4 border-t border-white/10" />

      <nav className="relative min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-5" aria-label="Main" onScroll={() => setTip(null)}>
        {groups.map((g, gi) => (
          <div key={g.label} className={gi ? 'mt-6' : ''}>
            {collapsed ? (
              gi > 0 && <div className="mx-2 mb-4 border-t border-white/10" />
            ) : (
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40">{g.label}</p>
            )}
            <ul className="space-y-1">
              {g.items.map(({ to, label, icon: Icon }) => (
                <li
                  key={to}
                  className="group relative"
                  onMouseEnter={(e) => collapsed && setTip({ label, y: e.currentTarget.getBoundingClientRect().top + 20 })}
                  onMouseLeave={() => setTip(null)}
                  onFocus={(e) => collapsed && setTip({ label, y: e.currentTarget.getBoundingClientRect().top + 20 })}
                  onBlur={() => setTip(null)}
                >
                  <NavLink
                    to={to}
                    onClick={onNavigate}
                    aria-label={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `relative flex h-10 items-center rounded-[10px] text-[12px] font-semibold tracking-[0.06em] transition-colors ${collapsed ? 'justify-center' : 'gap-3 px-3'} ${
                        isActive ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]' : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className={`absolute top-2.5 h-5 w-[3px] rounded-full bg-leaf-500 ${collapsed ? '-left-3' : '-left-3'}`} />}
                        <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-leaf-500' : ''}`} strokeWidth={1.9} />
                        {!collapsed && <span className="truncate">{label}</span>}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {collapsed && tip && (
        <span style={{ top: tip.y }} className="pointer-events-none fixed left-[88px] z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-[#0f1c15] px-3 py-2 text-[11px] font-semibold tracking-[0.08em] text-white shadow-xl ring-1 ring-white/10">
          {tip.label}
        </span>
      )}

      <div className={`relative shrink-0 border-t border-white/10 ${collapsed ? 'px-3 py-3' : 'p-3'}`}>
        {!collapsed && (
          <div className={`mb-3 flex items-center justify-between px-1 ${mobile ? '' : 'lg:hidden'}`}>
            <span className="text-[10px] font-semibold tracking-[0.14em] text-white/45">Theme</span>
            <ThemeSwitch onDark />
          </div>
        )}
        <div className={`flex items-center rounded-xl ${collapsed ? 'flex-col gap-2' : 'gap-3 bg-white/[0.06] p-2.5'}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-500 text-[11px] font-bold text-[#063f20]" title={collapsed ? `${user.name}, ${ROLE_LABEL[user.role]}` : undefined}>
            {initials(user.name)}
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[12px] font-semibold tracking-[0.04em]">{user.name}</p>
              <p className="mt-0.5 truncate text-[9.5px] font-medium tracking-[0.06em] text-white/50">{ROLE_LABEL[user.role]}</p>
            </div>
          )}
          <button onClick={signOut} title="Sign out" aria-label="Sign out" className="flex h-8 w-8 items-center justify-center rounded-md text-white/50 hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function section(pathname: string) {
  for (const g of GROUPS) for (const i of g.items) if (pathname.startsWith(i.to)) return { group: g.label, label: i.label };
  return { group: '', label: '' };
}

function TopBar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { group, label } = section(pathname);
  if (!user) return null;
  return (
    <header className="no-print sticky top-0 z-20 hidden h-[72px] items-center justify-between border-b border-line bg-surface/85 px-10 backdrop-blur-md lg:flex">
      <div className="flex items-center gap-4">
      <button
        onClick={onToggle}
        title={collapsed ? 'Expand menu  [' : 'Collapse menu  ['}
        aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
        aria-expanded={!collapsed}
        className="-ml-3 flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-line-2 hover:text-ink"
      >
        {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
      </button>
      <p className="text-[11px] font-semibold tracking-[0.14em] text-faint">
        {group}
        <span className="mx-2.5 text-line">/</span>
        <span className="text-ink">{label}</span>
      </p>
      </div>
      <div className="flex items-center gap-5">
        {IS_DEMO && <span className="rounded-full border border-leaf-300 bg-leaf-50 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-leaf-700">Demo data</span>}
        <ThemeSwitch />
        <span className="text-[11px] font-semibold tracking-[0.12em] text-muted">{new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <span className="h-6 w-px bg-line" />
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#06462a] text-[11px] font-bold text-white ring-2 ring-leaf-500/40">{initials(user.name)}</span>
          <div className="leading-tight">
            <p className="text-[12px] font-semibold tracking-[0.04em] text-ink">{user.name}</p>
            <p className="text-[10px] font-medium tracking-[0.1em] text-muted">{ROLE_LABEL[user.role]}</p>
          </div>
        </div>
      </div>
    </header>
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
      <aside className={`no-print fixed inset-y-0 left-0 z-30 hidden transition-[width] duration-200 ease-out lg:block ${collapsed ? 'w-[76px]' : 'w-[260px]'}`}>
        <Sidebar collapsed={collapsed} />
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

      <div className={`flex min-h-full min-w-0 flex-col transition-[padding] duration-200 ease-out ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'}`}>
        <header className="no-print sidebar sticky top-0 z-20 flex h-14 items-center gap-3 px-4 text-white lg:hidden">
          <button onClick={() => setDrawer(true)} className="-ml-1 flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/10" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <span className="rounded-full bg-white p-0.5"><LogoMark className="h-7 w-7" withWordmark={false} /></span>
          <span className="font-logo text-lg font-bold normal-case"><span className="text-white">tecni</span><span className="text-leaf-500">seeds</span></span>
        </header>
        <TopBar collapsed={collapsed} onToggle={toggle} />
        <main className="mx-auto w-full min-w-0 max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
