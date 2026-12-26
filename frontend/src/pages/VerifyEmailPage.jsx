import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiCheckCircle, FiKey, FiMail } from 'react-icons/fi';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios.js';
import AuthLayout from '../components/AuthLayout.jsx';
import { getRoleHomePath, useAuth } from '../context/authUtils.js';

export default function VerifyEmailPage() {
  const { verifyEmail } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const prefilledEmail = location.state?.email || '';
  const infoMessage = location.state?.infoMessage || '';
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { email: prefilledEmail, otp: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const data = await verifyEmail(values);
      if (data.user) {
        navigate(getRoleHomePath(data.user.role), { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Verification failed. Check your OTP and try again.'));
    }
  }

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit OTP logged in the backend console"
    >
      {infoMessage && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {infoMessage}
        </div>
      )}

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
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="otp">
            6-digit OTP
          </label>
          <div className="relative">
            <FiKey className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              className="w-full pl-9 pr-3 py-2 text-sm tracking-widest rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('otp', {
                required: 'OTP is required',
                pattern: {
                  value: /^\d{6}$/,
                  message: 'OTP must be a 6-digit number',
                },
              })}
            />
          </div>
          {errors.otp && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.otp.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
        >
          <FiCheckCircle className="w-4 h-4" />
          <span>{isSubmitting ? 'Verifying...' : 'Verify email'}</span>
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
