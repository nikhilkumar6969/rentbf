import { useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText, Lock, Mail, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { submitContactForm } from '@/lib/api';
import type { Page } from '@/types';

interface LegalPageProps {
  onNavigate: (page: Page) => void;
}

export function TermsPage({ onNavigate }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="editorial-card p-6 sm:p-10">
        <div className="flex items-center gap-2 text-brand">
          <FileText className="h-4 w-4" />
          <span className="editorial-eyebrow text-brand">Legal Terms</span>
        </div>
        <h1 className="editorial-heading mt-2 text-4xl sm:text-5xl">Terms of Service</h1>
        <p className="mt-2 text-xs text-ink-muted">
          Effective December 2026 · Applicable across Chhattisgarh, India
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-secondary">
          <section>
            <h2 className="font-semibold text-ink">1. Strictly Platonic Social Companionship</h2>
            <p className="mt-1.5">
              DUOZA Chhattisgarh is a platonic social companionship marketplace. All bookings are
              limited to public social outings—such as cafés, restaurants, family functions,
              weddings, cultural festivals, shopping malls, and tourist sightseeing across Raipur,
              Bilaspur, Durg-Bhilai, Korba, Raigarh, Jagdalpur, and Ambikapur. Sexual services,
              intimacy-for-hire, escorting, or any illegal activity under Indian law are strictly
              prohibited.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-ink">2. 18+ Age Requirement</h2>
            <p className="mt-1.5">
              Both clients and companions must be at least 18 years of age. By registering, you
              confirm that you are legally an adult in India and have provided accurate identity
              information.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-ink">3. Public Venue &amp; Conduct Rules</h2>
            <p className="mt-1.5">
              Meetups must begin in well-lit public places. Neither party may pressure the other
              into private residences, alcohol/substance consumption, or boundary violations. Either
              party may end an outing immediately if safety boundaries are disrespected.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-ink">4. Payments, Cancellations &amp; Refunds</h2>
            <p className="mt-1.5">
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="editorial-card p-6 sm:p-10">
        <div className="flex items-center gap-2 text-brand">
          <Lock className="h-4 w-4" />
          <span className="editorial-eyebrow text-brand">Privacy &amp; Data Protection</span>
        </div>
        <h1 className="editorial-heading mt-2 text-4xl sm:text-5xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-ink-muted">
          Compliant with India&apos;s Digital Personal Data Protection (DPDP) Principles
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-secondary">
          <section>
            <h2 className="font-semibold text-ink">1. Data We Collect</h2>
            <p className="mt-1.5">
              We collect your name, email address, booking preferences, and (for companions)
              government ID document type and last 4 digits solely for safety verification. Full
              Aadhaar or card numbers are never stored in plain text.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-ink">2. Security Controls</h2>
            <p className="mt-1.5">
              Passwords are salted and hashed with Argon2id. Sessions use HttpOnly SameSite=Lax
              cookies backed by SHA-256 HMAC tokens. Optional TOTP 2FA and WebAuthn Passkeys are
              available for every user.
            </p>
          </section>
          <section>
            <h2 className="font-semibold text-ink">3. Chat &amp; Safety Reports</h2>
            <p className="mt-1.5">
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>
      <div className="editorial-card p-6 sm:p-10">
        <div className="flex items-center gap-2 text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          <span className="editorial-eyebrow text-emerald-700">Trust &amp; Safety</span>
        </div>
        <h1 className="editorial-heading mt-2 text-4xl sm:text-5xl">
          Safety &amp; Platonic Companionship Policy
        </h1>

        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-700" /> Zero-Tolerance Platonic Policy
          </p>
          <p className="mt-1 text-xs leading-relaxed">
            DUOZA provides strictly platonic companionship only. Any solicitation of sexual,
            escort, or illegal services leads to immediate account termination and safety escalation.
          </p>
        </div>

        <ul className="mt-6 space-y-3.5 text-sm text-ink-secondary">
          <li className="rounded-2xl border border-stoneLine bg-canvas p-4">
            <strong className="text-ink">1. Identity Verification:</strong> Companions
            submit government ID verification (Aadhaar, PAN, or Driving License) reviewed by DUOZA
            administrators before receiving the &ldquo;ID Verified&rdquo; badge.
          </li>
          <li className="rounded-2xl border border-stoneLine bg-canvas p-4">
            <strong className="text-ink">2. Public Venues First:</strong> Meet at cafés,
            malls (Magneto, Ambuja, Rama Magneto, Surya Treasure Island), Marine Drive, or family
            event venues. Share your live itinerary with a trusted friend or family member.
          </li>
          <li className="rounded-2xl border border-stoneLine bg-canvas p-4">
            <strong className="text-ink">3. One-Click Report &amp; Block:</strong> Every
            companion profile includes Report and Block actions. Blocking immediately hides the
            profile and disables bookings and messages.
          </li>
          <li className="rounded-2xl border border-stoneLine bg-canvas p-4">
            <strong className="text-ink">4. Emergency Helpline (India):</strong> In any
            immediate physical danger, dial <strong className="text-ink">112</strong> (National Emergency),{' '}
            <strong className="text-ink">1091</strong> (Women Helpline), or <strong className="text-ink">100</strong> (Police).
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => onNavigate('explore')} className="btn-primary">
            Browse verified companions
          </button>
          <button type="button" onClick={() => onNavigate('contact')} className="btn-secondary">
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="mb-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>

      <div className="editorial-card p-6 sm:p-10">
        <p className="editorial-eyebrow">Support &amp; Escalations</p>
        <h1 className="editorial-heading mt-1 text-4xl sm:text-5xl">Contact Support</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Questions about bookings, refunds, ID verification, or safety in Chhattisgarh? Reach our team.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl border border-stoneLine bg-canvas p-4 text-xs text-ink-secondary">
            <Mail className="h-5 w-5 text-brand" />
            <div>
              <p className="font-semibold text-ink">Email Support</p>
              <p>support@duoza.in · safety@duoza.in</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-stoneLine bg-canvas p-4 text-xs text-ink-secondary">
            <Phone className="h-5 w-5 text-brand" />
            <div>
              <p className="font-semibold text-ink">Chhattisgarh Operations</p>
              <p>Pandri, Raipur · 9:00 AM – 9:00 PM IST</p>
            </div>
          </div>
        </div>

        {sent ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
            <p className="mt-2 font-semibold text-emerald-900">Message sent</p>
            <p className="mt-1 text-sm text-emerald-800">{sent}</p>
            <button
              type="button"
              onClick={() => setSent(null)}
              className="mt-4 rounded-full bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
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
                className="input-editorial"
              />
              <input
                type="email"
                aria-label="Your email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-editorial"
              />
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <select
                aria-label="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-editorial"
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
                className="input-editorial"
              />
            </div>
            <textarea
              rows={4}
              aria-label="Your message"
              placeholder="How can we help?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input-editorial"
            />
            {error && (
              <p role="alert" className="rounded-xl bg-brand-soft px-3 py-2 text-xs font-medium text-brand">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn-primary">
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
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="editorial-eyebrow text-brand">404 Error</p>
      <h1 className="editorial-heading mt-2 text-5xl">Page not found</h1>
      <p className="mt-3 text-sm text-ink-secondary">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={() => onNavigate('home')} className="btn-primary">
          Go to Home
        </button>
        <button type="button" onClick={() => onNavigate('explore')} className="btn-secondary">
          Explore Companions
        </button>
      </div>
    </div>
  );
}
