import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  Heart,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AuthUser, NotificationItem, Page } from '@/types';

const CG_CITIES = [
  'Raipur',
  'Bilaspur',
  'Durg-Bhilai',
  'Korba',
  'Raigarh',
  'Jagdalpur',
  'Ambikapur',
];

interface NavbarProps {
  page: Page;
  user: AuthUser | null;
  authenticated: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  favouritesCount: number;
  onOpenSaved: () => void;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (page: Page, options?: { city?: string }) => void;
  onNavigatePath: (path: string) => void;
  onLogout: () => void;
}

export function Navbar({
  page,
  user,
  authenticated,
  notifications,
  unreadCount,
  favouritesCount,
  onOpenSaved,
  onMarkNotificationRead,
  onMarkAllRead,
  onNavigate,
  onNavigatePath,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [citiesOpen, setCitiesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const citiesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setCitiesOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (citiesRef.current && !citiesRef.current.contains(e.target as Node)) {
        setCitiesOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const links: { key: Page; label: string }[] = [
    { key: 'explore', label: 'Explore' },
    { key: 'bookings', label: 'Bookings' },
    ...(authenticated && user?.role === 'companion'
      ? [{ key: 'companion-portal' as const, label: 'Portal' }]
      : []),
    ...(authenticated && user?.role === 'admin'
      ? [{ key: 'admin' as const, label: 'Admin' }]
      : []),
  ];

  const handleNav = (target: Page, options?: { city?: string }) => {
    setMobileOpen(false);
    setNotifOpen(false);
    setCitiesOpen(false);
    onNavigate(target, options);
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Subtle Factual Announcement Bar */}
      <div className="bg-ink text-white">
        <div className="editorial-container flex h-8 items-center justify-center gap-3 text-[11px] font-medium tracking-[0.06em] text-white/90">
          <span className="sm:hidden">18+ Strictly Platonic · ID-Verified</span>
          <span className="hidden truncate sm:inline">
            Strictly Platonic Companionship (18+) · ID-Verified Across Chhattisgarh
          </span>
          <span className="hidden text-white/40 sm:inline">|</span>
          <button
            type="button"
            onClick={() => handleNav('safety')}
            className="hidden shrink-0 underline underline-offset-4 transition-colors hover:text-rose-200 sm:inline"
          >
            Safety Pledge
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div
        className={`border-b transition-all duration-300 ${
          scrolled
            ? 'border-stoneLine bg-white/95 shadow-subtle backdrop-blur-md'
            : 'border-stoneLine/70 bg-canvas/95 backdrop-blur-md'
        }`}
      >
        <div className="editorial-container flex h-[4.25rem] items-center justify-between gap-3">
          {/* Logo */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="group flex shrink-0 items-center gap-2.5"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white transition-colors duration-300 group-hover:bg-brand">
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <span className="flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-semibold tracking-[0.04em] text-ink">
                DUO<span className="text-brand">ZA</span>
              </span>
              <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted md:inline">
                Chhattisgarh
              </span>
            </span>
          </button>

          {/* Center Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 md:flex"
          >
            <button
              type="button"
              onClick={() => handleNav('home')}
              aria-current={page === 'home' ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                page === 'home'
                  ? 'bg-linen text-ink'
                  : 'text-ink-secondary hover:bg-linen/70 hover:text-ink'
              }`}
            >
              Home
            </button>

            {/* Cities Dropdown */}
            <div ref={citiesRef} className="relative">
              <button
                type="button"
                aria-expanded={citiesOpen}
                onClick={() => {
                  setNotifOpen(false);
                  setCitiesOpen((o) => !o);
                }}
                className="flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-linen/70 hover:text-ink"
              >
                Cities
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    citiesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {citiesOpen && (
                <div className="animate-modal-in absolute left-0 top-full mt-2 w-60 rounded-2xl border border-stoneLine bg-white p-2 shadow-elevated">
                  <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    Browse by city
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNav('explore')}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-ink transition-colors hover:bg-linen"
                  >
                    <span>All Chhattisgarh</span>
                    <MapPin className="h-3.5 w-3.5 text-brand" />
                  </button>
                  <div className="my-1 border-t border-stoneLine/70" />
                  {CG_CITIES.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => handleNav('explore', { city })}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-ink-secondary transition-colors hover:bg-linen hover:text-ink"
                    >
                      <span>{city}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {links.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => handleNav(l.key)}
                aria-current={page === l.key ? 'page' : undefined}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                  page === l.key
                    ? 'bg-linen text-ink'
                    : 'text-ink-secondary hover:bg-linen/70 hover:text-ink'
                }`}
              >
                {l.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => handleNav('safety')}
              aria-current={page === 'safety' ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                page === 'safety'
                  ? 'bg-linen text-ink'
                  : 'text-ink-secondary hover:bg-linen/70 hover:text-ink'
              }`}
            >
              Safety
            </button>
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              aria-label="Search companions"
              title="Search companions"
              onClick={() => handleNav('explore')}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-linen hover:text-ink"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              aria-label={`Saved companions (${favouritesCount})`}
              title="Saved companions"
              onClick={() => {
                setNotifOpen(false);
                setCitiesOpen(false);
                setMobileOpen(false);
                onOpenSaved();
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-linen hover:text-ink"
            >
              <Heart className={`h-[18px] w-[18px] ${favouritesCount > 0 ? 'text-brand' : ''}`} />
              {favouritesCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                  {favouritesCount > 9 ? '9+' : favouritesCount}
                </span>
              )}
            </button>

            {authenticated && user ? (
              <div ref={notifRef} className="relative flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  onClick={() => {
                    setCitiesOpen(false);
                    setMobileOpen(false);
                    setNotifOpen((o) => !o);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-linen hover:text-ink"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="animate-modal-in fixed left-4 right-4 top-[6.5rem] z-50 rounded-2xl border border-stoneLine bg-white p-4 shadow-elevated sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
                    <div className="flex items-center justify-between border-b border-stoneLine pb-2.5">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink">
                        Notifications
                      </p>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-8 text-center text-xs text-ink-muted">
                        You&apos;re all caught up. Booking and chat alerts appear here.
                      </p>
                    ) : (
                      <ul className="editorial-scroll mt-2 max-h-72 divide-y divide-stoneLine/70 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                if (!n.is_read) onMarkNotificationRead(n.id);
                                setNotifOpen(false);
                                if (n.link) onNavigatePath(n.link);
                              }}
                              className={`w-full rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-linen/70 ${
                                n.is_read ? 'opacity-65' : 'bg-brand-soft/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-ink">{n.title}</p>
                                {!n.is_read && (
                                  <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-ink-secondary">{n.body}</p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleNav('security')}
                  aria-label="Account and security settings"
                  title="Profile, Security & Sessions"
                  className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors md:flex ${
                    page === 'security'
                      ? 'border-ink bg-ink text-white'
                      : 'border-stoneLine bg-white text-ink hover:border-ink'
                  }`}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        page === 'security'
                          ? 'text-white'
                          : user.twoFactorEnabled
                            ? 'text-emerald-600'
                            : 'text-ink-muted'
                      }`}
                    />
                  )}
                  <span>{user.name.trim().split(' ')[0]}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onLogout();
                  }}
                  aria-label="Sign out"
                  title="Sign out"
                  className="hidden h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-linen hover:text-brand md:flex"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="ml-1 hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand md:flex"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </button>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => {
                setNotifOpen(false);
                setCitiesOpen(false);
                setMobileOpen((o) => !o);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-stoneLine bg-white text-ink transition-colors hover:border-ink md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="animate-fade-in border-b border-stoneLine bg-white px-4 pb-5 pt-3 shadow-elevated md:hidden"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium ${
                page === 'home' ? 'bg-linen font-semibold text-ink' : 'text-ink-secondary'
              }`}
            >
              Home
            </button>
            {links.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => handleNav(l.key)}
                className={`rounded-xl px-4 py-3 text-left text-sm font-medium ${
                  page === l.key ? 'bg-linen font-semibold text-ink' : 'text-ink-secondary'
                }`}
              >
                {l.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('safety')}
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium ${
                page === 'safety' ? 'bg-linen font-semibold text-ink' : 'text-ink-secondary'
              }`}
            >
              Safety &amp; Guidelines
            </button>
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium ${
                page === 'contact' ? 'bg-linen font-semibold text-ink' : 'text-ink-secondary'
              }`}
            >
              Contact Support
            </button>
          </div>

          <div className="mt-4 border-t border-stoneLine pt-4">
            <p className="px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Browse by city
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 px-3">
              {CG_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleNav('explore', { city })}
                  className="rounded-full border border-stoneLine bg-canvas px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-ink hover:text-ink"
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-stoneLine pt-4">
            {authenticated && user ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('security')}
                  className="btn-secondary w-full justify-start"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Account &amp; Security ({user.name.trim().split(' ')[0]})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="flex items-center justify-center gap-2 rounded-full border border-brand-border bg-brand-soft px-4 py-2.5 text-sm font-semibold text-brand"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="btn-primary w-full"
              >
                <LogIn className="h-4 w-4" /> Sign in / Create 18+ Account
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
