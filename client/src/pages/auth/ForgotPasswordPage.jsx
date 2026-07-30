import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiMail } from 'react-icons/fi';
import toast from 'react-hot-toast';

import AuthShell from '../../components/auth/AuthShell';
import authService from '../../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email) {
      toast.error('Enter the email address linked to the account.');
      return;
    }

    try {
      setSubmitting(true);
      await authService.forgotPassword(email);
      setSubmitted(true);
      toast.success('Reset instructions sent.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset access"
      subtitle="We will email a secure reset link so your team can recover access without admin intervention."
    >
      {submitted ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-accent-200 bg-accent-50 p-4 text-sm text-accent-700 dark:border-accent-900/40 dark:bg-accent-900/20 dark:text-accent-300">
            A reset link has been sent to <strong>{email}</strong>. If the mailbox exists, the link
            will be valid for a limited time.
          </div>
          <Link className="btn-outline w-full justify-center" to="/login">
            <FiArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </div>
      ) : (
        <form className="space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-surface-700 dark:text-surface-300">
              Work email
            </span>
            <span className="relative block">
              <FiMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                className="input pl-10"
                placeholder="owner@smartpos.demo"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </span>
          </label>

          <button className="btn-primary w-full" disabled={submitting} type="submit">
            {submitting ? 'Sending reset link...' : 'Send reset link'}
          </button>

          <Link className="btn-outline w-full justify-center" to="/login">
            <FiArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </form>
      )}
    </AuthShell>
  );
}
