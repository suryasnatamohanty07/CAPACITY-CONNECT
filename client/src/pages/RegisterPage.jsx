import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, GraduationCap, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { BrandLogo } from '../components/BrandElements';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'trainee',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await register(form);
      setSuccessMsg(data.message);
      toast.success('Registration submitted for admin approval!');
    } catch (err) {
      const msg = getErrorMessage(err, 'Registration failed.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-cream-grid flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#1d1e1b]/10 bg-white shadow-card">
        <div className="bg-chalk-grid px-8 py-6 text-white">
          <Link to="/">
            <BrandLogo light />
          </Link>
          <h1 className="font-display-bold mt-4 text-2xl uppercase">Create Your Account</h1>
          <p className="mt-1 text-sm text-slate-300">
            Join as a Trainee or Trainer. Admin accounts are provisioned securely by organization administrators.
          </p>
        </div>

        <div className="p-8">
          {successMsg ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#3aa17e]" />
              <h2 className="mt-3 text-lg font-extrabold text-slate-900">Registration Received!</h2>
              <p className="mt-2 text-sm text-slate-600">{successMsg}</p>
              <Link to="/login" className="btn-emerald mt-5">
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {error}
                </div>
              )}

              {/* Role selector */}
              <div>
                <span className="dash-label">Select Your Role</span>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'trainee', label: 'Trainee', sub: 'Enroll, learn & get certified', icon: Users },
                    { value: 'trainer', label: 'Trainer', sub: 'Teach courses & evaluate', icon: GraduationCap },
                  ].map((r) => {
                    const Icon = r.icon;
                    const active = form.role === r.value;
                    return (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, role: r.value }))}
                        className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                          active
                            ? 'border-[#3aa17e] bg-emerald-50/70'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <Icon className={`mt-0.5 h-5 w-5 ${active ? 'text-[#2f9e73]' : 'text-slate-400'}`} />
                        <div>
                          <p className="text-sm font-bold text-slate-900">{r.label}</p>
                          <p className="text-xs text-slate-500">{r.sub}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="dash-label">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={handleChange('fullName')}
                    placeholder="e.g. Aarav Mehta"
                    className="dash-input"
                  />
                </div>
                <div>
                  <label className="dash-label">Phone Number</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={handleChange('phone')}
                    placeholder="+91 98000 00000"
                    className="dash-input"
                  />
                </div>
              </div>

              <div>
                <label className="dash-label">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="you@organization.com"
                  className="dash-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="dash-label">Password (min 8 chars)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={form.password}
                      onChange={handleChange('password')}
                      placeholder="Create password"
                      className="dash-input pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="dash-label">Confirm Password</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={handleChange('confirmPassword')}
                    placeholder="Confirm password"
                    className="dash-input"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-orange mt-2 w-full">
                {submitting ? 'Submitting...' : 'Create Account'}
              </button>

              <p className="text-center text-sm text-slate-600">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-[#2f9e73] hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
