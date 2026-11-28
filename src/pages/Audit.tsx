import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useDb } from '../lib/store';
import { fmtDateTime } from '../lib/dates';
import type { AuditEntry } from '../lib/types';
import { Button, Empty, Input, PageHeader, Panel, Select, table, td, th, tr } from '../components/ui';

const AREA: Record<AuditEntry['entity'], string> = { expense: 'Expenses', movement: 'Warehouse', item: 'Items', user: 'Users', category: 'Categories', session: 'Sign-ins' };
const ENTITY_NOUN: Record<AuditEntry['entity'], string> = { expense: 'expense', movement: 'stock record', item: 'item', user: 'user', category: 'category', session: '' };

function describe(a: AuditEntry) {
  if (a.entity === 'session') return a.action === 'seeded' ? 'Loaded demo data' : 'Signed in';
  if (a.entity === 'movement' && (a.action === 'received' || a.action === 'dispatched')) return a.action === 'received' ? 'Recorded a delivery' : 'Recorded a dispatch';
  const verb = { created: 'Added', edited: 'Edited', voided: 'Voided' }[a.action] ?? a.action;
  return `${verb} ${ENTITY_NOUN[a.entity]}`;
}

export default function AuditPage() {
  const db = useDb();
  const [entity, setEntity] = useState('');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(100);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return db.audit.filter((a) => (!entity || a.entity === entity) && (!n || `${a.userName} ${a.summary} ${a.action}`.toLowerCase().includes(n)));
  }, [db.audit, entity, q]);
  return (
    <>
      <PageHeader title="Audit log" description="Every sign-in, entry, edit and void, with who did it and when. Entries cannot be changed or deleted." />
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Select aria-label="Area" className="w-auto min-w-[10rem]" value={entity} onChange={(e) => setEntity(e.target.value)}>
          <option value="">All areas</option>
          {Object.entries(AREA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <Input aria-label="Search" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by person or detail" />
        </div>
      </div>
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`${table} min-w-[760px]`}>
            <thead>
              <tr>
                <th className={`${th} w-44`}>When</th>
                <th className={`${th} w-44`}>Who</th>
                <th className={`${th} w-48`}>Action</th>
                <th className={th}>Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((a) => (
                <tr key={a.id} className={tr}>
                  <td className={`${td} num whitespace-nowrap text-muted`}>{fmtDateTime(a.at)}</td>
                  <td className={`${td} text-ink`}>{a.userName}</td>
                  <td className={`${td} ${a.action === 'voided' ? 'text-red-700' : 'text-ink-2'}`}>{describe(a)}</td>
                  <td className={`${td} text-muted`}>{a.entity === 'session' ? '' : a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty title="No activity matches">Try another area or search term.</Empty>}
        </div>
        {rows.length > limit && (
          <div className="border-t border-line-2 p-3 text-center">
            <Button variant="ghost" onClick={() => setLimit(limit + 100)}>Show {Math.min(100, rows.length - limit)} more</Button>
          </div>
        )}
      </Panel>
    </>
  );
}
