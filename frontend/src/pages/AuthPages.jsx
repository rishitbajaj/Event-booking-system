import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner, Field, inputClass, primaryButton } from '../components/ui';
import { errorMessage } from '../api/client';

/** Split-screen layout shared by the login and register pages. */
function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-64px)] lg:grid-cols-2">
      <div className="relative hidden flex-col justify-center overflow-hidden p-12 lg:flex">
        <div className="relative max-w-lg animate-rise">
          <h1 className="font-display text-5xl leading-[1.05] font-extrabold tracking-tight text-white">
            Concerts, conferences, matches & shows. <span className="text-gradient">One tap away.</span>
          </h1>
          <p className="mt-5 text-lg text-white/55">Find what’s happening, grab your seats, and manage every booking in one place.</p>
        </div>

        {/* Decorative floating ticket */}
        <div aria-hidden className="relative mt-14 w-80 animate-float">
          <div className="overflow-hidden rounded-3xl bg-white/[0.06] shadow-2xl shadow-fuchsia-900/40 ring-1 ring-white/15 backdrop-blur-xl">
            <div className="relative h-32 bg-gradient-to-br from-fuchsia-600 via-pink-500 to-orange-400 p-5">
              <span className="absolute -right-2 -bottom-5 text-8xl">🎸</span>
              <div className="font-display text-4xl font-extrabold text-white">20</div>
              <div className="text-xs font-bold tracking-[0.2em] text-white">DEC · SAT</div>
            </div>
            <div className="space-y-3 p-5">
              <div className="font-display text-lg font-bold text-white">Neon Nights Live</div>
              <div className="flex items-center justify-between text-xs text-white/50">
                <span>Gate B · Row 12 · Seat 7</span>
                <span className="font-mono">ADMIT 1</span>
              </div>
              <div className="barcode h-8 rounded opacity-70" />
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-rise rounded-3xl bg-white/[0.04] p-8 ring-1 ring-white/10 backdrop-blur-xl">
          <h2 className="font-display text-3xl font-extrabold text-white">{title}</h2>
          <p className="mt-1 text-white/55">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-white/55">{footer}</p>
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
          <Link to="/register" className="font-semibold text-fuchsia-300 hover:underline">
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
          <Link to="/login" className="font-semibold text-fuchsia-300 hover:underline">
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
