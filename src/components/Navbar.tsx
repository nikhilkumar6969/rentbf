import { useState } from 'react';
import { Bell, CheckCheck, Heart, LogIn, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import type { AuthUser, NotificationItem, Page } from '@/types';

interface NavbarProps {
  page: Page;
  user: AuthUser | null;
  authenticated: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (page: Page) => void;
  onNavigatePath: (path: string) => void;
  onLogout: () => void;
}

export function Navbar({
  page,
  user,
  authenticated,
  notifications,
  unreadCount,
  onMarkNotificationRead,
  onMarkAllRead,
  onNavigate,
  onNavigatePath,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const links: { key: Page; label: string }[] = [
    { key: 'home', label: 'Home' },
    { key: 'explore', label: 'Explore' },
    { key: 'bookings', label: 'My bookings' },
    ...(authenticated && user?.role === 'companion'
      ? [{ key: 'companion-portal' as const, label: 'Companion Portal' }]
      : []),
    ...(authenticated && user?.role === 'admin'
      ? [{ key: 'admin' as const, label: 'Admin' }]
      : []),
  ];

  const handleMobileNav = (target: Page) => {
    setMobileOpen(false);
    setNotifOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => handleMobileNav('home')}
          className="flex shrink-0 items-center gap-2"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500 shadow-lg shadow-rose-500/25 sm:h-9 sm:w-9">
            <Heart className="h-4 w-4 fill-white text-white sm:h-5 sm:w-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            DUO<span className="text-rose-500">ZA</span>
            <span className="ml-1.5 hidden rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-rose-600 md:inline">
              CG
            </span>
          </span>
        </button>

        {/* Desktop & Tablet Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1.5 sm:flex sm:gap-2">
          {links.map((l) => (
            <button
              key={l.key}
              type="button"
              onClick={() => {
                setNotifOpen(false);
                onNavigate(l.key);
              }}
              aria-current={page === l.key ? 'page' : undefined}
              className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                page === l.key
                  ? 'bg-rose-50 text-rose-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {l.label}
            </button>
          ))}

          {authenticated && user ? (
            <div className="relative ml-2 flex shrink-0 items-center gap-1.5 border-l border-slate-200 pl-3">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  onNavigate('security');
                }}
                aria-label="Account and security settings"
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                  page === 'security'
                    ? 'bg-rose-50 text-rose-600'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                title="Profile, Security & Sessions"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <ShieldCheck
                    className={`h-4 w-4 ${user.twoFactorEnabled ? 'text-emerald-500' : 'text-slate-500'}`}
                  />
                )}
                <span>{user.name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  onLogout();
                }}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className={`ml-2 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                page === 'auth'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-rose-500 text-white shadow-sm hover:bg-rose-600'
              }`}
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in</span>
            </button>
          )}
        </nav>

        {/* Mobile Compact Actions (< 640px) */}
        <div className="flex items-center gap-1.5 sm:hidden">
          {authenticated && user ? (
            <>
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setMobileOpen(false);
                  setNotifOpen((o) => !o);
                }}
                className="relative rounded-full p-2 text-slate-700 hover:bg-slate-100"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-[0.875rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav('security')}
                aria-label="Account and security settings"
                className={`rounded-full p-2 ${
                  page === 'security' ? 'bg-rose-50 text-rose-600' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck
                  className={`h-4 w-4 ${user.twoFactorEnabled ? 'text-emerald-500' : 'text-slate-600'}`}
                />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleMobileNav('auth')}
              className="flex items-center gap-1 rounded-full bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-600"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </button>
          )}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => {
              setNotifOpen(false);
              setMobileOpen((o) => !o);
            }}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Notifications Dropdown */}
      {notifOpen && authenticated && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="ml-auto mt-1 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <p className="text-sm font-bold text-slate-900">Notifications</p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                You&apos;re all caught up! Booking and message alerts appear here.
              </p>
            ) : (
              <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.is_read) onMarkNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.link) onNavigatePath(n.link);
                      }}
                      className={`w-full rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-slate-50 ${
                        n.is_read ? 'opacity-70' : 'bg-rose-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 sm:hidden"
        >
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => handleMobileNav(l.key)}
                aria-current={page === l.key ? 'page' : undefined}
                className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                  page === l.key
                    ? 'bg-rose-50 text-rose-600'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {l.label}
              </button>
            ))}
            {authenticated && user && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" /> Sign out ({user.name.split(' ')[0]})
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
