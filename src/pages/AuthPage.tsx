import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import {
  confirmPasswordReset,
  loginWithPasskey,
  loginWithPassword,
  registerWithPassword,
  requestPasswordReset,
  verifyTwoFactor,
} from '@/lib/api';
import type { AuthUser, Page, UserRole } from '@/types';

interface AuthPageProps {
  requiresTwoFactor: boolean;
  pendingEmail?: string | null;
  googleOAuthConfigured: boolean;
  onAuthenticated: (user: AuthUser) => void;
  onTwoFactorPending: () => void;
  onNavigate: (page: Page) => void;
}

const PORTALS: {
  id: UserRole;
  label: string;
  subtitle: string;
  icon: typeof User;
}[] = [
  {
    id: 'user',
    label: 'Customer',
    subtitle: 'Sign in or create an 18+ account to book verified Chhattisgarh companions.',
    icon: User,
  },
  {
    id: 'companion',
    label: 'Companion',
    subtitle: 'Manage your DUOZA profile, ID verification, and incoming date requests.',
    icon: Sparkles,
  },
  {
    id: 'admin',
    label: 'Admin',
    subtitle: 'Restricted DUOZA operations console for staff administrators.',
    icon: Shield,
  },
];

const CG_CITIES = [
  'Raipur',
  'Bilaspur',
  'Durg-Bhilai',
  'Korba',
  'Raigarh',
  'Jagdalpur',
  'Ambikapur',
];

