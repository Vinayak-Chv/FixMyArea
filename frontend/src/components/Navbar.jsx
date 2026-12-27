import { useState } from 'react';
import {
  FiLogIn,
  FiLogOut,
  FiMapPin,
  FiMenu,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authUtils.js';
import { NAV_ITEMS } from './navItems.js';

const ROLE_LABELS = {
  citizen: 'Citizen',
  ward_admin: 'Ward Admin',
  super_admin: 'Super Admin',
};

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.authOnly && !isAuthenticated) return false;
    if (item.roles && (!user || !item.roles.includes(user.role))) return false;
    return true;
  });

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="bg-civic-primary text-white border-b border-blue-800 shadow-xs sticky top-0 z-[1100]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 font-bold text-base sm:text-lg text-white tracking-tight"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 text-white">
              <FiMapPin className="w-4 h-4" />
            </span>
            <span>FixMyArea</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5" aria-label="Main navigation">
            {visibleItems.map((item) =>
              item.comingSoon ? (
                <span
                  key={item.to}
                  aria-disabled="true"
                  title="Coming soon"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white/75 cursor-not-allowed select-none"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/15 text-white">
                    Soon
                  </span>
                </span>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-white text-civic-primary'
                        : 'text-white/90 hover:bg-white/15 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-medium transition-colors"
              >
                <FiUser className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-36 truncate">{user?.name}</span>
                <span className="px-1.5 py-0.5 rounded bg-white text-civic-primary text-[11px] font-semibold">
                  {ROLE_LABELS[user?.role] || user?.role}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/30 hover:bg-white/15 text-white text-sm font-medium cursor-pointer transition-colors"
              >
                <FiLogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-civic-primary hover:bg-blue-50 text-sm font-semibold transition-colors"
            >
              <FiLogIn className="w-4 h-4" />
              <span>Login</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-white hover:bg-white/15 cursor-pointer"
        >
          {mobileOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-blue-800 bg-civic-primary px-4 py-3 space-y-2">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {visibleItems.map((item) =>
              item.comingSoon ? (
                <span
                  key={item.to}
                  aria-disabled="true"
                  className="inline-flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-white/75 cursor-not-allowed"
                >
                  <span>{item.label}</span>
                  <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/15 text-white">
                    Soon
                  </span>
                </span>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-white text-civic-primary' : 'text-white hover:bg-white/15'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="pt-2 border-t border-blue-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-between px-3 py-2 rounded-lg bg-white/15 text-white text-sm font-medium"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <FiUser className="w-4 h-4 shrink-0" />
                    <span className="truncate">{user?.name}</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white text-civic-primary text-[11px] font-semibold">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/30 text-white text-sm font-medium cursor-pointer"
                >
                  <FiLogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white text-civic-primary text-sm font-semibold"
              >
                <FiLogIn className="w-4 h-4" />
                <span>Login</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
