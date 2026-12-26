import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiMail, FiSend } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/axios.js';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    setSuccessMessage('');
    try {
      const { data } = await api.post('/auth/forgot-password', values);
      setSubmittedEmail(values.email);
      setSuccessMessage(data.message);
    } catch (err) {
      setServerError(getApiErrorMessage(err));
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Request a password reset token (logged in the server console in dev)"
    >
      {serverError && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {serverError}
        </div>
      )}

      {successMessage && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text space-y-2">
          <p>{successMessage}</p>
          <Link
            to="/reset-password"
            state={{ email: submittedEmail }}
            className="inline-block font-medium text-civic-primary hover:underline"
          >
            Continue to reset password →
          </Link>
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

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
        >
          <FiSend className="w-4 h-4" />
          <span>{isSubmitting ? 'Sending...' : 'Request reset token'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-civic-secondary">
        Remembered your password?{' '}
        <Link to="/login" className="font-medium text-civic-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
