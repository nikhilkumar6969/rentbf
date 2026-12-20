import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Flag,
  Globe,
  Heart,
  Lock,
  MapPin,
  Maximize2,
  MessageSquare,
  Send,
  Share2,
  ShieldAlert,
  Smartphone,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { CompanionCard } from '@/components/CompanionCard';
import {
  blockCompanion,
  createBooking,
  fetchChatMessages,
  fetchCompanionAvailability,
  fetchReviews,
  sendChatMessage,
  submitCompanionReview,
  submitSafetyReport,
} from '@/lib/api';
import type {
  AuthUser,
  Booking,
  ChatMessage,
  Companion,
  CompanionAvailability,
  Page,
  PaymentMethod,
  Review,
} from '@/types';

interface CompanionPageProps {
  companion: Companion;
  allCompanions: Companion[];
  recentlyViewedIds: string[];
  favourites: string[];
  isFavourite: boolean;
  user: AuthUser | null;
  authenticated: boolean;
  bookings: Booking[];
  initialOpenChat?: boolean;
  onToggleFavourite: (id: string) => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'info') => void;
  onViewCompanion: (id: string) => void;
  onRequireAuth: () => void;
  onBack: () => void;
  onBooked: () => void;
  onBlocked: (companionId: string) => void;
  onCompanionUpdated: () => void;
  onRefreshNotifications: () => void;
  onNavigate: (page: Page) => void;
}

const activities = [
  'Café & coffee meetup',
  'Dinner date (public restaurant)',
  'Wedding / sangeet plus-one',
  'Evening Marine Drive / park walk',
  'Movie & mall outing',
  'Cultural event / family function',
];

const timeSlots = ['10:00', '11:30', '13:00', '15:00', '17:00', '18:30', '20:00'];

const REPORT_REASONS = [
  'Non-platonic or sexual solicitation',
  'Illegal activity or safety threat',
  'Harassment or disrespectful conduct',
  'Fake profile or misrepresentation',
  'Other safety concern',
] as const;

