import { createContext, useContext, useState, type ReactNode } from 'react';
import { authenticate, useDb } from './store';
import type { User } from './types';

interface AuthCtx {
  user: User | null;
  signIn: (email: string, password: string) => void;
  signOut: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);
const KEY = 'tecniseeds:session';

function readSession(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [userId, setUserId] = useState<string | null>(readSession);
  // Re-read the user on every render, so a role change or deactivation applies at once.
  const user = db.users.find((u) => u.id === userId && u.active) ?? null;

  const signIn = (email: string, password: string) => {
    const u = authenticate(email, password);
    try {
      sessionStorage.setItem(KEY, u.id);
    } catch {
      /* ignore */
    }
    setUserId(u.id);
  };
  const signOut = () => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setUserId(null);
  };
  return <Ctx.Provider value={{ user, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}

/** For pages that only render for a signed-in user. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Not signed in');
  return user;
}
