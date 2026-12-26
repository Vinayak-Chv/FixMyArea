import { FiCheckCircle, FiShield, FiUser } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import AppNavbar from '../components/AppNavbar.jsx';
import { useAuth } from '../context/authUtils.js';

const ROLE_COPY = {
  citizen: {
    title: 'Citizen Portal',
    description:
      'Authenticated as a citizen. Civic map and complaint submission modules will be added in upcoming slices.',
  },
  ward_admin: {
    title: 'Ward Admin Portal',
    description:
      'Authenticated as a ward administrator. Ward complaint queue and resolution tools will be added in upcoming slices.',
  },
  super_admin: {
    title: 'Super Admin Portal',
    description:
      'Authenticated as a super administrator. System-wide analytics, escalations, and ward management will be added in upcoming slices.',
  },
};

export default function RoleLandingPage() {
  const { user } = useAuth();
  const copy = ROLE_COPY[user?.role] || ROLE_COPY.citizen;

  return (
    <div className="min-h-screen bg-civic-bg text-civic-text">
      <AppNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-civic-card border border-civic-border rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-civic-primary mb-2">
                <FiCheckCircle className="w-4 h-4" />
                <span>Slice 1 Auth Active</span>
              </div>
              <h1 className="text-2xl font-semibold text-civic-text">{copy.title}</h1>
              <p className="mt-2 text-sm text-civic-secondary">{copy.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-civic-border text-sm">
            <div className="rounded-lg bg-civic-bg border border-civic-border p-3.5">
              <div className="text-xs text-civic-secondary mb-1">Signed in as</div>
              <div className="font-medium text-civic-text">{user?.name}</div>
              <div className="text-xs text-civic-secondary mt-0.5">{user?.email}</div>
            </div>

            <div className="rounded-lg bg-civic-bg border border-civic-border p-3.5">
              <div className="text-xs text-civic-secondary mb-1">Access & Assignment</div>
              <div className="inline-flex items-center gap-1.5 font-medium text-civic-text">
                <FiShield className="w-4 h-4 text-civic-primary" />
                <span>{user?.role}</span>
              </div>
              {user?.assignedWard && (
                <div className="text-xs text-civic-secondary mt-0.5">
                  Assigned Ward: {user.assignedWard}
                </div>
              )}
            </div>
          </div>

          <div>
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 py-2 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium transition-colors"
            >
              <FiUser className="w-4 h-4" />
              <span>Manage profile & password</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
