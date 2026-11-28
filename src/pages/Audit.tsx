import { useMemo, useState } from 'react';
import { useDb } from '../lib/store';
import { fmtDateTime } from '../lib/dates';
import type { AuditEntry } from '../lib/types';
import { Badge, Card, Empty, Field, Input, PageHeader, Select, td, th } from '../components/ui';

const ENTITY: Record<AuditEntry['entity'], string> = { expense: 'Expense', movement: 'Warehouse', item: 'Item', user: 'User', category: 'Category', session: 'Sign-in' };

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
      <PageHeader title="Audit log" subtitle="Every sign-in, record, edit and void, with who did it and when. Entries cannot be changed." />
      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-2">
        <Field label="Area">
          <Select value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">Everything</option>
            {Object.entries(ENTITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Search"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Person or detail" /></Field>
      </Card>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="bg-stone-50"><tr><th className={th}>When</th><th className={th}>Who</th><th className={th}>Area</th><th className={th}>What happened</th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {rows.slice(0, limit).map((a) => (
                <tr key={a.id}>
                  <td className={`${td} whitespace-nowrap text-stone-500`}>{fmtDateTime(a.at)}</td>
                  <td className={`${td} font-medium`}>{a.userName}</td>
                  <td className={td}><Badge tone={a.action === 'voided' ? 'red' : a.entity === 'session' ? 'stone' : 'green'}>{ENTITY[a.entity]} {a.action}</Badge></td>
                  <td className={`${td} text-stone-600`}>{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>No activity matches.</Empty>}
          {rows.length > limit && <button className="w-full border-t border-stone-100 py-3 text-sm font-medium text-brand-600 hover:bg-stone-50" onClick={() => setLimit(limit + 100)}>Show more ({rows.length - limit} left)</button>}
        </div>
      </Card>
    </>
  );
}
