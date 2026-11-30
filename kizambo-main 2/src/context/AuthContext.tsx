import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { verifyLicense, type LicensePayload } from '@/lib/license';
import { LICENSE_PUBLIC_KEY } from '@/config/license';

interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  license: { payload: LicensePayload; daysLeft: number } | null;
  loading: boolean;
  activate: (code: string) => Promise<{ error: string | null }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const LICENSE_KEY = 'kizambo_license';
const SEEN_KEY = 'kizambo_last_seen';

type Checked = { error: string | null; license: AuthContextValue['license'] };

/** Vérifie la signature, la date d'expiration et un éventuel recul d'horloge. */
async function check(code: string): Promise<Checked> {
  const now = new Date();
  const seen = Number(localStorage.getItem(SEEN_KEY) || 0);
  if (seen && now.getTime() < seen - 86400000) {
    return { error: "L'horloge du téléphone semble modifiée. Remettez la date correcte.", license: null };
  }
  const res = await verifyLicense(code, LICENSE_PUBLIC_KEY, now);
  if (!res.ok) return { error: res.reason, license: null };
  localStorage.setItem(SEEN_KEY, String(Math.max(seen, now.getTime())));
  return { error: null, license: { payload: res.payload, daysLeft: res.daysLeft } };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [license, setLicense] = useState<AuthContextValue['license']>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(LICENSE_KEY);
    if (!stored) {
      setLoading(false);
      return;
    }
    check(stored).then((r) => {
      if (r.license) setLicense(r.license);
      setLoading(false);
    });
  }, []);

  async function activate(code: string) {
    const r = await check(code.trim());
    if (r.license) {
      localStorage.setItem(LICENSE_KEY, code.trim());
      setLicense(r.license);
    }
    return { error: r.error };
  }

  function signOut() {
    localStorage.removeItem(LICENSE_KEY);
    setLicense(null);
  }

  const user = license ? { id: 'licence', email: license.payload.n } : null;
  return (
    <AuthContext.Provider value={{ user, license, loading, activate, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
