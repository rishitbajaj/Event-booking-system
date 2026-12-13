import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/15 text-white' : 'text-indigo-100 hover:bg-white/10 hover:text-white'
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
    <header className="sticky top-0 z-40 bg-gradient-to-r from-indigo-700 via-violet-700 to-fuchsia-700 shadow-lg">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-lg">🎟️</span>
          Tixly
        </Link>

        {user && (
          <>
            <div className="hidden items-center gap-1 md:flex">{links}</div>
            <div className="hidden items-center gap-3 md:flex">
              <span className="text-sm text-indigo-100">
                {user.name}
                {isAdmin && <span className="ml-2 rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-amber-900">ADMIN</span>}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/25"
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
