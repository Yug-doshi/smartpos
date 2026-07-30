/**
 * Forgot Password Page
 * -------------------------------------------------
 * Simple form to request a password-reset email.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMail, FiArrowLeft, FiSend } from 'react-icons/fi';
import authService from '../../services/authService';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
      toast.success('Reset link sent! Check your inbox.');
    } catch (err) {
      const message = err.response?.data?.message || 'Something went wrong';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden
                    bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900">
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-accent-500/20 rounded-full
                      blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-primary-400/20 rounded-full
                      blur-3xl -translate-x-1/3 translate-y-1/3" />

      <div className="relative w-full max-w-md animate-scale-in">
        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-2xl
                        border border-white/20 dark:border-surface-700 p-8 sm:p-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-xl
                            bg-gradient-primary text-2xl mb-4 shadow-glow">
              📧
            </div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
              {sent ? 'Check Your Email' : 'Forgot Password'}
            </h1>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
              {sent
                ? 'We sent a reset link to your email address.'
                : 'Enter your email and we\'ll send you a reset link.'}
            </p>
          </div>

          {!sent ? (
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
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input pl-10"
                    autoComplete="email"
                  />
                </div>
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
                    <FiSend className="h-5 w-5" />
                    Send Reset Link
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="text-center">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-full
                              bg-accent-100 dark:bg-accent-900/30 mb-4">
                <FiMail className="h-8 w-8 text-accent-600 dark:text-accent-400" />
              </div>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-6">
                Didn't receive the email? Check your spam folder or try again.
              </p>
              <button
                onClick={() => setSent(false)}
                className="btn-outline"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Back to login */}
          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-primary-600
                         dark:text-primary-400 hover:text-primary-700
                         dark:hover:text-primary-300 font-medium transition-colors"
            >
              <FiArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
