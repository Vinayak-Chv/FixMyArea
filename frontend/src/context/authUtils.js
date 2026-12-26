import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

export function getRoleHomePath(role) {
  switch (role) {
    case 'ward_admin':
      return '/ward-admin';
    case 'super_admin':
      return '/super-admin';
    case 'citizen':
    default:
      return '/citizen';
  }
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
