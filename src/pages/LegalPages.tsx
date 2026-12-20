import { useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText, Lock, Mail, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { submitContactForm } from '@/lib/api';
import type { Page } from '@/types';

interface LegalPageProps {
  onNavigate: (page: Page) => void;
}

export function TermsPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-rose-600">
          <FileText className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Legal Terms</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Terms of Service</h1>
        <p className="mt-2 text-xs text-slate-500">
          Effective December 2026 · Applicable across Chhattisgarh, India
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-bold text-slate-900">1. Strictly Platonic Social Companionship</h2>
            <p className="mt-1">
              DUOZA Chhattisgarh is a platonic social companionship marketplace. All bookings are
              limited to public social outings—such as cafés, restaurants, family functions,
              weddings, cultural festivals, shopping malls, and tourist sightseeing across Raipur,
              Bilaspur, Durg-Bhilai, Korba, Raigarh, Jagdalpur, and Ambikapur. Sexual services,
              intimacy-for-hire, escorting, or any illegal activity under Indian law are strictly
              prohibited.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-slate-900">2. 18+ Age Requirement</h2>
            <p className="mt-1">
              Both clients and companions must be at least 18 years of age. By registering, you
              confirm that you are legally an adult in India and have provided accurate identity
              information.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-slate-900">3. Public Venue &amp; Conduct Rules</h2>
            <p className="mt-1">
              Meetups must begin in well-lit public places. Neither party may pressure the other
              into private residences, alcohol/substance consumption, or boundary violations. Either
              party may end an outing immediately if safety boundaries are disrespected.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-slate-900">4. Payments, Cancellations &amp; Refunds</h2>
            <p className="mt-1">
              Hourly rates are displayed transparently in INR (₹). Bookings cancelled prior to
              completion trigger automatic refund status for prepaid UPI/Card bookings.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-rose-600">
          <Lock className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Privacy &amp; Data Protection</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-xs text-slate-500">
          Compliant with India&apos;s Digital Personal Data Protection (DPDP) Principles
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-bold text-slate-900">1. Data We Collect</h2>
            <p className="mt-1">
              We collect your name, email address, booking preferences, and (for companions)
              government ID document type and last 4 digits solely for safety verification. Full
              Aadhaar or card numbers are never stored in plain text.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-slate-900">2. Security Controls</h2>
            <p className="mt-1">
              Passwords are salted and hashed with Argon2id. Sessions use HttpOnly SameSite=Lax
              cookies backed by SHA-256 HMAC tokens. Optional TOTP 2FA and WebAuthn Passkeys are
              available for every user.
            </p>
          </section>
          <section>
            <h2 className="font-bold text-slate-900">3. Chat &amp; Safety Reports</h2>
            <p className="mt-1">
              In-app messages and safety reports are retained only to coordinate bookings, resolve
              disputes, and protect community safety. We never sell personal data to third parties.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function SafetyPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2 text-emerald-600">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Trust &amp; Safety</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Safety &amp; Platonic Companionship Policy
        </h1>

        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-bold">
            <ShieldAlert className="h-4 w-4 text-amber-700" /> Zero-Tolerance Platonic Policy
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            DUOZA provides strictly platonic companionship only. Any solicitation of sexual,
            escort, or illegal services leads to immediate account termination and safety escalation.
          </p>
        </div>

        <ul className="mt-6 space-y-4 text-sm text-slate-700">
          <li className="rounded-xl bg-slate-50 p-4">
            <strong className="text-slate-900">1. Identity Verification:</strong> Companions
            submit government ID verification (Aadhaar, PAN, or Driving License) reviewed by DUOZA
            administrators before receiving the &ldquo;ID Verified&rdquo; badge.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong className="text-slate-900">2. Public Venues First:</strong> Meet at cafés,
            malls (Magneto, Ambuja, Rama Magneto, Surya Treasure Island), Marine Drive, or family
            event venues. Share your live itinerary with a trusted friend or family member.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong className="text-slate-900">3. One-Click Report &amp; Block:</strong> Every
            companion profile includes Report and Block actions. Blocking immediately hides the
            profile and disables bookings and messages.
          </li>
          <li className="rounded-xl bg-slate-50 p-4">
            <strong className="text-slate-900">4. Emergency Helpline (India):</strong> In any
            immediate physical danger, dial <strong>112</strong> (National Emergency),{' '}
            <strong>1091</strong> (Women Helpline), or <strong>100</strong> (Police).
          </li>
        </ul>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="rounded-full bg-rose-500 px-5 py-2.5 text-xs font-semibold text-white hover:bg-rose-600"
          >
            Browse verified companions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Contact Safety Team
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactPage({ onNavigate }: LegalPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Raipur');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 3 || message.trim().length < 10) {
      setError('Please enter a subject and a message of at least 10 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await submitContactForm({
        name: name.trim(),
        email: email.trim(),
        city,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(res.message);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-rose-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Contact Support &amp; Safety</h1>
        <p className="mt-1 text-sm text-slate-600">
          Questions about bookings, refunds, ID verification, or safety in Chhattisgarh? Reach our team.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
            <Mail className="h-5 w-5 text-rose-500" />
            <div>
              <p className="font-bold text-slate-900">Email Support</p>
              <p>support@duoza.in · safety@duoza.in</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
            <Phone className="h-5 w-5 text-rose-500" />
            <div>
              <p className="font-bold text-slate-900">Chhattisgarh Operations</p>
              <p>Pandri, Raipur · 9:00 AM – 9:00 PM IST</p>
            </div>
          </div>
        </div>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-2 font-bold text-emerald-900">Message sent</p>
            <p className="mt-1 text-sm text-emerald-700">{sent}</p>
            <button
              type="button"
              onClick={() => setSent(null)}
              className="mt-4 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Send another inquiry
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <input
                type="text"
                aria-label="Your name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
              <input
                type="email"
                aria-label="Your email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <select
                aria-label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputCls}
              >
                {['Raipur', 'Bilaspur', 'Durg-Bhilai', 'Korba', 'Raigarh', 'Jagdalpur', 'Ambikapur', 'Other'].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                aria-label="Subject"
                placeholder="Subject (e.g. Booking help)"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={inputCls}
              />
            </div>
            <textarea
              rows={4}
              aria-label="Your message"
              placeholder="How can we help?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={inputCls}
            />
            {error && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-600 disabled:opacity-50"
            >
              {busy ? 'Sending…' : 'Send message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function NotFoundPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-bold uppercase tracking-widest text-rose-500">404 Error</p>
      <h1 className="mt-2 text-4xl font-extrabold text-slate-900">Page not found</h1>
      <p className="mt-3 text-sm text-slate-600">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="rounded-full bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-600"
        >
          Go to Home
        </button>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="rounded-full border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Explore Companions
        </button>
      </div>
    </div>
  );
}
