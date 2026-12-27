import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import IssuesFeed from './pages/IssuesFeed.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MapHomePage from './pages/MapHomePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import RoleLandingPage from './pages/RoleLandingPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>

          <Route element={<AppLayout />}>
            <Route path="/" element={<MapHomePage />} />
            <Route path="/issues" element={<IssuesFeed />} />

            <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
              <Route path="/citizen" element={<RoleLandingPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['ward_admin']} />}>
              <Route path="/ward-admin" element={<RoleLandingPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
              <Route path="/super-admin" element={<RoleLandingPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
