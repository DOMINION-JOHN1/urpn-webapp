'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react';

type Mode = 'signin' | 'register';

export function AuthForm({
  initialMode = 'signin',
  showDemo = true,
  nextPath = '/portal',
  portalType = 'worker',
}: {
  initialMode?: Mode;
  showDemo?: boolean;
  nextPath?: string;
  portalType?: 'worker' | 'workforce';
}) {
  const router = useRouter();
  // Staff registration stays closed; church administration provisions these accounts.
  const isStaffPortal = portalType === 'worker';
  const effectiveMode = isStaffPortal ? 'signin' : initialMode;

  const [mode, setMode] = useState<Mode>(effectiveMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    if (isStaffPortal && next === 'register') return;
    setMode(next);
    setError(null);
    setPassword('');
  };

  const fillDemo = () => {
    setMode('signin');
    if (portalType === 'workforce') {
      setEmail('member@urpn.org');
      setPassword('member2026');
    } else {
      setEmail('worker@urpn.org');
      setPassword('urpn2026');
    }
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === 'signin' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'register'
          ? { email: email.trim(), password, name: name.trim(), phone: phone.trim(), portalType }
          : { email: email.trim(), password, portalType };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({
        error:
          mode === 'register'
            ? 'We could not create your account right now. Please try again shortly or contact the URPN team.'
            : 'We could not complete sign in right now. Please try again shortly.',
      }));

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong. Please try again.');
      }

      if (data.user?.role === 'admin') {
        window.location.replace('/portal/admin');
        return;
      }

      if (mode === 'register' || portalType === 'workforce') {
        // Complete a document navigation after the response sets the session
        // cookie so protected portal routes read the new session immediately.
        window.location.replace(nextPath);
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-gold-500/70" />
        <span className="mono-label text-gold-300">
          {portalType === 'workforce' ? 'Workforce Portal' : 'Staff Portal'}
        </span>
      </div>

      {isStaffPortal && (
        <div className="mt-4 rounded-xl border border-gold-500/30 bg-gold-500/[0.08] p-4 text-left">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />
            <div>
              <p className="text-[12.5px] font-semibold text-cream-50">Staff portal is locked</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-cream-300">
                Staff and leadership sign in with credentials issued by church administration.
              </p>
              <Link
                href="/workforce"
                className="mt-2.5 inline-flex items-center gap-1 font-mono text-[10.5px] font-medium uppercase tracking-wider text-accent hover:underline"
              >
                Join a ministry department →
              </Link>
            </div>
          </div>
        </div>
      )}

      <h1 className="mt-5 text-[32px] font-semibold leading-[1.1] tracking-[-0.04em] text-cream-50 sm:text-[36px]">
        {mode === 'signin'
          ? isStaffPortal
            ? 'Staff sign in.'
            : 'Welcome back.'
          : 'Create your account.'}
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-cream-400">
        {mode === 'signin'
          ? isStaffPortal
            ? 'Sign in with your staff, minister, or pastor account to continue.'
            : 'Sign in to access your department audio lessons, track progress, or sit your exam.'
          : 'Create your account with an email and password. Add your name and profile details after signing in.'}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        {mode === 'register' && (
          <>
            <div>
              <label htmlFor="full-name" className="mb-1.5 block text-xs text-cream-300">
                Full name
              </label>
              <input
                id="full-name"
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                className="field"
                disabled={loading}
                required
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-xs text-cream-300">
                Phone / WhatsApp number <span className="text-cream-500">(optional)</span>
              </label>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                maxLength={30}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+234 800 000 0000"
                className="field"
                disabled={loading}
              />
            </div>
          </>
        )}

        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs text-cream-300">
            {isStaffPortal ? 'Email address or username' : 'Email address'}
          </label>
          <input
            id="email"
            type={isStaffPortal ? 'text' : 'email'}
            autoComplete={isStaffPortal ? 'username' : 'email'}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={isStaffPortal ? 'uniquerevivalprayernetwork or email' : 'you@example.com'}
            className="field"
            disabled={loading}
            required
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="password" className="block text-xs text-cream-300">
              Password
            </label>
            {mode === 'signin' && (
              <button
                type="button"
                onClick={() => setShowResetHelp((prev) => !prev)}
                className="text-[11px] text-cream-400 underline-offset-4 hover:text-cream-100 hover:underline"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              className="field pr-11"
              disabled={loading}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-cream-500 transition-colors hover:text-cream-50"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {mode === 'signin' && showResetHelp && (
            <div className="mt-2.5 rounded-xl border border-line bg-surface/70 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-cream-300">
              Double-check that your registered email address is exact, then contact the URPN training admin team to reset your password from the Admin portal. Once you sign in with a temporary password, you can set a new one under <span className="font-medium text-cream-100">Profile settings</span>.
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-900/60 bg-red-950/40 px-3.5 py-3 text-xs leading-relaxed text-red-200"
          >
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary w-full !py-3.5">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
            </>
          ) : (
            <>
              {mode === 'signin' ? 'Sign in' : 'Create account'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {!isStaffPortal ? (
        <p className="mt-5 text-center text-xs text-cream-500">
          {mode === 'signin' ? 'New prospective worker?' : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'signin' ? 'register' : 'signin')}
            className="font-medium text-cream-200 underline-offset-4 hover:text-cream-50 hover:underline"
          >
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      ) : (
        <div className="mt-5 text-center text-xs text-cream-400">
          <span>Looking to join the workforce? </span>
          <Link href="/workforce/register" className="font-medium text-accent hover:underline">
            Register here
          </Link>
        </div>
      )}

      {mode === 'signin' && showDemo && (
        <div className="mt-8 rounded-xl border border-line bg-surface/50 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="mono-label !text-[9px]">
                {portalType === 'workforce' ? 'Demo workforce account' : 'Demo staff account'}
              </p>
              <p className="mt-1 font-mono text-[11px] text-cream-300">
                {portalType === 'workforce' ? 'member@urpn.org · member2026' : 'worker@urpn.org · urpn2026'}
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[11px] text-cream-300 transition-colors hover:border-line-strong hover:text-cream-50"
            >
              Use demo
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-[10.5px] leading-relaxed text-cream-600">
        Unique Revival Prayer Network · Apostolic prayer and staff formation.
      </p>
    </div>
  );
}
