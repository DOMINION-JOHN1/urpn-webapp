'use client';

import React, { useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, Loader2, RefreshCw } from 'lucide-react';

function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 8; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function AdminPasswordResetControl({
  userId,
  userEmail,
}: {
  userId: string;
  userEmail: string;
}) {
  const [open, setOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSavedMessage(null);

    if (newPassword.length < 4) {
      setError('Enter at least 4 characters (8+ recommended).');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/portal/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, newPassword }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Could not reset password.');
      }
      setSavedMessage(`Password updated for ${userEmail}.`);
      setNewPassword('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  if (userId === 'usr_admin') return null;

  return (
    <div className="pt-2">
      {!open ? (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setError(null);
              setSavedMessage(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas/70 px-3 py-1.5 text-xs font-medium text-cream-200 transition-colors hover:border-accent hover:text-cream-50"
          >
            <KeyRound className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
            Reset Password
          </button>
          {savedMessage && (
            <p className="flex items-center gap-1.5 text-[11px] text-emerald-400" role="status">
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {savedMessage}
            </p>
          )}
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="space-y-2.5 rounded-xl border border-line bg-canvas/70 p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-gold-300">
              Set new password
            </span>
            <button
              type="button"
              onClick={() => setNewPassword(generateTemporaryPassword())}
              className="inline-flex items-center gap-1 text-[10.5px] text-cream-400 hover:text-cream-100"
              title="Generate random 8-character password"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Generate
            </button>
          </div>

          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Enter new password (4+ chars)"
              minLength={4}
              maxLength={200}
              disabled={loading}
              className="field !py-2 pr-9 !text-xs"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-cream-500 hover:text-cream-100"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>

          {error && (
            <p role="alert" className="text-[11px] text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-sm flex-1 !py-1.5 text-xs"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Save password'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
              className="btn btn-secondary btn-sm !py-1.5 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
