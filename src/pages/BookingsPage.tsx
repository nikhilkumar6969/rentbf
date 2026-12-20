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
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-sm text-slate-600">Every platonic date you&apos;ve requested, in one place.</p>
        <div className="mt-10 rounded-2xl border border-dashed border-slate-200 bg-white/90 p-14 text-center">
          <Lock className="mx-auto h-10 w-10 text-rose-400" />
          <p className="mt-3 font-semibold text-slate-700">Sign in to view your bookings</p>
          <p className="mt-1 text-sm text-slate-500">
            Your booking history and payment receipts are private to your authenticated DUOZA account.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 rounded-full bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your platonic outings, receipts, and payment history.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              tab === 'bookings'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              tab === 'transactions'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Transactions ({transactions.length})
          </button>
        </div>
      </div>

      {(error || actionError) && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error ?? actionError}
        </div>
      )}

      {tab === 'transactions' ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {transactions.length === 0 ? (
            <div className="py-10 text-center">
              <Receipt className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">No payment transactions recorded yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transactions.map((tx) => {
                const c = companionById.get(tx.companion_id);
                return (
                  <li key={tx.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
                    <div>
                      <p className="font-bold text-slate-900">
                        {c?.name ?? 'Companion'} · {PAYMENT_LABELS[tx.method]}
                      </p>
                      <p className="text-xs text-slate-500">
                        Ref: <span className="font-mono">{tx.reference}</span> ·{' '}
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                      {tx.failure_reason && (
                        <p className="mt-0.5 text-xs text-rose-600">{tx.failure_reason}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-slate-900">₹{tx.amount}</p>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          tx.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.status === 'refunded'
                              ? 'bg-sky-50 text-sky-700'
                              : tx.status === 'failed'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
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
        <div className="mt-12 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-200 bg-white/80 p-14 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-600">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Find a verified Chhattisgarh companion and request your first outing.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 rounded-full bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600"
          >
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
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                {c && (
                  <img
                    src={c.photo_url}
                    alt={c.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover object-top"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900">{c ? c.name : 'Companion'}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${BOOKING_STATUS_STYLES[b.status]}`}
                    >
                      {b.status}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {PAYMENT_LABELS[b.payment_method]} · {PAYMENT_STATUS_LABELS[b.payment_status]}
                    </span>
                  </div>
                  <div className="mt-1.5 grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" /> {b.date} at {b.start_time}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" /> {b.hours} hours · {b.activity}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" /> {b.customer_name}
                    </span>
                    <span className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0" /> {b.customer_email}
                    </span>
                  </div>
                  {b.payment_reference && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <CreditCard className="h-3 w-3" /> Receipt Ref: {b.payment_reference}
                    </p>
                  )}
                  {b.note && <p className="mt-2 text-xs italic text-slate-500">&ldquo;{b.note}&rdquo;</p>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
                  <p className="text-lg font-extrabold text-slate-900">₹{b.total_price}</p>
                  <div className="flex items-center gap-2">
                    {c && (
                      <button
                        type="button"
                        onClick={() => onOpenCompanionChat(c.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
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
                        className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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
