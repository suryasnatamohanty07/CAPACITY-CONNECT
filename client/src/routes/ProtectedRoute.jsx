import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/UIPrimitives';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <LoadingState label="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    let justLoggedOut = false;
    try {
      justLoggedOut = sessionStorage.getItem('cc_just_logged_out') === '1';
      if (justLoggedOut) sessionStorage.removeItem('cc_just_logged_out');
    } catch (_) {}
    return <Navigate to={justLoggedOut ? '/' : '/login'} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return children;
}
