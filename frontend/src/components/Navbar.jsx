import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-white ring-1 ring-white/15' : 'text-white/60 hover:bg-white/5 hover:text-white'
  }`;

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = user && (
    <>
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        Events
      </NavLink>
      <NavLink to="/bookings" className={linkClass} onClick={() => setOpen(false)}>
        My Bookings
      </NavLink>
      {isAdmin && (
        <NavLink to="/admin" className={linkClass} onClick={() => setOpen(false)}>
          Manage Events
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/70 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-orange-400 text-lg shadow-lg shadow-fuchsia-500/30">🎟️</span>
          Tixly
        </Link>

        {user && (
          <>
            <div className="hidden items-center gap-1 md:flex">{links}</div>
            <div className="hidden items-center gap-3 md:flex">
              <span className="text-sm text-white/70">
                {user.name}
                {isAdmin && <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-amber-900">ADMIN</span>}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
              >
                Log out
              </button>
            </div>
            <button
              type="button"
              className="rounded-lg p-2 text-white md:hidden"
              aria-label="Toggle menu"
              onClick={() => setOpen((o) => !o)}
            >
              ☰
            </button>
          </>
        )}
      </nav>
      {user && open && (
        <div className="flex flex-col gap-1 border-t border-white/10 px-4 pb-4 md:hidden">
          {links}
          <button type="button" onClick={handleLogout} className="mt-2 rounded-lg bg-white/15 px-3 py-2 text-left text-sm font-semibold text-white">
            Log out ({user.name})
          </button>
        </div>
      )}
    </header>
  );
}
