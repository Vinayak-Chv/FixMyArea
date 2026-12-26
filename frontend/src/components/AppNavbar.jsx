import { FiLogOut, FiMapPin, FiUser } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/authUtils.js';

export default function AppNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="bg-civic-card border-b border-civic-border">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to={getRoleHomePath(user?.role)}
          className="inline-flex items-center gap-2 font-bold text-lg text-civic-text"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-civic-primary text-white">
            <FiMapPin className="w-4 h-4" />
          </span>
          <span>FixMyArea</span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-4">
          <Link
            to="/profile"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-civic-secondary hover:text-civic-text px-2.5 py-1.5 rounded-lg border border-civic-border bg-civic-bg"
          >
            <FiUser className="w-4 h-4" />
            <span className="hidden sm:inline">{user?.name || 'Profile'}</span>
            <span className="sm:hidden">Profile</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-civic-primary hover:bg-civic-primary-hover px-3.5 py-1.5 rounded-lg cursor-pointer transition-colors"
          >
            <FiLogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
