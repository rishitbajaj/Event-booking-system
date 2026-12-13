import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage, RegisterPage } from './AuthPages';
import { authApi } from '../api';
import { TOKEN_KEY } from '../api/client';
import { renderWithProviders } from '../test/renderWithProviders';

vi.mock('../api', () => ({ authApi: { login: vi.fn(), register: vi.fn() } }));

const session = { token: 'jwt-123', user: { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'user' } };

async function fillLogin() {
  await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'secret123');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
}

describe('LoginPage', () => {
  beforeEach(() => vi.resetAllMocks());

  it('logs in, stores the token and goes to the dashboard', async () => {
    authApi.login.mockResolvedValue(session);
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', routes: ['/'] });

    await fillLogin();

    expect(authApi.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('at /')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-123');
  });

  it('shows the API error for bad credentials', async () => {
    authApi.login.mockRejectedValue({ response: { data: { error: 'Invalid email or password' } } });
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await fillLogin();

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});

describe('RegisterPage', () => {
  beforeEach(() => vi.resetAllMocks());

  async function fillRegister() {
    await userEvent.type(screen.getByLabelText('Full name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  }

  it('registers and signs the user in', async () => {
    authApi.register.mockResolvedValue(session);
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', routes: ['/'] });

    await fillRegister();

    expect(authApi.register).toHaveBeenCalledWith({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });
    expect(await screen.findByText('at /')).toBeInTheDocument();
  });

  it('shows a duplicate-email error', async () => {
    authApi.register.mockRejectedValue({ response: { data: { error: 'This email is already registered' } } });
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' });

    await fillRegister();

    expect(await screen.findByRole('alert')).toHaveTextContent('already registered');
  });
});
