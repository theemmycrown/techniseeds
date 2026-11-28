import { useState, type FormEvent } from 'react';
import { Pencil, Plus, RotateCcw } from 'lucide-react';
import { resetDemoData, saveUser, useDb } from '../lib/store';
import { useUser } from '../lib/auth';
import { ROLE_LABEL, type Role, type User } from '../lib/types';
import { fmtDate } from '../lib/dates';
import { IS_DEMO } from '../lib/mode';
import { Badge, Button, Card, ErrorText, Field, Input, Modal, PageHeader, Select, td, th, useAction } from '../components/ui';

const ROLE_HELP: Record<Role, string> = {
  md: 'Sees the financial dashboard, expenses, warehouse and reports. Manages users.',
  admin: 'Manages users; records expenses; views warehouse and reports.',
  accountant: 'Records and manages expenses; sees the financial dashboard.',
  warehouse: 'Records goods received and dispatched; no access to finances.',
};

export default function UsersPage() {
  const db = useDb();
  const me = useUser();
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  return (
    <>
      <PageHeader title="Users" subtitle="Who can sign in, and what each person can see" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add user</Button>} />
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-stone-50"><tr><th className={th}>Name</th><th className={th}>Role</th><th className={th}>Status</th><th className={th}>Added</th><th className={th}><span className="sr-only">Edit</span></th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {db.users.map((u) => (
                <tr key={u.id} className={u.active ? '' : 'text-stone-400'}>
                  <td className={td}><p className="font-medium text-stone-800">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-stone-400">(you)</span>}</p><p className="text-xs text-stone-500">{u.email}</p></td>
                  <td className={td}>{ROLE_LABEL[u.role]}</td>
                  <td className={td}>{u.active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}</td>
                  <td className={`${td} text-stone-500`}>{fmtDate(u.createdAt.slice(0, 10))}</td>
                  <td className={`${td} text-right`}><button className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100" onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`}><Pencil className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6 p-5">
        <h2 className="mb-3 font-semibold text-stone-900">What each role can do</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(ROLE_HELP) as Role[]).map((r) => (
            <div key={r} className="rounded-lg bg-stone-50 p-3"><dt className="text-sm font-medium text-stone-800">{ROLE_LABEL[r]}</dt><dd className="mt-0.5 text-sm text-stone-500">{ROLE_HELP[r]}</dd></div>
          ))}
        </dl>
      </Card>

      {IS_DEMO && (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-3 border-dashed p-5">
          <div><p className="font-medium text-stone-800">Reset demo data</p><p className="text-sm text-stone-500">Restores the sample expenses, stock and users in this browser.</p></div>
          <Button variant="secondary" onClick={() => confirm('Replace all data in this browser with fresh sample data?') && resetDemoData()}><RotateCcw className="h-4 w-4" />Reset</Button>
        </Card>
      )}

      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserForm({ user, onClose }: { user: User | null; onClose: () => void }) {
  const me = useUser();
  const [f, setF] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? ('warehouse' as Role), active: user?.active ?? true, password: '' });
  const { error, run } = useAction();
  const self = user?.id === me.id;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => saveUser(me, { id: user?.id, ...f, password: f.password || undefined }))) onClose();
  };
  return (
    <Modal open onClose={onClose} title={user ? `Edit ${user.name}` : 'Add a user'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field label="Role" hint={ROLE_HELP[f.role]}>
          <Select value={f.role} disabled={self} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </Select>
        </Field>
        <Field label={user ? 'New password' : 'Temporary password'} hint={user ? 'Leave blank to keep the current password' : 'At least 8 characters. Share it with the person privately.'}>
          <Input type="text" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required={!user} />
        </Field>
        {!self && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />Active (can sign in)</label>}
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></div>
      </form>
    </Modal>
  );
}
