import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiLock, FiMail, FiPhone, FiUser, FiUserPlus } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios.js';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/authUtils.js';

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', email: '', phone: '', password: '' },
  });

  async function onSubmit(values) {
    setServerError('');
    try {
      const data = await registerUser(values);
      navigate('/verify-email', {
        state: { email: data.email || values.email, infoMessage: data.message },
      });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to register. Please try again.'));
    }
  }

  return (
    <AuthLayout
      title="Create your citizen account"
      subtitle="Verify your email with a 6-digit OTP to get started"
    >
      {serverError && (
        <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="name">
            Full name
          </label>
          <div className="relative">
            <FiUser className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('name', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' },
              })}
            />
          </div>
          {errors.name && (
            <p className="mt-1 text-xs text-civic-secondary">{errors.name.message}</p>
          )}
        </div>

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
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="phone">
            Phone number <span className="text-civic-secondary font-normal">(optional)</span>
          </label>
          <div className="relative">
            <FiPhone className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('phone')}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <FiLock className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' },
              })}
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
          <FiUserPlus className="w-4 h-4" />
          <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-civic-secondary">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-civic-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
