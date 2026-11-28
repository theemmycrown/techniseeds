import { useState, type FormEvent } from 'react';
import { Pencil, Plus, RotateCcw } from 'lucide-react';
import { resetDemoData, saveUser, useDb } from '../lib/store';
import { useUser } from '../lib/auth';
import { ROLE_LABEL, type Role, type User } from '../lib/types';
import { fmtDate } from '../lib/dates';
import { IS_DEMO } from '../lib/mode';
import { initials } from '../components/Layout';
import { Badge, Button, Checkbox, ErrorText, Field, IconButton, Input, Modal, PageHeader, Panel, PanelHeader, Select, table, td, th, tr, useAction, useToast } from '../components/ui';

const ROLE_HELP: Record<Role, string> = {
  md: 'Sees the financial dashboard, expenses, warehouse and all reports. Manages users.',
  admin: 'Manages users and records expenses. Views warehouse records and reports.',
  accountant: 'Records and manages expenses. Sees the financial dashboard and expense report.',
  warehouse: 'Records deliveries and dispatches and manages items. Has no access to finances.',
};
const ROLE_TONE: Record<Role, 'green' | 'leaf' | 'neutral'> = { md: 'green', admin: 'green', accountant: 'neutral', warehouse: 'leaf' };

export default function UsersPage() {
  const db = useDb();
  const me = useUser();
  const toast = useToast();
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  return (
    <>
      <PageHeader title="Users and roles" description="Who can sign in, and what each person can see" actions={<Button onClick={() => setEditing('new')}><Plus />Add user</Button>} />
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className={`${table} min-w-[680px]`}>
            <thead>
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Role</th>
                <th className={th}>Status</th>
                <th className={th}>Added</th>
                <th className={`${th} w-12`}><span className="sr-only">Edit</span></th>
              </tr>
            </thead>
            <tbody>
              {db.users.map((u) => (
                <tr key={u.id} className={`${tr} group`}>
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${u.active ? 'bg-brand-50 text-brand-800' : 'bg-line-2 text-faint'}`}>{initials(u.name)}</span>
                      <div className="min-w-0">
                        <p className={`font-medium ${u.active ? 'text-ink' : 'text-faint'}`}>
                          {u.name}
                          {u.id === me.id && <span className="ml-2 text-xs font-normal text-faint">You</span>}
                        </p>
                        <p className="text-xs text-muted">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className={td}><Badge tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Badge></td>
                  <td className={td}>{u.active ? <Badge tone="green" dot>Active</Badge> : <Badge dot>Deactivated</Badge>}</td>
                  <td className={`${td} num text-muted`}>{fmtDate(u.createdAt.slice(0, 10))}</td>
                  <td className={`${td} text-right`}>
                    <IconButton label={`Edit ${u.name}`} className="opacity-60 group-hover:opacity-100" onClick={() => setEditing(u)}>
                      <Pencil />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel className="mt-6">
        <PanelHeader title="What each role can do" description="Access is checked on every action, not only hidden from the menu." />
        <dl className="grid sm:grid-cols-2">
          {(Object.keys(ROLE_HELP) as Role[]).map((r, i) => (
            <div key={r} className={`px-5 py-4 ${i % 2 ? 'sm:border-l' : ''} ${i > 1 ? 'border-t' : i === 1 ? 'border-t sm:border-t-0' : ''} border-line-2`}>
              <dt className="text-sm font-medium text-ink">{ROLE_LABEL[r]}</dt>
              <dd className="mt-1 text-[13px] leading-relaxed text-muted">{ROLE_HELP[r]}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      {IS_DEMO && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-line px-5 py-4">
          <div>
            <p className="text-sm font-medium text-ink">Reset demo data</p>
            <p className="text-[13px] text-muted">Restores the sample expenses, stock and users in this browser.</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              if (confirm('Replace all data in this browser with fresh sample data?')) {
                resetDemoData();
                toast('Demo data reset');
              }
            }}
          >
            <RotateCcw />
            Reset data
          </Button>
        </div>
      )}

      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserForm({ user, onClose }: { user: User | null; onClose: () => void }) {
  const me = useUser();
  const toast = useToast();
  const [f, setF] = useState({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? ('warehouse' as Role), active: user?.active ?? true, password: '' });
  const { error, run } = useAction();
  const self = user?.id === me.id;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (run(() => saveUser(me, { id: user?.id, ...f, password: f.password || undefined }))) {
      toast(user ? 'User saved' : `${f.name.trim()} added`);
      onClose();
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={user ? 'Edit user' : 'Add user'}
      description={user ? undefined : 'They sign in with this email and the temporary password you set.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="user-form">{user ? 'Save user' : 'Add user'}</Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-5">
        <Field label="Full name">
          <Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
        </Field>
        <Field label="Email">
          <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        </Field>
        <Field label="Role" hint={self ? 'You cannot change your own role.' : ROLE_HELP[f.role]}>
          <Select value={f.role} disabled={self} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </Select>
        </Field>
        <Field label={user ? 'New password' : 'Temporary password'} hint={user ? 'Leave blank to keep the current password.' : 'At least 8 characters. Share it privately.'}>
          <Input type="text" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required={!user} />
        </Field>
        {!self && <Checkbox label="Active, so they can sign in" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />}
        <ErrorText>{error}</ErrorText>
      </form>
    </Modal>
  );
}