export function CompanionPage({
  companion,
  allCompanions,
  recentlyViewedIds,
  favourites,
  isFavourite,
  user,
  authenticated,
  bookings,
  initialOpenChat = false,
  onToggleFavourite,
  onNotify,
  onViewCompanion,
  onRequireAuth,
  onBack,
  onBooked,
  onBlocked,
  onCompanionUpdated,
  onRefreshNotifications,
  onNavigate,
}: CompanionPageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [availability, setAvailability] = useState<CompanionAvailability | null>(null);
  const [step, setStep] = useState<'details' | 'payment' | 'done'>('details');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const [form, setForm] = useState({
    customerName: user?.name ?? '',
    customerEmail: user?.email ?? '',
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    startTime: '17:00',
    hours: 3,
    activity: activities[0],
    note: '',
    platonicAgreed: false,
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Review state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  // Chat state
  const [showChat, setShowChat] = useState(initialOpenChat);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Report & Block state
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState<string | null>(null);
  const [safetyError, setSafetyError] = useState<string | null>(null);

  useEffect(() => {
    if (initialOpenChat) setShowChat(true);
  }, [initialOpenChat]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name,
        customerEmail: prev.customerEmail || user.email,
      }));
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoadingReviews(true);
    fetchReviews(companion.id)
      .then((r) => active && setReviews(r))
      .catch(() => active && setReviews([]))
      .finally(() => active && setLoadingReviews(false));
    return () => {
      active = false;
    };
  }, [companion.id]);

  useEffect(() => {
    if (!form.date) return;
    let active = true;
    fetchCompanionAvailability(companion.id, form.date)
      .then((a) => active && setAvailability(a))
      .catch(() => active && setAvailability(null));
    return () => {
      active = false;
    };
  }, [companion.id, form.date]);

  const loadChat = useCallback(async () => {
    if (!authenticated || !showChat) return;
    try {
      const list = await fetchChatMessages(companion.id);
      setMessages(list);
    } catch {
      // ignore transient errors
    }
  }, [authenticated, companion.id, showChat]);

  useEffect(() => {
    void loadChat();
    if (!showChat || !authenticated) return;
    const timer = window.setInterval(() => {
      void loadChat();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [loadChat, showChat, authenticated]);

  const total = companion.hourly_rate * form.hours;
  const isVerified = companion.verification_status === 'verified';
  const canLeaveReview =
    authenticated &&
    bookings.some(
      (b) =>
        b.companion_id === companion.id &&
        (b.status === 'confirmed' || b.status === 'completed')
    );

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!companion.is_available) {
      setError(`${companion.name} has paused new bookings right now.`);
      return;
    }
    if (form.customerName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.date) {
      setError('Please select a date for your outing.');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (form.date < today) {
      setError('Booking date cannot be in the past.');
      return;
    }
    if (!form.platonicAgreed) {
      setError('Please confirm that this booking is strictly platonic and in a public setting.');
      return;
    }
    setStep('payment');
  };

  const handleConfirmBookingAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (paymentMethod === 'upi') {
      if (!/^[\w.-]{2,}@[\w.-]{2,}$/.test(upiId.trim())) {
        setError('Please enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl).');
        return;
      }
    } else if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12 || digits.length > 19) {
        setError('Please enter a valid 12–19 digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setError('Enter card expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setError('Enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await createBooking({
        companionId: companion.id,
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        date: form.date,
        startTime: form.startTime,
        hours: form.hours,
        activity: form.activity,
        note: form.note.trim() || null,
        paymentMethod,
        ...(paymentMethod === 'upi' ? { upiId: upiId.trim() } : {}),
        ...(paymentMethod === 'card'
          ? { cardLast4: cardNumber.replace(/\D/g, '').slice(-4) }
          : {}),
        platonicAgreed: true,
      });
      setCreatedBooking(created);
      setStep('done');
      onRefreshNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);
    if (reviewComment.trim().length < 5) {
      setReviewError('Please write at least 5 characters.');
      return;
    }
    setReviewBusy(true);
    try {
      const created = await submitCompanionReview(companion.id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setReviewComment('');
      setReviewSuccess('Thank you! Your verified review has been published.');
      onCompanionUpdated();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not publish review.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setChatBusy(true);
    setChatError(null);
    try {
      const msg = await sendChatMessage({
        companionId: companion.id,
        body: chatText.trim(),
      });
      setMessages((prev) => [...prev, msg]);
      setChatText('');
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setChatBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSafetyError(null);
    if (reportDetails.trim().length < 10) {
      setSafetyError('Please provide at least 10 characters describing your concern.');
      return;
    }
    try {
      const res = await submitSafetyReport({
        companionId: companion.id,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setReportStatus(res.message);
      setReportDetails('');
    } catch (err) {
      setSafetyError(err instanceof Error ? err.message : 'Could not submit report.');
    }
  };

  const handleBlock = async () => {
    if (!authenticated) {
      onRequireAuth();
      return;
    }
    setSafetyError(null);
    try {
      await blockCompanion(companion.id);
      onBlocked(companion.id);
    } catch (err) {
      setSafetyError(err instanceof Error ? err.message : 'Could not block companion.');
    }
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const handleShareProfile = async () => {
    const shareUrl = `${window.location.origin}/companion/${companion.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      onNotify('Profile link copied to clipboard', 'success');
    } catch {
      onNotify('Copy link from the browser address bar', 'info');
    }
  };

  const relatedCompanions = allCompanions
    .filter((c) => c.id !== companion.id)
    .sort((a, b) => {
      const aScore =
        (a.city === companion.city ? 2 : 0) +
        a.interests.filter((i) => companion.interests.includes(i)).length;
      const bScore =
        (b.city === companion.city ? 2 : 0) +
        b.interests.filter((i) => companion.interests.includes(i)).length;
      return bScore - aScore || b.rating - a.rating;
    })
    .slice(0, 4);

  const recentlyViewedCompanions = recentlyViewedIds
    .filter((id) => id !== companion.id)
    .map((id) => allCompanions.find((c) => c.id === id))
    .filter((c): c is Companion => Boolean(c))
    .slice(0, 4);

  const inputCls =
    'input-editorial';

  return (
    <div className="editorial-container py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back to explore
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareProfile}
            className="inline-flex items-center gap-1.5 rounded-full border border-stoneLine bg-white px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
          >
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
          <button
            type="button"
            onClick={() => onToggleFavourite(companion.id)}
            aria-pressed={isFavourite}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isFavourite
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-stoneLine bg-white text-ink hover:border-ink'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavourite ? 'fill-current' : ''}`} />
            {isFavourite ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_430px]">
        <div>
          <div className="editorial-card overflow-hidden">
            <div className="group relative aspect-[4/3] bg-linen sm:aspect-[2/1]">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={`Zoom portrait of ${companion.name}`}
                className="block h-full w-full text-left"
              >
                <img
                  src={companion.photo_url}
                  alt={`${companion.name} in ${companion.city}`}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
                />
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Expand portrait"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-subtle backdrop-blur transition-colors hover:bg-ink hover:text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <div className="pointer-events-none hidden sm:block sm:absolute sm:inset-x-0 sm:bottom-0 sm:bg-gradient-to-t sm:from-ink/85 sm:via-ink/40 sm:to-transparent sm:p-7">
                <h1 className="flex flex-wrap items-center gap-2 font-display text-4xl font-semibold text-white">
                  <span>
                    {companion.name}, {companion.age}
                  </span>
                  {isVerified && <BadgeCheck className="h-6 w-6 shrink-0 text-emerald-300" />}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-white/90">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" /> {companion.city}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
                    {Number(companion.rating).toFixed(1)} ({companion.reviews_count} reviews)
                  </span>
                  <span className="flex items-center gap-1">
                    <Globe className="h-4 w-4" /> {companion.languages.join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 sm:hidden">
              <div className="flex items-center justify-between gap-2">
                <h1 className="text-2xl font-extrabold text-ink">
                  {companion.name}, {companion.age}
                </h1>
                {isVerified ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    Pending ID
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand" /> {companion.city}
                </span>
                <span className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(companion.rating).toFixed(1)} ({companion.reviews_count} reviews)
                </span>
                <span className="flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5 text-ink-muted" /> {companion.languages.join(', ')}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-stoneLine bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-ink">About {companion.name}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!authenticated) {
                      onRequireAuth();
                      return;
                    }
                    setShowChat((s) => !s);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand hover:bg-rose-100"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {showChat ? 'Hide chat' : 'Message companion'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReport((s) => !s);
                    setReportStatus(null);
                    setSafetyError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-stoneLine px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-canvas"
                >
                  <Flag className="h-3.5 w-3.5" /> Report
                </button>
                <button
                  type="button"
                  onClick={handleBlock}
                  className="inline-flex items-center gap-1 rounded-full border border-stoneLine px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand"
                >
                  <Ban className="h-3.5 w-3.5" /> Block
                </button>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{companion.bio}</p>

            <div className="mt-4 grid gap-3 rounded-xl bg-canvas p-3.5 text-xs text-ink-soft sm:grid-cols-2">
              <div>
                <p className="font-semibold text-ink">Availability</p>
                <p className="mt-0.5">
                  {companion.is_available
                    ? `${companion.available_days.join(', ')} · ${companion.available_hours}`
                    : 'Currently paused for new requests'}
                </p>
              </div>
              <div>
                <p className="font-semibold text-ink">Verification</p>
                <p className="mt-0.5">
                  {companion.id_doc_type && isVerified
                    ? `Verified via ${companion.id_doc_type} (••••${companion.id_doc_last4})`
                    : 'Verification review in progress'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {companion.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-soft px-3 py-1 text-xs font-medium text-brand"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {safetyError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-xs font-medium text-brand"
            >
              {safetyError}
            </div>
          )}

          {showReport && (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
              <h3 className="flex items-center gap-2 font-bold text-ink">
                <Flag className="h-4 w-4 text-brand" /> Report {companion.name}
              </h3>
              {reportStatus ? (
                <p className="mt-2 text-sm font-medium text-emerald-700">{reportStatus}</p>
              ) : (
                <form noValidate onSubmit={handleReportSubmit} className="mt-3 space-y-3">
                  <select
                    aria-label="Report reason"
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className={inputCls}
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    aria-label="Report details"
                    placeholder="Describe what happened (min 10 characters)…"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    className={inputCls}
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
                    >
                      Submit safety report
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReport(false)}
                      className="rounded-full px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {showChat && authenticated && (
            <div className="mt-6 editorial-card p-6">
              <div className="flex items-center justify-between border-b border-stoneLine/70 pb-3">
                <h2 className="flex items-center gap-2 font-bold text-ink">
                  <MessageSquare className="h-4 w-4 text-brand" /> Chat with {companion.name}
                </h2>
                <span className="text-[11px] font-medium text-emerald-700">
                  Moderated · Platonic Only
                </span>
              </div>
              <p className="mt-2 rounded-xl bg-canvas px-3 py-2 text-[11px] text-ink-secondary">
                Discuss public meeting venues, timing, and attire. Never share financial OTPs or
                solicit non-platonic services.
              </p>

              <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-muted">
                    No messages yet. Say hello to plan your outing in {companion.city}.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_role === user?.role;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isMine
                              ? 'bg-brand text-white'
                              : 'bg-linen text-ink-soft'
                          }`}
                        >
                          <p className="font-semibold opacity-80">{m.sender_name}</p>
                          <p className="mt-0.5">{m.body}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {chatError && <p className="mt-2 text-xs text-brand">{chatError}</p>}

              <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
                <input
                  type="text"
                  aria-label="Write a message"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={`Message ${companion.name}…`}
                  className={inputCls}
                />
                <button
                  type="submit"
                  disabled={chatBusy || !chatText.trim()}
                  aria-label="Send message"
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> Send
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-stoneLine bg-white p-6">
            <h2 className="font-bold text-ink">What clients say</h2>
            {canLeaveReview && (
              <form
                noValidate
                onSubmit={handleSubmitReview}
                className="mt-4 space-y-3 rounded-2xl border border-stoneLine bg-canvas p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink-soft">Leave a verified review</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`Rate ${n} stars`}
                        onClick={() => setReviewRating(n)}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  aria-label="Review comment"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share how your platonic outing went…"
                  className={inputCls}
                />
                {reviewError && <p className="text-xs text-brand">{reviewError}</p>}
                {reviewSuccess && <p className="text-xs text-emerald-700">{reviewSuccess}</p>}
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className="rounded-full bg-brand px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  {reviewBusy ? 'Publishing…' : 'Publish review'}
                </button>
              </form>
            )}

            {loadingReviews ? (
              <p className="mt-3 text-sm text-ink-muted">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">No reviews yet — be the first to book.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-xl bg-canvas p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-ink-soft">{r.author_name}</p>
                      <span className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-stoneLine bg-white p-6 shadow-xl shadow-card">
            <div className="flex items-baseline justify-between">
              <p>
                <span className="text-2xl font-extrabold text-ink">
                  ₹{companion.hourly_rate}
                </span>
                <span className="text-sm text-ink-muted"> / hour</span>
              </p>
              <span
                className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isVerified
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                <BadgeCheck className="h-3.5 w-3.5" />
                {isVerified ? 'ID Verified' : 'Verification Pending'}
              </span>
            </div>

            {!companion.is_available && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {companion.name} has temporarily paused accepting new bookings.
              </div>
            )}

            {!authenticated ? (
              <div className="mt-6 rounded-xl border border-stoneLine bg-canvas p-5 text-center">
                <Lock className="mx-auto h-7 w-7 text-brand" />
                <p className="mt-2 text-sm font-semibold text-ink-soft">
                  Sign in to book {companion.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  All bookings require an 18+ verified DUOZA account and platonic conduct consent.
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="mt-4 w-full rounded-full bg-brand py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover"
                >
                  Sign in or create 18+ account
                </button>
              </div>
            ) : step === 'done' && createdBooking ? (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="mt-2 text-base font-bold text-emerald-900">
                  Booking &amp; Payment Confirmed!
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {companion.name} will confirm your {createdBooking.date} ({createdBooking.start_time})
                  outing shortly.
                </p>
                {createdBooking.payment_reference && (
                  <p className="mt-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-mono font-semibold text-emerald-900">
                    Ref: {createdBooking.payment_reference} · ₹{createdBooking.total_price}
                  </p>
                )}
                <button
                  type="button"
                  onClick={onBooked}
                  className="mt-4 w-full rounded-full bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  View my bookings
                </button>
              </div>
            ) : step === 'payment' ? (
              <form noValidate onSubmit={handleConfirmBookingAndPay} className="mt-5 space-y-4">
                <div className="flex items-center justify-between border-b border-stoneLine/70 pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setError(null);
                    }}
                    className="flex items-center gap-1 text-xs font-semibold text-ink-secondary hover:text-brand"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Edit details
                  </button>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    Step 2 of 2 · Payment
                  </span>
                </div>

                <div className="rounded-xl bg-canvas p-3 text-xs text-ink-soft">
                  <p className="font-bold text-ink">{form.activity}</p>
                  <p className="mt-0.5">
                    {form.date} at {form.startTime} · {form.hours} hrs in {companion.city}
                  </p>
                  <p className="mt-1.5 flex justify-between border-t border-stoneLine pt-1.5 font-bold text-ink">
                    <span>Total Payable</span>
                    <span>₹{total}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'upi' as const, label: 'UPI', icon: Smartphone },
                    { id: 'card' as const, label: 'Card', icon: CreditCard },
                    { id: 'pay_at_meetup' as const, label: 'At Meetup', icon: Wallet },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(m.id);
                        setError(null);
                      }}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-semibold transition-colors ${
                        paymentMethod === m.id
                          ? 'border-brand bg-brand-soft text-brand'
                          : 'border-stoneLine bg-white text-ink-secondary hover:bg-canvas'
                      }`}
                    >
                      <m.icon className="h-4 w-4" />
                      {m.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'upi' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-secondary">
                      UPI ID (GPay / PhonePe / Paytm)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className={inputCls}
                    />
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={19}
                      aria-label="Card number"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="Card number (16 digits)"
                      className={inputCls}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={5}
                        aria-label="Card expiry"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className={inputCls}
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        aria-label="CVV"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="CVV"
                        className={inputCls}
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'pay_at_meetup' && (
                  <p className="rounded-xl border border-stoneLine bg-canvas p-3 text-xs text-ink-secondary">
                    No upfront charge. Pay ₹{total} directly via UPI at the start of your public
                    meetup in {companion.city}.
                  </p>
                )}

                {error && (
                  <p role="alert" className="rounded-xl bg-brand-soft px-3 py-2 text-xs font-medium text-brand">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-brand py-3 text-sm font-semibold text-white shadow-lg shadow-subtle hover:bg-brand-hover disabled:opacity-50"
                >
                  {submitting
                    ? 'Processing…'
                    : paymentMethod === 'pay_at_meetup'
                      ? `Confirm booking (₹${total} at meetup)`
                      : `Pay ₹${total} & book`}
                </button>
              </form>
            ) : (
              <form noValidate onSubmit={handleContinueToPayment} className="mt-5 space-y-3.5">
                <input
                  type="text"
                  aria-label="Your name"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Your full name"
                  className={inputCls}
                />
                <input
                  type="email"
                  aria-label="Your email"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  placeholder="Your email"
                  className={inputCls}
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-medium text-ink-secondary">
                      <Calendar className="h-3 w-3" /> Date
                    </label>
                    <input
                      type="date"
                      aria-label="Booking date"
                      min={new Date().toISOString().slice(0, 10)}
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-medium text-ink-secondary">
                      <Clock className="h-3 w-3" /> Start time
                    </label>
                    <select
                      aria-label="Start time"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      className={inputCls}
                    >
                      {timeSlots.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {availability && availability.bookedSlots.length > 0 && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                    Already booked on {form.date}:{' '}
                    {availability.bookedSlots
                      .map((s) => `${s.start_time} (${s.hours}h)`)
                      .join(', ')}
                  </p>
                )}

                <select
                  aria-label="Activity"
                  value={form.activity}
                  onChange={(e) => setForm({ ...form, activity: e.target.value })}
                  className={inputCls}
                >
                  {activities.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <div>
                  <label className="flex items-center justify-between text-sm text-ink-secondary">
                    Duration
                    <span className="font-semibold text-ink-soft">{form.hours} hours</span>
                  </label>
                  <input
                    type="range"
                    aria-label="Booking duration in hours"
                    min={1}
                    max={12}
                    value={form.hours}
                    onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
                    className="mt-1.5 w-full accent-brand"
                  />
                </div>
                <textarea
                  rows={2}
                  aria-label="Public venue and notes"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder={`Preferred public venue in ${companion.city} & notes (optional)`}
                  className={`${inputCls} resize-none`}
                />

                <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-950">
                  <input
                    type="checkbox"
                    checked={form.platonicAgreed}
                    onChange={(e) => setForm({ ...form, platonicAgreed: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                  <span>
                    I understand this is a <strong>strictly platonic, non-sexual</strong> social
                    outing in a public venue. Read{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('safety')}
                      className="font-semibold underline hover:text-brand"
                    >
                      Safety Rules
                    </button>
                    .
                  </span>
                </label>

                <div className="flex items-center justify-between border-t border-stoneLine/70 pt-3 text-sm">
                  <span className="text-ink-secondary">
                    ₹{companion.hourly_rate} × {form.hours} hrs
                  </span>
                  <span className="text-xl font-extrabold text-ink">₹{total}</span>
                </div>

                {error && (
                  <p role="alert" className="rounded-xl bg-brand-soft px-3 py-2 text-xs font-medium text-brand">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!companion.is_available}
                  className="btn-primary w-full py-3.5"
                >
                  Continue to payment · ₹{total}
                </button>
                <p className="flex items-center justify-center gap-1 text-[11px] text-ink-muted">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600" /> 18+ only · Public venues in Chhattisgarh
                </p>
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* Related Companions */}
      {relatedCompanions.length > 0 && (
        <section className="mt-16 border-t border-stoneLine pt-12">
          <p className="editorial-eyebrow">Similar Profiles</p>
          <h2 className="editorial-heading mt-1 text-3xl sm:text-4xl">
            More companions in Chhattisgarh
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedCompanions.map((c) => (
              <CompanionCard
                key={c.id}
                companion={c}
                isFavourite={favourites.includes(c.id)}
                onToggleFavourite={onToggleFavourite}
                onView={onViewCompanion}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Companions */}
      {recentlyViewedCompanions.length > 0 && (
        <section className="mt-14 border-t border-stoneLine pt-12">
          <p className="editorial-eyebrow">Your History</p>
          <h2 className="editorial-heading mt-1 text-3xl">Recently viewed</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewedCompanions.map((c) => (
              <CompanionCard
                key={c.id}
                companion={c}
                isFavourite={favourites.includes(c.id)}
                onToggleFavourite={onToggleFavourite}
                onView={onViewCompanion}
              />
            ))}
          </div>
        </section>
      )}

      {/* Portrait Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Portrait of ${companion.name}`}
        >
          <button
            type="button"
            aria-label="Close portrait view"
            onClick={() => setLightboxOpen(false)}
            className="animate-fade-in fixed inset-0 bg-ink/80 backdrop-blur-sm"
          />
          <div className="animate-modal-in relative max-h-[90vh] max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-ink shadow-elevated">
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close zoom"
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={companion.photo_url}
              alt={`${companion.name} portrait`}
              className="max-h-[85vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
