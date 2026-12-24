import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider } from './context/LanguageContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import ProtectedRoute from './routes/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import VerifyCertificatePage from './pages/VerifyCertificatePage';
import VerifyCredentialPage from './pages/VerifyCredentialPage';
import PublicPortfolioPage from './pages/PublicPortfolioPage';
import TraineeDashboard from './dashboards/trainee/TraineeDashboard';
import TrainerDashboard from './dashboards/trainer/TrainerDashboard';
import AdminDashboard from './dashboards/admin/AdminDashboard';

export default function App() {
  return (
    <LanguageProvider>
      <AccessibilityProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/verify" element={<VerifyCertificatePage />} />
                <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
                <Route path="/credential" element={<VerifyCredentialPage />} />
                <Route path="/credential/:credentialId" element={<VerifyCredentialPage />} />
                <Route path="/portfolio/:id" element={<PublicPortfolioPage />} />

              {/* Role-protected dashboards */}
              <Route
                path="/trainee/*"
                element={
                  <ProtectedRoute allowedRoles={['trainee']}>
                    <TraineeDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/trainer/*"
                element={
                  <ProtectedRoute allowedRoles={['trainer']}>
                    <TrainerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </AccessibilityProvider>
    </LanguageProvider>
  );
}