export function AuthPage({
  requiresTwoFactor,
  pendingEmail,
  googleOAuthConfigured,
  onAuthenticated,
  onTwoFactorPending,
  onNavigate,
}: AuthPageProps) {
  const [portal, setPortal] = useState<UserRole>('user');
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Raipur');
  const [age, setAge] = useState('25');
  const [hourlyRate, setHourlyRate] = useState('699');
  const [bio, setBio] = useState('');
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  // Forgot / Reset password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStage, setResetStage] = useState<'request' | 'confirm' | 'done'>('request');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePortal = PORTALS.find((p) => p.id === portal) ?? PORTALS[0];
  const canRegister = portal !== 'admin';
  const effectiveMode = canRegister ? mode : mode === 'forgot' ? 'forgot' : 'login';

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100';

  const handlePortalChange = (nextPortal: UserRole) => {
    setPortal(nextPortal);
    setError(null);
    if (nextPortal === 'admin' && mode === 'register') {
      setMode('login');
    }
  };

  const handleModeChange = (nextMode: 'login' | 'register' | 'forgot') => {
    setMode(nextMode);
    setError(null);
    setResetMessage(null);
    if (nextMode === 'forgot') {
      setResetStage('request');
      setResetEmail(email);
    }
  };

  const validateAuthForm = (): string | null => {
    if (effectiveMode === 'register' && name.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!email.trim()) {
      return 'Please enter your email address.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (!password) {
      return 'Please enter your password.';
    }
    if (effectiveMode === 'register' && password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (effectiveMode === 'register' && portal === 'companion') {
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 18 || parsedAge > 99) {
        return 'Companions must be at least 18 years old.';
      }
      const parsedRate = Number(hourlyRate);
      if (!Number.isFinite(parsedRate) || parsedRate < 200 || parsedRate > 10000) {
        return 'Hourly rate must be between ₹200 and ₹10,000.';
      }
    }
    if (effectiveMode === 'register') {
      if (!isAdultConfirmed) {
        return 'You must confirm that you are 18 years or older to register.';
      }
      if (!acceptedTerms) {
        return 'You must accept the Terms of Service, Privacy Policy, and Platonic-Only Guidelines.';
      }
    }
    return null;
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateAuthForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (effectiveMode === 'register') {
        const res = await registerWithPassword({
          name: name.trim(),
          email: email.trim(),
          password,
          isAdultConfirmed: true,
          acceptedTerms: true,
          accountType: portal === 'companion' ? 'companion' : 'user',
          ...(portal === 'companion'
            ? {
                city: city.trim() || 'Raipur',
                age: Number(age) || 25,
                hourlyRate: Number(hourlyRate) || 699,
                ...(bio.trim().length >= 10 ? { bio: bio.trim() } : {}),
              }
            : {}),
        });
        onAuthenticated(res.user);
      } else {
        const res = await loginWithPassword({ email: email.trim(), password, portal });
        if (res.requiresTwoFactor) {
          onTwoFactorPending();
        } else {
          onAuthenticated(res.user);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (resetStage === 'request') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      setBusy(true);
      try {
        const res = await requestPasswordReset(resetEmail.trim());
        setResetMessage(res.message);
        if (res.devResetToken) {
          setResetToken(res.devResetToken);
        }
        setResetStage('confirm');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not request password reset.');
      } finally {
        setBusy(false);
      }
    } else if (resetStage === 'confirm') {
      if (resetToken.trim().length < 10) {
        setError('Please enter the password reset token.');
        return;
      }
      if (newPassword.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      setBusy(true);
      try {
        const res = await confirmPasswordReset({
          token: resetToken.trim(),
          newPassword,
        });
        setResetMessage(res.message);
        setResetStage('done');
        setPassword('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not reset password.');
      } finally {
        setBusy(false);
      }
    }
  };

  const handleTwoFactorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await verifyTwoFactor(totpCode);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await loginWithPasskey(email.trim() || undefined, portal);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Passkey authentication cancelled or failed.');
    } finally {
      setBusy(false);
    }
  };

  if (requiresTwoFactor) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-rose-900/5">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-center text-2xl font-extrabold tracking-tight text-slate-900">
            Two-factor verification
          </h1>
          <p className="mt-1.5 text-center text-sm text-slate-600">
            Enter the 6-digit code from your authenticator app
            {pendingEmail ? ` for ${pendingEmail}` : ''}.
          </p>

          <form noValidate onSubmit={handleTwoFactorSubmit} className="mt-6 space-y-4">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.4em] text-slate-900 placeholder:text-slate-300 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
            />
            {error && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || totpCode.length !== 6}
              className="w-full rounded-full bg-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 hover:bg-rose-600 disabled:opacity-50"
            >
              {busy ? 'Verifying…' : 'Verify & continue'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-rose-900/5 sm:p-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            DUOZA {activePortal.label} Portal
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
            {effectiveMode === 'forgot'
              ? 'Reset your password'
              : effectiveMode === 'login'
                ? `${activePortal.label} sign in`
                : `Create ${activePortal.label.toLowerCase()} account`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{activePortal.subtitle}</p>
        </div>

        {/* 3-Role Login Option Selector */}
        <div
          role="tablist"
          aria-label="Login role options"
          className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
        >
          {PORTALS.map((p) => {
            const Icon = p.icon;
            const selected = portal === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handlePortalChange(p.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                  selected
                    ? 'bg-white text-rose-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {effectiveMode === 'forgot' ? (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => handleModeChange('login')}
              className="mb-4 flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-rose-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
            </button>

            {resetStage === 'done' ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                <p className="mt-2 text-sm font-bold text-emerald-900">Password reset complete</p>
                <p className="mt-1 text-xs text-emerald-800">{resetMessage}</p>
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className="mt-4 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Sign in now
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={handleForgotSubmit} className="space-y-3.5">
                {resetMessage && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    {resetMessage}
                  </p>
                )}
                {resetStage === 'request' ? (
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      aria-label="Account email address"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Enter your registered email"
                      className={inputCls}
                    />
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      aria-label="Reset token"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Paste reset token"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-mono text-slate-800 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                    />
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        aria-label="New password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 8 characters)"
                        className={inputCls}
                      />
                    </div>
                  </>
                )}
                {error && (
                  <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-full bg-rose-500 py-3 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-50"
                >
                  {busy
                    ? 'Please wait…'
                    : resetStage === 'request'
                      ? 'Send reset token'
                      : 'Update password'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            {canRegister && (
              <div className="mt-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => handleModeChange('login')}
                  className={`rounded-lg py-2 text-sm font-semibold ${
                    effectiveMode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('register')}
                  className={`rounded-lg py-2 text-sm font-semibold ${
                    effectiveMode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {portal === 'companion' ? 'Join as companion' : 'Create account'}
                </button>
              </div>
            )}

            <form noValidate onSubmit={handlePasswordSubmit} className="mt-5 space-y-3.5">
              {effectiveMode === 'register' && (
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className={inputCls}
                  />
                </div>
              )}

              {effectiveMode === 'register' && portal === 'companion' && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1">
                      <input
                        type="number"
                        aria-label="Age (18+)"
                        min={18}
                        max={99}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="Age"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                      />
                    </div>
                    <div className="relative col-span-1">
                      <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <select
                        aria-label="Chhattisgarh City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-7 pr-2 text-sm text-slate-800 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                      >
                        {CG_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-1">
                      <input
                        type="number"
                        aria-label="Hourly rate in INR"
                        min={200}
                        max={10000}
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        placeholder="₹/hr"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    aria-label="Companion bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Short bio (optional, min 10 chars if provided)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100"
                  />
                </>
              )}

              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  aria-label="Email address"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className={inputCls}
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  aria-label="Password"
                  autoComplete={effectiveMode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={effectiveMode === 'register' ? 'Password (min 8 characters)' : 'Password'}
                  className={inputCls}
                />
              </div>

              {effectiveMode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleModeChange('forgot')}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {effectiveMode === 'register' && (
                <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-700">
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isAdultConfirmed}
                      onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-rose-500"
                    />
                    <span>
                      <strong>18+ Age Verification:</strong> I confirm that I am at least 18 years
                      old.
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-rose-500"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('terms')}
                        className="font-semibold text-rose-600 underline"
                      >
                        Terms
                      </button>
                      ,{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('privacy')}
                        className="font-semibold text-rose-600 underline"
                      >
                        Privacy Policy
                      </button>
                      , and{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('safety')}
                        className="font-semibold text-rose-600 underline"
                      >
                        Strictly Platonic (Non-Sexual) Policy
                      </button>
                      .
                    </span>
                  </label>
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-500 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 hover:bg-rose-600 active:scale-[0.98] disabled:opacity-50"
              >
                <span>
                  {busy
                    ? 'Please wait…'
                    : effectiveMode === 'login'
                      ? `Sign in as ${activePortal.label}`
                      : portal === 'companion'
                        ? 'Create companion account'
                        : 'Create 18+ account'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>or continue with</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handlePasskeyLogin}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4 text-rose-500" />
                Sign in with a Passkey
              </button>

              {portal === 'user' && googleOAuthConfigured && (
                <a
                  href="/api/auth/google"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  <span className="font-bold text-sky-600">G</span>
                  Continue with Google
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
