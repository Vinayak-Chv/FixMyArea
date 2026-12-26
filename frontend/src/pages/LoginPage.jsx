import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiLock, FiLogIn, FiMail } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios.js';
import AuthLayout from '../components/AuthLayout.jsx';
import { getRoleHomePath, useAuth } from '../context/authUtils.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const user = await login(values);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      const data = err?.response?.data;
      if (data?.code === 'EMAIL_NOT_VERIFIED' && data?.email) {
        navigate('/verify-email', { state: { email: data.email } });
        return;
      }
      setServerError(getApiErrorMessage(err, 'Invalid email or password'));
    }
  }

  return (
    <AuthLayout
      title="Sign in to FixMyArea"
      subtitle="Unified civic portal for citizens, ward admins, and super admins"
    >
      {serverError && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="email">
            Email address
          </label>
          <div className="relative">
            <FiMail className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Enter a valid email address',
                },
              })}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-civic-text" htmlFor="password">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-civic-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <FiLock className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('password', { required: 'Password is required' })}
            />
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
        >
          <FiLogIn className="w-4 h-4" />
          <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-civic-secondary">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-civic-primary hover:underline">
          Register as a citizen
        </Link>
      </p>
    </AuthLayout>
  );
}
