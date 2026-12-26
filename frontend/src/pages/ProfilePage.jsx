import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FiArrowLeft, FiLock, FiPhone, FiSave, FiShield, FiUser } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios.js';
import AppNavbar from '../components/AppNavbar.jsx';
import { getRoleHomePath, useAuth } from '../context/authUtils.js';

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [profileFeedback, setProfileFeedback] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const profileForm = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user, profileForm]);

  const passwordForm = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
    },
  });

  async function onProfileSubmit(values) {
    setProfileFeedback('');
    setProfileError('');
    try {
      const data = await updateProfile(values);
      setProfileFeedback(data.message || 'Profile updated successfully');
    } catch (err) {
      setProfileError(getApiErrorMessage(err, 'Unable to update profile'));
    }
  }

  async function onPasswordSubmit(values) {
    setPasswordFeedback('');
    setPasswordError('');
    try {
      const data = await changePassword(values);
      setPasswordFeedback(data.message || 'Password changed successfully');
      passwordForm.reset();
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, 'Unable to change password'));
    }
  }

  return (
    <div className="min-h-screen bg-civic-bg text-civic-text">
      <AppNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Link
              to={getRoleHomePath(user?.role)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-civic-primary hover:underline mb-2"
            >
              <FiArrowLeft className="w-4 h-4" />
              <span>Back to workspace</span>
            </Link>
            <h1 className="text-2xl font-semibold text-civic-text">Account & Profile</h1>
            <p className="text-sm text-civic-secondary mt-1">
              Manage your contact details and account security
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-civic-border bg-civic-card text-xs font-medium text-civic-secondary">
            <FiShield className="w-3.5 h-3.5 text-civic-primary" />
            <span>Role: {user?.role}</span>
            {user?.assignedWard && <span>• Ward: {user.assignedWard}</span>}
          </div>
        </div>

        <section className="bg-civic-card border border-civic-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-civic-text mb-1">Profile details</h2>
          <p className="text-sm text-civic-secondary mb-5">{user?.email}</p>

          {profileError && (
            <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
              {profileError}
            </div>
          )}
          {profileFeedback && (
            <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
              {profileFeedback}
            </div>
          )}

          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="name">
                Full name
              </label>
              <div className="relative">
                <FiUser className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="name"
                  type="text"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
                  {...profileForm.register('name', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                  })}
                />
              </div>
              {profileForm.formState.errors.name && (
                <p className="mt-1 text-xs text-civic-secondary">
                  {profileForm.formState.errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-civic-text mb-1.5" htmlFor="phone">
                Phone number
              </label>
              <div className="relative">
                <FiPhone className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
                  {...profileForm.register('phone')}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileForm.formState.isSubmitting}
              className="inline-flex items-center gap-2 py-2 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
            >
              <FiSave className="w-4 h-4" />
              <span>{profileForm.formState.isSubmitting ? 'Saving...' : 'Save changes'}</span>
            </button>
          </form>
        </section>

        <section className="bg-civic-card border border-civic-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-civic-text mb-1">Change password</h2>
          <p className="text-sm text-civic-secondary mb-5">
            Update your password using your current credentials
          </p>

          {passwordError && (
            <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
              {passwordError}
            </div>
          )}
          {passwordFeedback && (
            <div className="mb-4 rounded-lg border border-civic-border bg-civic-bg px-3.5 py-2.5 text-sm text-civic-text">
              {passwordFeedback}
            </div>
          )}

          <form
            onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
            className="space-y-4"
            noValidate
          >
            <div>
              <label
                className="block text-sm font-medium text-civic-text mb-1.5"
                htmlFor="currentPassword"
              >
                Current password
              </label>
              <div className="relative">
                <FiLock className="w-4 h-4 text-civic-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-civic-border bg-civic-card text-civic-text focus:outline-none focus:ring-2 focus:ring-civic-primary/30 focus:border-civic-primary"
                  {...passwordForm.register('currentPassword', {
                    required: 'Current password is required',
                  })}
                />
              </div>
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1 text-xs text-civic-secondary">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label
                className="block text-sm font-medium text-civic-text mb-1.5"
                htmlFor="newPassword"
              >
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
                  {...passwordForm.register('newPassword', {
                    required: 'New password is required',
                    minLength: { value: 6, message: 'Password must be at least 6 characters' },
                  })}
                />
              </div>
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-xs text-civic-secondary">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={passwordForm.formState.isSubmitting}
              className="inline-flex items-center gap-2 py-2 px-4 rounded-lg bg-civic-primary hover:bg-civic-primary-hover text-white text-sm font-medium cursor-pointer disabled:opacity-60 transition-colors"
            >
              <FiLock className="w-4 h-4" />
              <span>
                {passwordForm.formState.isSubmitting ? 'Updating...' : 'Update password'}
              </span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
