import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Flag,
  IndianRupee,
  Mail,
  Plus,
  Receipt,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  createAdminCompanion,
  deleteAdminCompanion,
  fetchAdminBookings,
  fetchAdminCompanions,
  fetchAdminContacts,
  fetchAdminOverview,
  fetchAdminReports,
  fetchAdminTransactions,
  fetchAdminUsers,
  updateAdminBookingStatus,
  updateAdminCompanionModeration,
  updateAdminCompanionVerification,
  updateAdminContactStatus,
  updateAdminReportStatus,
  updateAdminUserRole,
  uploadImageFile,
  type AdminOverview,
} from '@/lib/api';
import { BOOKING_STATUS_STYLES } from '@/lib/bookingStatus';
import type {
  AuthUser,
  Booking,
  Companion,
  ContactMessage,
  ReportStatus,
  SafetyReport,
  TransactionRecord,
  UserRole,
  VerificationStatus,
} from '@/types';

interface AdminPageProps {
  currentUser: AuthUser;
  onCompanionsChanged: () => void;
}

type AdminTab = 'bookings' | 'transactions' | 'companions' | 'users' | 'reports' | 'contacts';

export function AdminPage({ currentUser, onCompanionsChanged }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('bookings');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add companion form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('26');
  const [newCity, setNewCity] = useState('Raipur');
  const [newRate, setNewRate] = useState('699');
  const [newPhoto, setNewPhoto] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newInterests, setNewInterests] = useState('');
  const [newLanguages, setNewLanguages] = useState('Hindi, English');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, bks, txs, comps, usrs, rpts, cts] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminBookings(),
        fetchAdminTransactions(),
        fetchAdminCompanions(),
        fetchAdminUsers(),
        fetchAdminReports(),
        fetchAdminContacts(),
      ]);
      setOverview(ov);
      setBookings(bks);
      setTransactions(txs);
      setCompanions(comps);
      setUsers(usrs);
      setReports(rpts);
      setContacts(cts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleBookingStatus = async (id: string, status: Booking['status']) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateAdminBookingStatus(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
      const [ov, txs] = await Promise.all([fetchAdminOverview(), fetchAdminTransactions()]);
      setOverview(ov);
      setTransactions(txs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update booking status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCompanionPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyId('upload-photo');
    setError(null);
    try {
      const url = await uploadImageFile(file);
      setNewPhoto(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setBusyId(null);
      e.target.value = '';
    }
  };

  const handleCreateCompanion = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('create-companion');
    setError(null);
    try {
      const created = await createAdminCompanion({
        name: newName.trim(),
        age: Number(newAge) || 26,
        city: newCity.trim(),
        hourly_rate: Number(newRate) || 699,
        photo_url: newPhoto.trim(),
        bio: newBio.trim(),
        interests: newInterests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        languages: newLanguages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setCompanions((prev) => [created, ...prev]);
      setShowAddForm(false);
      setNewName('');
      setNewBio('');
      onCompanionsChanged();
      const ov = await fetchAdminOverview();
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add companion.');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerificationChange = async (id: string, status: VerificationStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateAdminCompanionVerification(id, status);
      setCompanions((prev) => prev.map((c) => (c.id === id ? updated : c)));
      onCompanionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update verification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSuspend = async (c: Companion) => {
    setBusyId(c.id);
    setError(null);
    try {
      const updated = await updateAdminCompanionModeration(c.id, !c.is_suspended);
      setCompanions((prev) => prev.map((item) => (item.id === c.id ? updated : item)));
      onCompanionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update suspension status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCompanion = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await deleteAdminCompanion(id);
      setCompanions((prev) => prev.filter((c) => c.id !== id));
      onCompanionsChanged();
      const ov = await fetchAdminOverview();
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete companion.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (
    targetUser: AuthUser,
    role: UserRole,
    companionId?: string | null
  ) => {
    setBusyId(targetUser.id);
    setError(null);
    try {
      const updated = await updateAdminUserRole(targetUser.id, role, companionId);
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update user role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReportStatus = async (id: string, status: ReportStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateAdminReportStatus(id, status);
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      const ov = await fetchAdminOverview();
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update report status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleContactStatus = async (id: string, status: 'open' | 'resolved') => {
    setBusyId(id);
    setError(null);
    try {
      const updated = await updateAdminContactStatus(id, status);
      setContacts((prev) => prev.map((c) => (c.id === id ? updated : c)));
      const ov = await fetchAdminOverview();
      setOverview(ov);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update contact message.');
    } finally {
      setBusyId(null);
    }
  };

  const companionById = new Map(companions.map((c) => [c.id, c]));
  const inputCls =
    'w-full rounded-xl border border-stoneLine bg-canvas px-3.5 py-2 text-sm text-ink-soft focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">
            <Shield className="h-3.5 w-3.5" /> DUOZA Admin Console
          </span>
          <h1 className="mt-2 editorial-heading text-4xl">
            Platform operations
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Signed in as {currentUser.email} · Manage bookings, payments, verification, moderation, and safety reports.
          </p>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-sm text-brand">
          {error}
        </div>
      )}

      {overview && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Total users</span>
              <Users className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{overview.totalUsers}</p>
          </div>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Companions</span>
              <Sparkles className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{overview.totalCompanions}</p>
          </div>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Bookings ({overview.pendingBookings} pending)</span>
              <Calendar className="h-4 w-4 text-brand" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">{overview.totalBookings}</p>
          </div>
          <div className="editorial-card p-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Confirmed / Paid INR</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">
              ₹{overview.revenue}
              <span className="ml-2 text-xs font-medium text-ink-muted">
                (₹{overview.totalCollected} collected)
              </span>
            </p>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {(
          [
            { id: 'bookings', label: `Bookings (${bookings.length})` },
            { id: 'transactions', label: `Payments (${transactions.length})` },
            { id: 'companions', label: `Companions (${companions.length})` },
            { id: 'users', label: `Users & Roles (${users.length})` },
            { id: 'reports', label: `Safety Reports (${reports.length})` },
            { id: 'contacts', label: `Support Inbox (${contacts.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t.id
                ? 'bg-brand text-white shadow-sm'
                : 'border border-stoneLine bg-white text-ink-secondary hover:bg-canvas'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : (
        <div className="mt-6">
          {tab === 'bookings' && (
            <div className="editorial-card p-6">
              {bookings.length === 0 ? (
                <p className="py-10 text-center text-sm text-ink-muted">No bookings placed yet.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => {
                    const comp = companionById.get(b.companion_id);
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-stoneLine bg-canvas/70 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-ink">
                              {comp?.name ?? 'Companion'}
                            </span>
                            <span className="text-xs text-ink-muted">·</span>
                            <span className="text-xs font-medium text-ink-secondary">
                              {b.customer_name} ({b.customer_email})
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${BOOKING_STATUS_STYLES[b.status]}`}
                            >
                              {b.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink-muted">
                            {b.date} at {b.start_time} · {b.hours} hrs · {b.activity} · ₹{b.total_price} ({b.payment_method.toUpperCase()} / {b.payment_status})
                          </p>
                        </div>
                        <select
                          aria-label={`Update status for booking ${b.id}`}
                          disabled={busyId === b.id}
                          value={b.status}
                          onChange={(e) =>
                            handleBookingStatus(b.id, e.target.value as Booking['status'])
                          }
                          className="rounded-xl border border-stoneLine bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'transactions' && (
            <div className="editorial-card p-6">
              {transactions.length === 0 ? (
                <div className="py-10 text-center">
                  <Receipt className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm text-ink-muted">No transactions recorded yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx) => {
                    const comp = companionById.get(tx.companion_id);
                    return (
                      <div
                        key={tx.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stoneLine bg-canvas/70 p-4 text-xs"
                      >
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {comp?.name ?? tx.companion_id} · {tx.method.toUpperCase()}
                          </p>
                          <p className="mt-0.5 text-ink-muted">
                            Ref: <span className="font-mono">{tx.reference}</span> ·{' '}
                            {new Date(tx.created_at).toLocaleString()}
                          </p>
                          {tx.failure_reason && (
                            <p className="mt-0.5 text-brand">{tx.failure_reason}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-base font-extrabold text-ink">₹{tx.amount}</p>
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-ink-soft ring-1 ring-slate-200">
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'companions' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddForm((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover"
                >
                  <Plus className="h-4 w-4" />
                  {showAddForm ? 'Close form' : 'Add companion'}
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleCreateCompanion}
                  className="editorial-card p-6"
                >
                  <h2 className="text-base font-bold text-ink">New companion profile</h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="number"
                      min={18}
                      max={99}
                      required
                      placeholder="Age"
                      value={newAge}
                      onChange={(e) => setNewAge(e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      required
                      placeholder="City (e.g. Raipur)"
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="number"
                      min={200}
                      max={10000}
                      required
                      placeholder="Hourly rate (₹)"
                      value={newRate}
                      onChange={(e) => setNewRate(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Photo URL or /uploads/..."
                        value={newPhoto}
                        onChange={(e) => setNewPhoto(e.target.value)}
                        className={inputCls}
                      />
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-stoneLine bg-canvas px-3 text-xs font-semibold text-ink-soft hover:bg-linen">
                        <Upload className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleCreateCompanionPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="Interests (comma-separated)"
                      value={newInterests}
                      onChange={(e) => setNewInterests(e.target.value)}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Languages (comma-separated)"
                      value={newLanguages}
                      onChange={(e) => setNewLanguages(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    minLength={10}
                    placeholder="Bio (min 10 characters)"
                    value={newBio}
                    onChange={(e) => setNewBio(e.target.value)}
                    className={`${inputCls} mt-3`}
                  />
                  <button
                    type="submit"
                    disabled={busyId === 'create-companion'}
                    className="mt-3 rounded-full bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                  >
                    {busyId === 'create-companion' ? 'Creating…' : 'Create companion'}
                  </button>
                </form>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {companions.map((c) => (
                  <div
                    key={c.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-sm ${
                      c.is_suspended
                        ? 'border-brand-border bg-brand-soft/40'
                        : 'border-stoneLine bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <img
                          src={c.photo_url}
                          alt={c.name}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">
                            {c.name}, {c.age}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {c.city} · ₹{c.hourly_rate}/hr
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{c.bio}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${c.name}`}
                        disabled={busyId === c.id}
                        onClick={() => handleDeleteCompanion(c.id)}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-brand-soft hover:text-brand disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stoneLine/70 pt-2.5 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-ink-secondary">
                        <BadgeCheck
                          className={`h-3.5 w-3.5 ${
                            c.verification_status === 'verified'
                              ? 'text-emerald-600'
                              : 'text-amber-500'
                          }`}
                        />
                        {c.id_doc_type ? `${c.id_doc_type} ••••${c.id_doc_last4}` : 'No ID submitted'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => handleToggleSuspend(c)}
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                            c.is_suspended
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-brand-soft text-brand hover:bg-rose-100'
                          }`}
                        >
                          {c.is_suspended ? 'Restore' : 'Suspend'}
                        </button>
                        <select
                          aria-label={`Verification status for ${c.name}`}
                          disabled={busyId === c.id}
                          value={c.verification_status}
                          onChange={(e) =>
                            handleVerificationChange(c.id, e.target.value as VerificationStatus)
                          }
                          className="rounded-lg border border-stoneLine bg-canvas px-2 py-1 text-xs font-semibold text-ink-soft"
                        >
                          <option value="verified">Verified</option>
                          <option value="pending">Pending</option>
                          <option value="unverified">Unverified</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="editorial-card p-6">
              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-stoneLine bg-canvas/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-ink">{u.name}</p>
                        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-ink-soft">
                          {u.role}
                        </span>
                        {u.twoFactorEnabled && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            2FA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ink-muted">{u.email}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Role for ${u.email}`}
                        disabled={busyId === u.id || u.id === currentUser.id}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(
                            u,
                            e.target.value as UserRole,
                            e.target.value === 'companion'
                              ? u.companionId ?? companions[0]?.id ?? null
                              : null
                          )
                        }
                        className="rounded-xl border border-stoneLine bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft disabled:opacity-50"
                      >
                        <option value="user">Customer</option>
                        <option value="companion">Companion</option>
                        <option value="admin">Admin</option>
                      </select>

                      {u.role === 'companion' && (
                        <select
                          aria-label={`Linked companion for ${u.email}`}
                          disabled={busyId === u.id}
                          value={u.companionId ?? ''}
                          onChange={(e) =>
                            handleRoleChange(u, 'companion', e.target.value || null)
                          }
                          className="rounded-xl border border-stoneLine bg-white px-3 py-1.5 text-xs text-ink-soft"
                        >
                          <option value="">No companion linked</option>
                          {companions.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.city})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="editorial-card p-6">
              {reports.length === 0 ? (
                <div className="py-10 text-center">
                  <Flag className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm text-ink-muted">No safety reports filed.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map((r) => {
                    const comp = companionById.get(r.companion_id);
                    return (
                      <div
                        key={r.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-stoneLine bg-canvas/70 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-ink">
                              {comp?.name ?? r.companion_id}
                            </span>
                            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                              {r.reason}
                            </span>
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold uppercase text-ink-soft">
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">{r.details}</p>
                        </div>
                        <select
                          aria-label={`Status for report ${r.id}`}
                          disabled={busyId === r.id}
                          value={r.status}
                          onChange={(e) => handleReportStatus(r.id, e.target.value as ReportStatus)}
                          className="rounded-xl border border-stoneLine bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft"
                        >
                          <option value="open">Open</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="resolved">Resolved</option>
                          <option value="dismissed">Dismissed</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'contacts' && (
            <div className="editorial-card p-6">
              {contacts.length === 0 ? (
                <div className="py-10 text-center">
                  <Mail className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm text-ink-muted">No support inquiries yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {contacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-stoneLine bg-canvas/70 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-ink">{c.subject}</span>
                          <span className="text-xs text-ink-muted">
                            from {c.name} ({c.email}) {c.city ? `· ${c.city}` : ''}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              c.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">{c.message}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === c.id}
                        onClick={() =>
                          handleContactStatus(c.id, c.status === 'open' ? 'resolved' : 'open')
                        }
                        className="shrink-0 rounded-full border border-stoneLine bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-soft hover:bg-canvas"
                      >
                        {c.status === 'open' ? 'Mark resolved' : 'Reopen'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
