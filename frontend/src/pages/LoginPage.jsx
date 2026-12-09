import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/src/context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();

  const { login, isAuthenticated, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSubmitting(true);

    try {
      await login(email.trim(), password);

      toast.success('Welcome to TrustDesk');

      navigate('/', { replace: true });
    } catch (err) {
      const message =
        err.status === 401
          ? 'Invalid email or password.'
          : err.message || 'Unable to sign in. Please try again.';

      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5 relative overflow-hidden">

      <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />

      <div className="relative w-full max-w-5xl grid md:grid-cols-2 overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl">

        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-800 to-slate-950 p-10 text-white">

          <div>
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>

              <span className="text-2xl font-bold tracking-tight">
                TrustDesk
              </span>
            </div>

            <div className="mt-20">
              <div className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
                Support Operations Intelligence
              </div>

              <h1 className="mt-5 text-4xl font-bold leading-tight">
                Reliable support.
                <br />
                Grounded decisions.
                <br />
                Safer operations.
              </h1>

              <p className="mt-6 max-w-sm text-sm leading-7 text-blue-100">
                Bring ticket intelligence, policy-grounded AI,
                human approvals and operational visibility
                together in one workspace.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-blue-200">
            <Activity className="h-4 w-4" />
            AI-powered Support Operations Agent
          </div>
        </div>

        <div className="p-7 sm:p-10 md:p-12 flex flex-col justify-center">

          <div className="md:hidden flex items-center gap-2 mb-9">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <span className="text-xl font-bold text-slate-900">
              TrustDesk
            </span>
          </div>

          <div>
            <div className="text-sm font-semibold text-blue-600">
              SECURE WORKSPACE
            </div>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Sign in
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Enter your credentials to access your operations workspace.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-9 space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Work email
              </label>

              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@trustdesk.local"
                  className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-11 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword
                    ? <EyeOff className="h-4 w-4" />
                    : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in to TrustDesk'
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-slate-100 pt-5 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4" />
              Secure authenticated access
            </div>

            <p className="mt-2 text-[11px] text-slate-400">
              TrustDesk · AI Support Operations Platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}