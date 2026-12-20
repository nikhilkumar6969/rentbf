import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  XCircle,
} from 'lucide-react';
import {
  fetchChatMessages,
  fetchChatThreads,
  fetchCompanionBookings,
  fetchCompanionProfile,
  sendChatMessage,
  submitCompanionVerification,
  updateCompanionBookingStatus,
  updateCompanionProfile,
  uploadImageFile,
} from '@/lib/api';
import { BOOKING_STATUS_STYLES } from '@/lib/bookingStatus';
import type { AuthUser, Booking, ChatMessage, ChatThreadSummary, Companion } from '@/types';

interface CompanionPortalPageProps {
  user: AuthUser;
  onCompanionsChanged: () => void;
}

const CG_CITIES = [
  'Raipur',
  'Bilaspur',
  'Durg-Bhilai',
  'Korba',
  'Raigarh',
  'Jagdalpur',
  'Ambikapur',
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function CompanionPortalPage({ user, onCompanionsChanged }: CompanionPortalPageProps) {
  const [profile, setProfile] = useState<Companion | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [activeThreadUserId, setActiveThreadUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Editable profile fields
  const [name, setName] = useState('');
  const [age, setAge] = useState('25');
  const [city, setCity] = useState('Raipur');
  const [hourlyRate, setHourlyRate] = useState('699');
  const [photoUrl, setPhotoUrl] = useState('');
  const [bio, setBio] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [availableDays, setAvailableDays] = useState<string[]>([...WEEKDAYS]);
  const [availableHours, setAvailableHours] = useState('10:00 - 21:00');
  const [isAvailable, setIsAvailable] = useState(true);

  // ID Verification fields
  const [idDocType, setIdDocType] = useState<'Aadhaar' | 'PAN' | 'Driving License' | 'Passport'>('Aadhaar');
  const [idDocLast4, setIdDocLast4] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prof, bks, ths] = await Promise.all([
        fetchCompanionProfile(),
        fetchCompanionBookings(),
        fetchChatThreads(),
      ]);
      setProfile(prof);
      setName(prof.name);
      setAge(String(prof.age));
      setCity(prof.city);
      setHourlyRate(String(prof.hourly_rate));
      setPhotoUrl(prof.photo_url);
      setBio(prof.bio);
      setInterestsText(prof.interests.join(', '));
      setLanguagesText(prof.languages.join(', '));
      setAvailableDays(prof.available_days?.length ? prof.available_days : [...WEEKDAYS]);
      setAvailableHours(prof.available_hours || '10:00 - 21:00');
      setIsAvailable(prof.is_available);
      if (prof.id_doc_type && ['Aadhaar', 'PAN', 'Driving License', 'Passport'].includes(prof.id_doc_type)) {
        setIdDocType(prof.id_doc_type as typeof idDocType);
      }
      if (prof.id_doc_last4) setIdDocLast4(prof.id_doc_last4);
      setBookings(bks);
      setThreads(ths);
      if (ths.length > 0 && !activeThreadUserId) {
        setActiveThreadUserId(ths[0].user_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load companion portal.');
    } finally {
      setLoading(false);
    }
  }, [activeThreadUserId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!profile || !activeThreadUserId) return;
    fetchChatMessages(profile.id, activeThreadUserId)
      .then(setMessages)
      .catch(() => {});
  }, [profile, activeThreadUserId]);

  const toggleDay = (day: string) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const url = await uploadImageFile(file);
      setPhotoUrl(url);
      const updated = await updateCompanionProfile({ photo_url: url });
      setProfile(updated);
      onCompanionsChanged();
      setMessage('Profile photo uploaded and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const interests = interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const languages = languagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await updateCompanionProfile({
        name: name.trim(),
        age: Number(age) || 25,
        city: city.trim(),
        hourly_rate: Number(hourlyRate) || 699,
        photo_url: photoUrl.trim(),
        bio: bio.trim(),
        interests,
        languages: languages.length ? languages : ['Hindi', 'English'],
        available_days: availableDays,
        available_hours: availableHours.trim() || '10:00 - 21:00',
        is_available: isAvailable,
      });
      setProfile(updated);
      setMessage('Profile & availability updated and published to DUOZA.');
      onCompanionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!/^\d{4}$/.test(idDocLast4.trim())) {
      setError('Please enter the last 4 digits of your government ID.');
      return;
    }
    setSaving(true);
    try {
      const updated = await submitCompanionVerification({
        idDocType,
        idDocLast4: idDocLast4.trim(),
      });
      setProfile(updated);
      setMessage('Identity verification details submitted for Admin review.');
      onCompanionsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit verification.');
    } finally {
      setSaving(false);
    }
  };

  const handleBookingStatus = async (id: string, status: Booking['status']) => {
    setBusyBookingId(id);
    setError(null);
    try {
      const updated = await updateCompanionBookingStatus(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !activeThreadUserId || !replyText.trim()) return;
    try {
      const msg = await sendChatMessage({
        companionId: profile.id,
        customerUserId: activeThreadUserId,
        body: replyText.trim(),
      });
      setMessages((prev) => [...prev, msg]);
      setReplyText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reply.');
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
            <Sparkles className="h-3.5 w-3.5" /> Companion Portal
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome, {profile?.name ?? user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Update your Chhattisgarh profile, photo, availability, ID verification, and bookings.
          </p>
        </div>
        {profile && (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <img
              src={profile.photo_url}
              alt={profile.name}
              className="h-11 w-11 rounded-xl object-cover object-top"
            />
            <div className="text-sm">
              <p className="font-bold text-slate-900">₹{profile.hourly_rate}/hr</p>
              <p className="text-xs text-slate-500">
                ★ {Number(profile.rating).toFixed(1)} · {profile.city} ·{' '}
                <span className="capitalize font-semibold">{profile.verification_status}</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-white/70" />
          <div className="h-80 animate-pulse rounded-2xl bg-white/70" />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Your public profile</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Changes appear immediately in Explore and on your profile page.
              </p>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Display name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Age</label>
                    <input
                      type="number"
                      min={18}
                      max={99}
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">City</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className={inputCls}
                    >
                      {CG_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Rate (₹/hr)</label>
                    <input
                      type="number"
                      min={200}
                      max={10000}
                      required
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-medium text-slate-600">Profile photo</label>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-rose-600 hover:underline">
                      <Upload className="h-3 w-3" /> Upload image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                    placeholder="https://... or /uploads/..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Bio</label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Interests (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={interestsText}
                    onChange={(e) => setInterestsText(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Languages (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={languagesText}
                    onChange={(e) => setLanguagesText(e.target.value)}
                    className={inputCls}
                  />
                </div>

                <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>Accepting new bookings</span>
                    <input
                      type="checkbox"
                      checked={isAvailable}
                      onChange={(e) => setIsAvailable(e.target.checked)}
                      className="h-4 w-4 accent-rose-500"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((day) => {
                      const active = availableDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            active
                              ? 'bg-rose-500 text-white'
                              : 'border border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    aria-label="Available hours"
                    value={availableHours}
                    onChange={(e) => setAvailableHours(e.target.value)}
                    placeholder="e.g. 10:00 - 21:00"
                    className={inputCls}
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-500 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" /> Identity Verification
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    profile?.verification_status === 'verified'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {profile?.verification_status === 'verified' && <BadgeCheck className="h-3.5 w-3.5" />}
                  {profile?.verification_status ?? 'pending'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Submit your government ID document type and last 4 digits for Admin verification.
              </p>
              <form noValidate onSubmit={handleSubmitVerification} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    aria-label="ID document type"
                    value={idDocType}
                    onChange={(e) => setIdDocType(e.target.value as typeof idDocType)}
                    className={inputCls}
                  >
                    <option value="Aadhaar">Aadhaar</option>
                    <option value="PAN">PAN</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Passport">Passport</option>
                  </select>
                  <input
                    type="text"
                    maxLength={4}
                    inputMode="numeric"
                    aria-label="Last 4 digits of ID"
                    placeholder="Last 4 digits"
                    value={idDocLast4}
                    onChange={(e) => setIdDocLast4(e.target.value.replace(/\D/g, ''))}
                    className={inputCls}
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  Submit / Update ID Verification
                </button>
              </form>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Incoming booking requests</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {bookings.length} {bookings.length === 1 ? 'request' : 'requests'} assigned to you
                </p>
              </div>

              {bookings.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
                  <Calendar className="mx-auto h-9 w-9 text-slate-300" />
                  <p className="mt-2 font-medium text-slate-600">No booking requests yet</p>
                  <p className="mt-1 text-xs text-slate-400">
                    When customers book you, their requests will appear here for confirmation.
                  </p>
                </div>
              ) : (
                <ul className="mt-5 space-y-3.5">
                  {bookings.map((b) => (
                    <li
                      key={b.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{b.activity}</span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${BOOKING_STATUS_STYLES[b.status]}`}
                            >
                              {b.status}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" /> {b.date} at {b.start_time}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" /> {b.hours} hrs
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="h-3.5 w-3.5" /> {b.customer_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5" /> {b.customer_email}
                            </span>
                          </div>
                          {b.note && (
                            <p className="mt-2 text-xs italic text-slate-500">&ldquo;{b.note}&rdquo;</p>
                          )}
                        </div>
                        <p className="text-lg font-extrabold text-slate-900">₹{b.total_price}</p>
                      </div>

                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/80 pt-3">
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() => handleBookingStatus(b.id, 'confirmed')}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Confirm
                            </button>
                          )}
                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() => handleBookingStatus(b.id, 'completed')}
                              className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyBookingId === b.id}
                            onClick={() => handleBookingStatus(b.id, 'cancelled')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Decline / Cancel
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <MessageSquare className="h-5 w-5 text-rose-500" /> Customer Messages
              </h2>
              {threads.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">No customer messages yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {threads.map((t) => (
                      <button
                        key={t.user_id}
                        type="button"
                        onClick={() => setActiveThreadUserId(t.user_id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                          activeThreadUserId === t.user_id
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {t.customer_name} ({t.message_count})
                      </button>
                    ))}
                  </div>
                  <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.sender_role === 'companion' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs ${
                            m.sender_role === 'companion'
                              ? 'bg-rose-500 text-white'
                              : 'bg-white text-slate-800 shadow-sm'
                          }`}
                        >
                          <p className="font-semibold opacity-80">{m.sender_name}</p>
                          <p>{m.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendReply} className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      className={inputCls}
                    />
                    <button
                      type="submit"
                      disabled={!replyText.trim()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" /> Reply
                    </button>
                  </form>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
