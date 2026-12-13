import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api';
import client, { TOKEN_KEY } from '../api/client';

const USER_KEY = 'tixly.user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

/** Holds the logged-in user + JWT and persists them in localStorage. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (localStorage.getItem(TOKEN_KEY) ? readStoredUser() : null));

  const persist = useCallback(({ token, user: profile }) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    setUser(profile);
    return profile;
  }, []);

  const login = useCallback((credentials) => authApi.login(credentials).then(persist), [persist]);
  const register = useCallback((details) => authApi.register(details).then(persist), [persist]);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // If any API call reports an invalid/expired session, drop it so the router sends the user to /login.
  useEffect(() => {
    const id = client.interceptors.response.use(undefined, (err) => {
      const isAuthCall = err.config?.url?.startsWith('/auth/');
      if (err.response?.status === 401 && !isAuthCall) logout();
      return Promise.reject(err);
    });
    return () => client.interceptors.response.eject(id);
  }, [logout]);

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
