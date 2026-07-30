/**
 * Login Page
 * -------------------------------------------------
 * Full-screen login form with gradient background,
 * glassmorphism card, email/password fields, and
 * links to forgot-password flow.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff, FiLogIn } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/', { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid credentials';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden
                    bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
      {/* Decorative blobs */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-accent-500/20 rounded-full
                      blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary-400/20 rounded-full
                      blur-3xl translate-x-1/2 translate-y-1/2" />

      {/* Login card */}
      <div className="relative w-full max-w-md animate-scale-in">
        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-2xl
                        border border-white/20 dark:border-surface-700 p-8 sm:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-xl
                            bg-gradient-primary text-2xl mb-4 shadow-glow">
              🏪
            </div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
              Welcome Back
            </h1>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
              Sign in to Smart Cloud POS
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5
                                   text-surface-400" />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="input pl-10"
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5
                                   text-surface-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="input pl-10 pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5
                             text-surface-400 hover:text-surface-600
                             dark:hover:text-surface-300 transition-colors"
                >
                  {showPassword ? (
                    <FiEyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <FiEye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Forgot password link */}
            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-sm text-primary-600 dark:text-primary-400
                           hover:text-primary-700 dark:hover:text-primary-300
                           font-medium transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-base"
            >
              {loading ? (
                <div className="h-5 w-5 rounded-full border-2 border-white/30
                                border-t-white animate-spin" />
              ) : (
                <>
                  <FiLogIn className="h-5 w-5" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Theme toggle */}
        <div className="text-center mt-6">
          <button
            onClick={toggleTheme}
            className="text-sm text-white/70 hover:text-white transition-colors"
          >
            {theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
          </button>
        </div>
      </div>
    </div>
  );
}
