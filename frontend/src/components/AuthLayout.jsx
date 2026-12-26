import { FiMapPin } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-civic-bg text-civic-text flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-civic-primary font-bold text-xl tracking-tight"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-civic-primary text-white">
              <FiMapPin className="w-5 h-5" />
            </span>
            <span>FixMyArea</span>
          </Link>
          <h1 className="mt-4 text-2xl font-semibold text-civic-text">{title}</h1>
          {subtitle && (
            <p className="mt-1.5 text-sm text-civic-secondary">{subtitle}</p>
          )}
        </div>

        <div className="bg-civic-card border border-civic-border rounded-xl shadow-xs p-6 sm:p-8">
          {children}
        </div>
      </div>
    </div>
  );
}
