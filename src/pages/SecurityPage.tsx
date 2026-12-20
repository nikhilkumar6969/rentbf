import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  changePassword,
  deleteOwnAccount,
  deletePasskey,
  disableTwoFactor,
  enableTwoFactor,
  fetchBlockedCompanions,
  fetchPasskeys,
  fetchSessions,
  logoutAll,
  registerPasskey,
  revokeSession,
  setupTwoFactor,
  unblockCompanion,
  updateUserProfile,
  uploadImageFile,
} from '@/lib/api';
import type {
  AuthUser,
  Companion,
  PasskeySummary,
  PublicSession,
  TotpSetupData,
  UserBlock,
} from '@/types';

interface SecurityPageProps {
  user: AuthUser;
  sessionCount: number;
  companions: Companion[];
  onRefreshAuth: () => Promise<void>;
  onBlocksChanged: () => void;
  onSignedOut: () => void;
}

export function SecurityPage({
  user,
  sessionCount,
  companions,
  onRefreshAuth,
  onBlocksChanged,
  onSignedOut,
}: SecurityPageProps) {
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([]);
  const [sessions, setSessions] = useState<PublicSession[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);
  const [profileName, setProfileName] = useState(user.name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [passkeyName, setPasskeyName] = useState('');
  const [totpSetup, setTotpSetup] = useState<TotpSetupData | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const companionById = new Map(companions.map((c) => [c.id, c]));

  useEffect(() => {
    setProfileName(user.name);
    setAvatarUrl(user.avatarUrl ?? '');
  }, [user.name, user.avatarUrl]);

  const loadSecurityData = useCallback(async () => {
    try {
      const [list, blockList, sessList] = await Promise.all([
        fetchPasskeys(),
        fetchBlockedCompanions(),
        fetchSessions(),
      ]);
      setPasskeys(list);
      setBlocks(blockList);
      setSessions(sessList);
    } catch {
      setPasskeys([]);
    }
  }, []);

  useEffect(() => {
    void loadSecurityData();
  }, [loadSecurityData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (profileName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setBusy(true);
    try {
      await updateUserProfile({
        name: profileName.trim(),
        avatarUrl: avatarUrl.trim() || null,
      });
      setMessage('Account profile updated.');
      await onRefreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const url = await uploadImageFile(file);
      setAvatarUrl(url);
      await updateUserProfile({ name: profileName.trim() || user.name, avatarUrl: url });
      await onRefreshAuth();
      setMessage('Profile photo uploaded and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload avatar.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleRevokeSession = async (id: string, isCurrent: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await revokeSession(id);
      if (isCurrent) {
        onSignedOut();
        return;
      }
      setMessage('Session revoked.');
      await Promise.all([loadSecurityData(), onRefreshAuth()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke session.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (user.hasPassword && !deletePassword) {
      setError('Enter your password to delete your account.');
      return;
    }
    if (!user.hasPassword && deleteConfirmText.trim() !== 'DELETE') {
      setError('Type DELETE to confirm account deletion.');
      return;
    }
    setBusy(true);
    try {
      await deleteOwnAccount({
        ...(user.hasPassword ? { password: deletePassword } : { confirmation: deleteConfirmText.trim() }),
      });
      onSignedOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete account.');
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (user.hasPassword && !currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      await changePassword({
        currentPassword: currentPassword || 'oauth-set',
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Password updated successfully.');
      await onRefreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async (companionId: string) => {
    setBusy(true);
    setError(null);
    try {
      await unblockCompanion(companionId);
      setBlocks((prev) => prev.filter((b) => b.companion_id !== companionId));
      onBlocksChanged();
      setMessage('Companion unblocked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not unblock companion.');
    } finally {
      setBusy(false);
    }
  };

  const handleStart2FA = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const data = await setupTwoFactor();
      setTotpSetup(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start 2FA setup.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await enableTwoFactor(totpCode);
      setTotpSetup(null);
      setTotpCode('');
      setMessage('Two-factor authentication is now enabled.');
      await onRefreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await disableTwoFactor(disableCode);
      setDisableCode('');
      setMessage('Two-factor authentication has been disabled.');
      await onRefreshAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not disable 2FA.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await registerPasskey(passkeyName || 'My Passkey');
      setPasskeyName('');
      setMessage('Passkey registered successfully.');
      await Promise.all([loadSecurityData(), onRefreshAuth()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register passkey.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await deletePasskey(id);
      setMessage('Passkey removed.');
      await Promise.all([loadSecurityData(), onRefreshAuth()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove passkey.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogoutAll = async () => {
    setBusy(true);
    try {
      await logoutAll();
      onSignedOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke sessions.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="editorial-heading text-4xl">
          Account, Profile &amp; Security
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Update your profile &amp; photo, manage Argon2id password, TOTP 2FA, passkeys, sessions, and privacy.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-sm text-brand">
          {error}
        </div>
      )}

      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.name}
                className="h-14 w-14 rounded-2xl object-cover shadow-sm"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <User className="h-6 w-6" />
              </span>
            )}
            <div>
              <h2 className="text-lg font-bold text-ink">{user.name}</h2>
              <p className="text-sm text-ink-muted">{user.email}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-linen px-3 py-1 font-medium text-ink-soft">
                  18+ Verified: {user.isAdultConfirmed ? 'Yes' : 'No'}
                </span>
                <span className="rounded-full bg-linen px-3 py-1 font-medium text-ink-soft">
                  Active sessions: {sessionCount}
                </span>
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-stoneLine bg-canvas px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-linen">
            <Upload className="h-3.5 w-3.5" />
            Upload avatar
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </label>
        </div>

        <form noValidate onSubmit={handleSaveProfile} className="mt-5 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            aria-label="Display name"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            placeholder="Your full name"
            className="rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            aria-label="Avatar URL"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="Avatar image URL (optional)"
            className="rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
          >
            Save profile
          </button>
        </form>
      </section>

      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linen text-ink-soft">
              <Laptop className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-bold text-ink">Active Sessions ({sessions.length})</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                Review active sign-in sessions and revoke any unrecognized device.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleLogoutAll}
            className="flex items-center gap-2 rounded-full border border-stoneLine px-4 py-2 text-xs font-semibold text-ink-soft transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out all devices
          </button>
        </div>

        <ul className="mt-4 divide-y divide-stoneLine/70 rounded-xl border border-stoneLine/70">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink-soft">
                    {s.ipAddress ?? 'Local Session'}
                  </span>
                  {s.isCurrent && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Current
                    </span>
                  )}
                </div>
                <p className="mt-0.5 max-w-md truncate text-ink-muted">
                  {s.userAgent ?? 'Web browser'} · Started {new Date(s.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRevokeSession(s.id, s.isCurrent)}
                className="rounded-full border border-stoneLine px-3 py-1 font-semibold text-ink-soft hover:border-brand-border hover:bg-brand-soft hover:text-brand"
              >
                {s.isCurrent ? 'Sign out' : 'Revoke'}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="editorial-card p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-ink">Change Password</h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Update your password (minimum 8 characters, stored with Argon2id).
            </p>
          </div>
        </div>
        <form noValidate onSubmit={handleChangePassword} className="mt-4 grid gap-3 sm:grid-cols-3">
          {user.hasPassword && (
            <input
              type="password"
              aria-label="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:bg-white focus:outline-none"
            />
          )}
          <input
            type="password"
            aria-label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (8+ chars)"
            className="rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
          >
            Update password
          </button>
        </form>
      </section>

      <section className="editorial-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                user.twoFactorEnabled ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {user.twoFactorEnabled ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2 className="font-bold text-ink">Two-Factor Authentication (TOTP)</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                {user.twoFactorEnabled
                  ? 'Your account requires a 6-digit authenticator code on password sign-in.'
                  : 'Add an extra verification step with Google Authenticator, 1Password, or Authy.'}
              </p>
            </div>
          </div>

          {!user.twoFactorEnabled && !totpSetup && (
            <button
              type="button"
              disabled={busy}
              onClick={handleStart2FA}
              className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover disabled:opacity-50"
            >
              Enable 2FA
            </button>
          )}
        </div>

        {totpSetup && !user.twoFactorEnabled && (
          <div className="mt-6 grid gap-6 rounded-2xl border border-stoneLine/70 bg-canvas p-5 sm:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center justify-center rounded-xl bg-white p-3 shadow-sm">
              <img
                src={totpSetup.qrCodeDataUrl}
                alt="2FA Authenticator QR code"
                className="h-44 w-44"
              />
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-ink-soft">
                1. Scan this QR code in your authenticator app
              </p>
              <p className="text-xs text-ink-muted">
                Or enter this secret manually:{' '}
                <code className="break-all rounded bg-white px-2 py-0.5 font-mono text-ink-soft">
                  {totpSetup.manualSecret}
                </code>
              </p>
              <form onSubmit={handleEnable2FA} className="flex flex-wrap items-center gap-2 pt-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit code"
                  className="w-40 rounded-xl border border-stoneLine bg-white px-3.5 py-2 text-sm font-semibold tracking-widest text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                />
                <button
                  type="submit"
                  disabled={busy || totpCode.length !== 6}
                  className="rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Confirm &amp; enable
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTotpSetup(null);
                    setTotpCode('');
                  }}
                  className="rounded-full px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink-soft"
                >
                  Cancel
                </button>
              </form>
            </div>
          </div>
        )}

        {user.twoFactorEnabled && (
          <form onSubmit={handleDisable2FA} className="mt-5 flex flex-wrap items-center gap-2 border-t border-stoneLine/70 pt-4">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Current 6-digit code"
              className="w-44 rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink focus:border-ink focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || disableCode.length !== 6}
              className="rounded-full border border-brand-border bg-brand-soft px-4 py-2 text-xs font-semibold text-brand hover:bg-rose-100 disabled:opacity-50"
            >
              Disable 2FA
            </button>
          </form>
        )}
      </section>

      <section className="editorial-card p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Fingerprint className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-ink">Passkeys (WebAuthn)</h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Sign in passwordlessly using Touch ID, Face ID, Windows Hello, or a hardware security key.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddPasskey} className="mt-5 flex flex-wrap gap-2">
          <input
            type="text"
            value={passkeyName}
            onChange={(e) => setPasskeyName(e.target.value)}
            placeholder="Passkey nickname (e.g. Android Biometrics)"
            className="min-w-[200px] flex-1 rounded-xl border border-stoneLine bg-canvas px-4 py-2 text-sm text-ink-soft placeholder:text-ink-muted focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10"
          />
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-1.5 rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Register passkey
          </button>
        </form>

        {passkeys.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-stoneLine bg-canvas/70 p-5 text-center text-xs text-ink-muted">
            No passkeys registered yet.
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-stoneLine/70 rounded-xl border border-stoneLine/70">
            {passkeys.map((pk) => (
              <li key={pk.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 text-ink-muted" />
                  <div>
                    <p className="text-sm font-semibold text-ink-soft">{pk.name}</p>
                    <p className="text-xs text-ink-muted">
                      {pk.deviceType} {pk.backedUp ? '· Synced' : '· Device-bound'} · Added{' '}
                      {new Date(pk.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDeletePasskey(pk.id)}
                  aria-label={`Remove ${pk.name}`}
                  className="rounded-lg p-2 text-ink-muted hover:bg-brand-soft hover:text-brand"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="editorial-card p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linen text-ink-soft">
            <Ban className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-bold text-ink">Blocked Companions</h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Companions you block are hidden from Explore and cannot message or accept bookings from you.
            </p>
          </div>
        </div>
        {blocks.length === 0 ? (
          <p className="mt-4 text-xs text-ink-muted">You have not blocked any companions.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stoneLine/70 rounded-xl border border-stoneLine/70">
            {blocks.map((b) => {
              const comp = companionById.get(b.companion_id);
              return (
                <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-semibold text-ink-soft">
                    {comp ? `${comp.name} (${comp.city})` : b.companion_id}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUnblock(b.companion_id)}
                    className="rounded-full border border-stoneLine px-3 py-1 text-xs font-semibold text-ink-soft hover:bg-canvas"
                  >
                    Unblock
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {user.role !== 'admin' && (
        <section className="rounded-2xl border border-brand-border bg-brand-soft/50 p-6">
          <h2 className="font-bold text-rose-900">Delete Account</h2>
          <p className="mt-1 text-xs text-rose-800">
            Permanently remove your DUOZA account, active sessions, passkeys, and companion listing.
          </p>
          <form noValidate onSubmit={handleDeleteAccount} className="mt-4 flex flex-wrap gap-3">
            {user.hasPassword ? (
              <input
                type="password"
                aria-label="Confirm password for deletion"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter password to confirm"
                className="min-w-[220px] flex-1 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:outline-none"
              />
            ) : (
              <input
                type="text"
                aria-label="Type DELETE to confirm"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="min-w-[220px] flex-1 rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:outline-none"
              />
            )}
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              Delete my account
            </button>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-stoneLine/70 bg-canvas p-5 text-xs text-ink-secondary">
        <div className="flex items-center gap-2 font-semibold text-ink-soft">
          <Shield className="h-4 w-4 text-brand" />
          Security protections active
        </div>
        <p className="mt-1.5 leading-relaxed">
          Passwords are hashed with Argon2id, sessions use HttpOnly SameSite=Lax cookies with HMAC-SHA256 tokens, and authentication, uploads &amp; booking routes are protected by express-rate-limit.
        </p>
      </section>
    </div>
  );
}
