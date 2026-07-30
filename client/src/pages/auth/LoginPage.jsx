import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiLock, FiMail } from 'react-icons/fi';
import toast from 'react-hot-toast';

import AuthShell from '../../components/auth/AuthShell';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, loading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.email || !form.password) {
      toast.error('Enter your email and password.');
      return;
    }

    try {
      setSubmitting(true);
      await login(form.email, form.password);
      toast.success('Welcome back.');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <AuthShell
      title="Sign in to your POS workspace"
      subtitle="Access billing, inventory, team operations, reports, and AI analytics from one dashboard."
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
            Email
          </span>
          <span className="relative block">
            <FiMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              className="input pl-10"
              name="email"
              placeholder="owner@smartpos.demo"
              type="email"
              value={form.email}
              onChange={handleChange}
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
            Password
          </span>
          <span className="relative block">
            <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              className="input pl-10 pr-12"
              name="password"
              placeholder="Enter your password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
            />
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 transition hover:text-surface-600 dark:hover:text-surface-200"
              type="button"
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
            </button>
          </span>
        </label>

        <div className="rounded-2xl border border-primary-100 bg-primary-50/80 p-4 text-sm text-primary-700 dark:border-primary-900/40 dark:bg-primary-900/20 dark:text-primary-300">
          Demo users are available after seeding. The default password for sample accounts is
          `password123`.
        </div>

        <div className="flex items-center justify-between text-sm">
          <Link
            className="font-medium text-primary-600 transition hover:text-primary-500 dark:text-primary-400"
            to="/forgot-password"
          >
            Forgot password?
          </Link>
        </div>

        <button className="btn-primary w-full" disabled={submitting} type="submit">
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}
