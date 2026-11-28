import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { DEMO_USERS } from '../lib/seed';
import { ROLE_LABEL } from '../lib/types';
import { IS_DEMO } from '../lib/mode';
import { LogoMark } from '../components/Logo';
import { Button, ErrorText, Field, Input } from '../components/ui';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-brand-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <svg className="absolute -right-24 -top-24 h-[34rem] w-[34rem] opacity-20" viewBox="0 0 100 100" aria-hidden>
          <g strokeLinecap="round" strokeWidth="7" fill="none">
            <path d="M10 50 L50 27" stroke="#95c23d" />
            <path d="M55 42 L80 28" stroke="#fff" />
            <path d="M35 55 L42 51" stroke="#95c23d" />
            <path d="M62 54 L68 50.5" stroke="#fff" />
            <path d="M44 66 L51 62" stroke="#95c23d" />
            <path d="M52 80 L78 65" stroke="#fff" />
          </g>
        </svg>
        <LogoMark className="relative h-20 w-20" withWordmark={false} />
        <div className="relative">
          <h1 className="font-serif text-4xl font-bold leading-tight text-white">
            Every naira and every bag,
            <br />
            <span className="text-leaf-500">accounted for.</span>
          </h1>
          <p className="mt-4 max-w-md text-brand-100/80">
            Expenses, warehouse stock and reports for Tecniseeds management, in one place.
          </p>
        </div>
        <p className="relative text-xs text-brand-100/50">© {new Date().getFullYear()} Tecniseeds</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <LogoMark className="mx-auto mb-6 h-28 w-28" />
          <h2 className="text-center font-serif text-2xl font-bold text-stone-900">Sign in</h2>
          <p className="mb-6 mt-1 text-center text-sm text-stone-500">Access is limited to authorised staff.</p>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Email">
              <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Password">
              <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="w-full py-2.5">Sign in</Button>
          </form>

          {IS_DEMO && (
            <div className="mt-8 rounded-xl border border-dashed border-leaf-500 bg-leaf-100/50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-leaf-600">Demo accounts (password demo1234)</p>
              <div className="grid gap-1.5">
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setEmail(u.email);
                      setPassword(u.password);
                      setError('');
                    }}
                    className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-left text-sm ring-1 ring-stone-200 hover:ring-brand-600"
                  >
                    <span className="font-medium text-stone-800">{ROLE_LABEL[u.role]}</span>
                    <span className="text-xs text-stone-500">{u.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
