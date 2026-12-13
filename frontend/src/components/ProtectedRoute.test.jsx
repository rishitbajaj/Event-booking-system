import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from './ProtectedRoute';
import { signIn } from '../test/renderWithProviders';

function renderAt(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>login page</div>} />
          <Route path="/" element={<div>home page</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>bookings page</div>} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin" element={<div>admin page</div>} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to login', () => {
    renderAt('/bookings');
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('renders the page for a logged-in user', () => {
    signIn();
    renderAt('/bookings');
    expect(screen.getByText('bookings page')).toBeInTheDocument();
  });

  it('sends non-admins away from admin pages', () => {
    signIn({ id: 'u1', name: 'U', email: 'u@example.com', role: 'user' });
    renderAt('/admin');
    expect(screen.getByText('home page')).toBeInTheDocument();
  });

  it('lets admins into admin pages', () => {
    signIn({ id: 'a1', name: 'A', email: 'a@example.com', role: 'admin' });
    renderAt('/admin');
    expect(screen.getByText('admin page')).toBeInTheDocument();
  });
});
