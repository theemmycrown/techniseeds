import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { DEMO_USERS } from '../lib/seed';
import { ROLE_LABEL } from '../lib/types';
import { IS_DEMO } from '../lib/mode';
import { LogoMark, Wordmark } from '../components/Logo';
import { Button, ErrorText, Field, Input, ThemeSwitch } from '../components/ui';

const ROLE_SCOPE: Record<string, string> = {
  md: 'Finances, warehouse and reports',
  admin: 'Users, expenses and reports',
  accountant: 'Expenses and the financial dashboard',
  warehouse: 'Goods in, goods out and stock',
};

/** The logo's diagonal bars, drawn large as the brand panel's backdrop. */
function BarField() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 800" preserveAspectRatio="xMaxYMid slice" aria-hidden>
      <g strokeLinecap="round" fill="none" strokeWidth="42">
        <path d="M300 250 L640 54" stroke="#0a5229" />
        <path d="M470 300 L700 167" stroke="#0e5a2c" />
        <path d="M400 330 L440 307" stroke="#0a5229" />
        <path d="M150 790 L480 600" stroke="#0e5a2c" />
        <path d="M420 760 L700 598" stroke="#0a5229" />
      </g>
    </svg>
  );
}

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.');
    }
  };

  return (
    <div className="flex min-h-full">
      <div className="relative hidden w-[44%] max-w-[620px] overflow-hidden sidebar lg:block">
        <BarField />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <LogoMark className="h-11 w-11" withWordmark={false} />
            <Wordmark className="text-2xl [&>span:first-child]:text-white" />
          </div>
          <div className="max-w-[26rem]">
            <p className="text-[34px] font-extrabold leading-[1.08] tracking-[0.01em] text-white [font-stretch:112%]">Spending, stock and reports for the whole company.</p>
            <p className="mt-5 text-[12px] font-medium leading-relaxed tracking-[0.08em] text-[#d3eedc]/70">
              Accounts records each expense. The warehouse records every delivery in and out. Management sees it all, the same day.
            </p>
          </div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#d3eedc]/45">Tecniseeds Ltd</p>
        </div>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center bg-surface px-5 py-12 sm:px-10">
        <ThemeSwitch className="absolute right-5 top-5" />
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark className="h-10 w-10" withWordmark={false} />
            <Wordmark className="text-[22px]" />
          </div>
          <h1 className="text-[28px] font-extrabold tracking-[0.02em] text-brand-900">Sign in</h1>
          <p className="mt-2 text-[11.5px] font-medium leading-relaxed tracking-[0.08em] text-muted">Use the email and password your administrator gave you.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <Field label="Email">
              <Input className="h-10" type="email" autoComplete="username" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Password">
              <div className="relative">
                <Input className="h-10 pr-10" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-faint hover:text-ink">
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <ErrorText>{error}</ErrorText>
            <Button type="submit" className="h-10 w-full">Sign in</Button>
          </form>

          {IS_DEMO && (
            <div className="mt-10">
              <p className="text-[11px] font-bold tracking-[0.14em] text-ink-2">Try a demo account</p>
              <p className="mt-1 text-[10.5px] font-medium tracking-[0.06em] text-muted">Each role sees a different part of the system.</p>
              <div className="mt-3 divide-y divide-line-2 overflow-hidden rounded-xl border border-line">
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setError('');
                      try {
                        signIn(u.email, u.password);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Sign-in failed.');
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-canvas"
                  >
                    <span>
                      <span className="block text-[12px] font-bold tracking-[0.08em] text-ink">{ROLE_LABEL[u.role]}</span>
                      <span className="mt-0.5 block text-[10.5px] font-medium tracking-[0.05em] text-muted">{ROLE_SCOPE[u.role]}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-[10.5px] font-bold tracking-[0.12em] text-brand-700">Sign in</span>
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
