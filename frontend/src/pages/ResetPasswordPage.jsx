import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiCheck, FiKey, FiLock, FiMail } from 'react-icons/fi';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefilledEmail = location.state?.email || '';

  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: prefilledEmail, token: '', newPassword: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    setSuccessMessage('');
    try {
      const { data } = await api.post('/auth/reset-password', values);
      setSuccessMessage(data.message);
      setTimeout(() => navigate('/login', { replace: true }), 1200);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to reset password.'));
    }
  }

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter the reset token from the server console and choose a new password"
    >
      {serverError && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {serverError}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {successMessage}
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
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="token">
            Reset token
          </label>
          <div className="relative">
            <FiKey className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="token"
              type="text"
              placeholder="Paste token from server console"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('token', { required: 'Reset token is required' })}
            />
          </div>
          {errors.token && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.token.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="newPassword">
            New password
          </label>
          <div className="relative">
            <FiLock className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('newPassword', {
                required: 'New password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' },
              })}
            />
          </div>
          {errors.newPassword && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.newPassword.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
        >
          <FiCheck className="w-4 h-4" />
          <span>{isSubmitting ? 'Resetting...' : 'Reset password'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-civic-secondary">
        Back to{' '}
        <Link to="/login" className="font-medium text-civic-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
