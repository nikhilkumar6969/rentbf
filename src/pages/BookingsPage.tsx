import { useEffect, useState } from 'react';
import { Calendar, Clock, CreditCard, Lock, Mail, MessageSquare, Receipt, User } from 'lucide-react';
import { fetchTransactions } from '@/lib/api';
import { BOOKING_STATUS_STYLES } from '@/lib/bookingStatus';
import type { Booking, Companion, TransactionRecord } from '@/types';

interface BookingsPageProps {
  bookings: Booking[];
  companions: Companion[];
  authenticated: boolean;
  loading: boolean;
  error: string | null;
  onExplore: () => void;
  onSignIn: () => void;
  onCancelBooking: (id: string) => Promise<void>;
  onOpenCompanionChat: (companionId: string) => void;
}

const PAYMENT_LABELS: Record<Booking['payment_method'], string> = {
  upi: 'UPI',
  card: 'Card',
  pay_at_meetup: 'Pay at Meetup',
};

const PAYMENT_STATUS_LABELS: Record<Booking['payment_status'], string> = {
  paid: 'Paid',
  pending_meetup: 'Pay at Meetup',
  failed: 'Failed',
  refunded: 'Refunded',
};

export function BookingsPage({
  bookings,
  companions,
  authenticated,
  loading,
  error,
  onExplore,
  onSignIn,
  onCancelBooking,
  onOpenCompanionChat,
}: BookingsPageProps) {
  const [tab, setTab] = useState<'bookings' | 'transactions'>('bookings');
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const companionById = new Map(companions.map((c) => [c.id, c]));

  useEffect(() => {
    if (!authenticated) {
      setTransactions([]);
      return;
    }
    fetchTransactions()
      .then(setTransactions)
      .catch(() => setTransactions([]));
  }, [authenticated, bookings]);

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p className="editorial-eyebrow">Private History</p>
        <h1 className="editorial-heading mt-1 text-4xl sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Every platonic outing you&apos;ve requested, with payment receipts in one place.
        </p>
        <div className="mt-10 rounded-3xl border border-dashed border-stoneLine bg-white p-14 text-center shadow-subtle">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-linen text-ink">
            <Lock className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-semibold text-ink">
            Sign in to view your bookings
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-secondary">
            Your booking schedule and payment receipts are private to your authenticated DUOZA account.
          </p>
          <button type="button" onClick={onSignIn} className="btn-primary mt-6">
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="editorial-eyebrow">Schedule &amp; Receipts</p>
          <h1 className="editorial-heading mt-1 text-4xl sm:text-5xl">My bookings</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Manage your platonic outings, receipts, and payment history.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'bookings'
                ? 'bg-ink text-white'
                : 'border border-stoneLine bg-white text-ink-secondary hover:border-ink hover:text-ink'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === 'transactions'
                ? 'bg-ink text-white'
                : 'border border-stoneLine bg-white text-ink-secondary hover:border-ink hover:text-ink'
            }`}
          >
            Transactions ({transactions.length})
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-brand-border bg-brand-soft px-4 py-3 text-sm text-brand"
        >
          {error ?? actionError}
        </div>
      )}

      {tab === 'transactions' ? (
        <div className="editorial-card mt-8 p-6">
          {transactions.length === 0 ? (
            <div className="py-12 text-center">
              <Receipt className="mx-auto h-9 w-9 text-ink-muted/60" />
              <p className="mt-3 text-sm font-medium text-ink-secondary">
                No payment transactions recorded yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-stoneLine/70">
              {transactions.map((tx) => {
                const c = companionById.get(tx.companion_id);
                return (
                  <li key={tx.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                    <div>
                      <p className="font-semibold text-ink">
                        {c?.name ?? 'Companion'} · {PAYMENT_LABELS[tx.method]}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Ref: <span className="font-mono">{tx.reference}</span> ·{' '}
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                      {tx.failure_reason && (
                        <p className="mt-0.5 text-xs text-brand">{tx.failure_reason}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl font-semibold text-ink">₹{tx.amount}</p>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          tx.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-800'
                            : tx.status === 'refunded'
                              ? 'bg-stone-100 text-stone-700'
                              : tx.status === 'failed'
                                ? 'bg-brand-soft text-brand'
                                : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {PAYMENT_STATUS_LABELS[tx.status]}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : loading ? (
        <div className="mt-10 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-stoneLine bg-white" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-stoneLine bg-white p-14 text-center">
          <Calendar className="mx-auto h-10 w-10 text-ink-muted/60" />
          <h2 className="mt-3 font-display text-2xl font-semibold text-ink">No bookings yet</h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Find a verified Chhattisgarh companion and request your first outing.
          </p>
          <button type="button" onClick={onExplore} className="btn-primary mt-6">
            Explore companions
          </button>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((b) => {
            const c = companionById.get(b.companion_id);
            return (
              <li
                key={b.id}
                className="editorial-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
              >
                {c && (
                  <img
                    src={c.photo_url}
                    alt={c.name}
                    className="h-20 w-20 shrink-0 rounded-xl bg-linen object-cover object-top"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl font-semibold text-ink">
                      {c ? c.name : 'Companion'}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${BOOKING_STATUS_STYLES[b.status]}`}
                    >
                      {b.status}
                    </span>
                    <span className="rounded-full bg-linen px-2.5 py-0.5 text-[11px] font-medium text-ink-soft">
                      {PAYMENT_LABELS[b.payment_method]} · {PAYMENT_STATUS_LABELS[b.payment_status]}
                    </span>
                  </div>
                  <div className="mt-2 grid gap-1.5 text-xs text-ink-secondary sm:grid-cols-2">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-ink-muted" /> {b.date} at {b.start_time}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-ink-muted" /> {b.hours} hours · {b.activity}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-ink-muted" /> {b.customer_name}
                    </span>
                    <span className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" /> {b.customer_email}
                    </span>
                  </div>
                  {b.payment_reference && (
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-muted">
                      <CreditCard className="h-3 w-3" /> Receipt Ref: {b.payment_reference}
                    </p>
                  )}
                  {b.note && <p className="mt-2 text-xs italic text-ink-muted">&ldquo;{b.note}&rdquo;</p>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
                  <p className="font-display text-2xl font-semibold text-ink">₹{b.total_price}</p>
                  <div className="flex items-center gap-2">
                    {c && (
                      <button
                        type="button"
                        onClick={() => onOpenCompanionChat(c.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-stoneLine bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-linen"
                      >
                        <MessageSquare className="h-3 w-3" /> Chat
                      </button>
                    )}
                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <button
                        type="button"
                        disabled={cancellingId === b.id}
                        onClick={async () => {
                          setCancellingId(b.id);
                          setActionError(null);
                          try {
                            await onCancelBooking(b.id);
                          } catch (err) {
                            setActionError(
                              err instanceof Error ? err.message : 'Failed to cancel booking.'
                            );
                          } finally {
                            setCancellingId(null);
                          }
                        }}
                        className="rounded-full border border-stoneLine px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand disabled:opacity-50"
                      >
                        {cancellingId === b.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
