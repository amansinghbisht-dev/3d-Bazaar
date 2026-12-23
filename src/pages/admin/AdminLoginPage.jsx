import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { isAdminAuthenticated, loginAdmin } from '../../services/adminAuth.js';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAdminAuthenticated()) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid admin email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await loginAdmin(trimmedEmail, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[var(--bg)] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-base">
              K
            </span>
            <span>
              KARTLINE<span className="text-[var(--accent)]">.in</span>
            </span>
          </Link>
          <p className="mt-2 text-sm text-[var(--muted)]">Store Administration & GST Reporting</p>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[var(--nav-bg)] text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold">Admin Sign In</h1>
              <p className="text-xs text-[var(--muted)]">Authorized personnel only</p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kartline.in"
                disabled={loading}
                className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  disabled={loading}
                  className="w-full rounded-md border border-[var(--border)] bg-white px-3 py-2.5 pr-10 text-sm focus:border-[var(--accent)] focus:outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] font-semibold text-sm py-2.5 px-4 btn-tactile disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Verifying...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted)]">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[var(--text)] font-medium">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Storefront
            </Link>
            <span>Role: Admin</span>
          </div>
        </div>
      </div>
    </div>
  );
}
