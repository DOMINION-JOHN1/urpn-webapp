'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';

export function ChangePasswordForm({ isBuiltInAdmin = false }: { isBuiltInAdmin?: boolean }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (isBuiltInAdmin) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaved(false);

    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/portal/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Could not update password.');
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mono-label !text-[9px] text-gold-300">Security</p>
          <h2 className="mt-1.5 text-[18px] font-semibold text-cream-50">Change password</h2>
          <p className="mt-1 text-[12px] text-cream-400">
            Signed in with a temporary password? Set a personal password of at least 8 characters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPasswords((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs text-cream-400 hover:text-cream-100"
        >
          {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {showPasswords ? 'Hide passwords' : 'Show passwords'}
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="current-password" className="mb-1.5 block text-xs text-cream-300">
            Current password
          </label>
          <input
            id="current-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="field"
            required
            disabled={loading}
          />
        </div>
        <div>
          <label htmlFor="new-password" className="mb-1.5 block text-xs text-cream-300">
            New password
          </label>
          <input
            id="new-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            maxLength={200}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="At least 8 characters"
            className="field"
            required
            disabled={loading}
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="mb-1.5 block text-xs text-cream-300">
            Confirm new password
          </label>
          <input
            id="confirm-password"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={8}
            maxLength={200}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter new password"
            className="field"
            required
            disabled={loading}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-3 py-2.5 text-xs text-red-200">
          {error}
        </p>
      )}
      {saved && !error && (
        <p role="status" className="mt-4 flex items-center gap-2 text-xs text-emerald-400">
          <Check className="h-4 w-4" aria-hidden="true" />
          Password updated.
        </p>
      )}

      <div className="mt-6 flex justify-end border-t border-line-soft pt-5">
        <button type="submit" disabled={loading} className="btn btn-secondary w-full sm:w-auto">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          )}
          Update password
        </button>
      </div>
    </form>
  );
}
