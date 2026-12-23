
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import api, { type AuthSession } from '../services/api';

interface AuthContextValue {
  session: AuthSession | null;
  loading: boolean;
  login: (organizationSlug: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const stored = localStorage.getItem('auth');
      return stored ? (JSON.parse(stored) as AuthSession) : null;
    } catch {
      localStorage.removeItem('auth');
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      if (!session?.token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        const updated = { ...session, user: response.data.data.user };
        setSession(updated);
        localStorage.setItem('auth', JSON.stringify(updated));
      } catch {
        localStorage.removeItem('auth');
        setSession(null);
      } finally {
        setLoading(false);
      }
    }

    void restoreSession();
    // Restore only once when the provider mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(
    organizationSlug: string,
    email: string,
    password: string,
  ) {
    const response = await api.post('/auth/login', {
      organizationSlug,
      email,
      password,
    });

    const authSession = response.data.data as AuthSession;
    localStorage.setItem('auth', JSON.stringify(authSession));
    setSession(authSession);
  }

  function logout() {
    localStorage.removeItem('auth');
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
