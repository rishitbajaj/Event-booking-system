import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { TOKEN_KEY } from '../api/client';

/** Stores a fake session the same way AuthProvider persists it. */
export function signIn(user = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'user' }) {
  localStorage.setItem(TOKEN_KEY, 'fake-token');
  localStorage.setItem('tixly.user', JSON.stringify(user));
  return user;
}

/** Renders `ui` at `route` inside all app providers; `routes` adds marker pages to observe redirects. */
export function renderWithProviders(ui, { route = '/', path = '/', routes = [] } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path={path} element={ui} />
              {routes.map((p) => (
                <Route key={p} path={p} element={<div>at {p}</div>} />
              ))}
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
