import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, Field, inputClass, primaryButton } from '../components/ui';
import { errorMessage } from '../api/client';

/** Split-screen layout shared by the login and register pages. */
function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-64px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <div className="relative max-w-md">
          <div className="text-6xl">🎟️</div>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight">Concerts, conferences, matches & shows — one tap away.</h1>
          <p className="mt-4 text-lg text-indigo-100">Find what’s happening, grab your seats, and manage every booking in one place.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h2 className="text-3xl font-extrabold text-slate-900">{title}</h2>
          <p className="mt-1 text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </div>
    </div>
  );
}

/** Shared submit handling: calls `action`, shows errors, redirects on success. */
function useAuthForm(action) {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (values) => {
    setBusy(true);
    setError('');
    try {
      await action(values);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };
  return { error, busy, submit };
}

export function LoginPage() {
  const { user, login } = useAuth();
  const [values, setValues] = useState({ email: '', password: '' });
  const { error, busy, submit } = useAuthForm(login);
  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to book your next experience."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(values); }}>
        <Field label="Email">
          <input type="email" required autoComplete="email" value={values.email} onChange={set('email')} className={inputClass} />
        </Field>
        <Field label="Password">
          <input type="password" required autoComplete="current-password" value={values.password} onChange={set('password')} className={inputClass} />
        </Field>
        <ErrorBanner>{error}</ErrorBanner>
        <button type="submit" disabled={busy} className={`${primaryButton} w-full py-3`}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const { error, busy, submit } = useAuthForm(register);
  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(values); }}>
        <Field label="Full name">
          <input required autoComplete="name" value={values.name} onChange={set('name')} className={inputClass} />
        </Field>
        <Field label="Email">
          <input type="email" required autoComplete="email" value={values.email} onChange={set('email')} className={inputClass} />
        </Field>
        <Field label="Password" hint="At least 6 characters">
          <input type="password" required minLength={6} autoComplete="new-password" value={values.password} onChange={set('password')} className={inputClass} />
        </Field>
        <ErrorBanner>{error}</ErrorBanner>
        <button type="submit" disabled={busy} className={`${primaryButton} w-full py-3`}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
    </AuthLayout>
  );
}
