import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiEye, FiEyeOff, FiLock } from 'react-icons/fi';
import toast from 'react-hot-toast';

import AuthShell from '../../components/auth/AuthShell';
import authService from '../../services/authService';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = useParams();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ password: '', confirmPassword: '' });

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.password || form.password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      await authService.resetPassword(token, form.password);
      toast.success('Password updated. Please sign in again.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Reset link is invalid or expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create a new password"
      subtitle="Choose a secure password for continued access to Smart Cloud POS."
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
            New password
          </span>
          <span className="relative block">
            <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              className="input pl-10 pr-12"
              placeholder="At least 6 characters"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({ ...current, password: event.target.value }))
              }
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

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
            Confirm password
          </span>
          <input
            className="input"
            placeholder="Repeat the new password"
            type={showPassword ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(event) =>
              setForm((current) => ({ ...current, confirmPassword: event.target.value }))
            }
          />
        </label>

        <button className="btn-primary w-full" disabled={submitting} type="submit">
          {submitting ? 'Updating password...' : 'Update password'}
        </button>

        <Link className="btn-outline w-full justify-center" to="/login">
          <FiArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      </form>
    </AuthShell>
  );
}
