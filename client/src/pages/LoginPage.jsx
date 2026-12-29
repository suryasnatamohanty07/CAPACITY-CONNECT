import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { BrandLogo, BookMotif, BulbMotif } from '../components/BrandElements';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password, rememberMe);
      try { sessionStorage.removeItem('cc_just_logged_out'); } catch (_) {}
      toast.success(`Welcome back, ${user.fullName}!`);
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid credentials.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left visual panel matching landing page aesthetic */}
      <div className="bg-chalk-grid relative hidden flex-col justify-between p-10 text-white lg:col-span-5 lg:flex">
        <Link to="/">
          <BrandLogo light />
        </Link>
        <div className="relative z-10 my-auto">
          <div className="mb-6 flex items-center gap-4">
            <BookMotif className="w-16 -rotate-6" />
            <BulbMotif className="w-14 rotate-6" />
          </div>
          <h1 className="font-display-bold text-4xl uppercase leading-tight text-white">
            Welcome Back To
            <span className="block text-[#fff1ce]">Capacity Connect</span>
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
            Access your personalized learning resources, MCQ assessments, trainer competency analytics, and verified certifications.
          </p>
          <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5ee3b4]">
              <ShieldCheck className="h-4 w-4" /> Quick Demo Credentials
            </p>
            <div className="mt-3 space-y-2 text-xs">
              <button
                type="button"
                onClick={() => fillDemo('admin@capacityconnect.io', 'Admin@123456')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left hover:bg-[#f58a1f]/30"
              >
                <span className="font-bold text-white">Admin</span>
                <span className="text-slate-300">admin@capacityconnect.io</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('ananya.sharma@capacityconnect.io', 'Password@123')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left hover:bg-[#3aa17e]/30"
              >
                <span className="font-bold text-white">Trainer</span>
                <span className="text-slate-300">ananya.sharma@capacityconnect.io</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('aarav.mehta@learner.io', 'Password@123')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left hover:bg-[#4f8fc9]/30"
              >
                <span className="font-bold text-white">Trainee</span>
                <span className="text-slate-300">aarav.mehta@learner.io</span>
              </button>
            </div>
          </div>
        </div>
        <p className="text-xs text-slate-400">Protected by JWT authentication & bcrypt password hashing.</p>
      </div>

      {/* Right form panel */}
      <div className="bg-cream-grid flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md rounded-3xl border border-[#1d1e1b]/10 bg-white p-8 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <Link
              to="/"
              onClick={() => { try { sessionStorage.removeItem('cc_just_logged_out'); } catch (_) {} }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#1d1e1b]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>
            <div className="lg:hidden">
              <Link to="/">
                <BrandLogo light={false} />
              </Link>
            </div>
          </div>
          <h2 className="text-2xl font-extrabold text-[#1d1e1b]">Sign in to your account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your registered email and password to continue.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="dash-label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@organization.com"
                className="dash-input"
                required
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="dash-input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Remember me on this device
            </label>

            <button type="submit" disabled={submitting} className="btn-orange w-full">
              {submitting ? 'Signing in...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to Capacity Connect?{' '}
            <Link to="/register" className="font-bold text-[#2f9e73] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
