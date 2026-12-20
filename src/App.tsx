import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { AuthState, AuthUser, Booking, Companion, NotificationItem, Page } from '@/types';
import {
  cancelBooking,
  fetchBlockedCompanions,
  fetchBookings,
  fetchCompanions,
  fetchMe,
  fetchNotifications,
  logout,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HomePage } from '@/pages/HomePage';
import { ExplorePage } from '@/pages/ExplorePage';
import { CompanionPage } from '@/pages/CompanionPage';
import { BookingsPage } from '@/pages/BookingsPage';
import { AuthPage } from '@/pages/AuthPage';

const SecurityPage = lazy(() =>
  import('@/pages/SecurityPage').then((m) => ({ default: m.SecurityPage }))
);
const CompanionPortalPage = lazy(() =>
  import('@/pages/CompanionPortalPage').then((m) => ({ default: m.CompanionPortalPage }))
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const TermsPage = lazy(() =>
  import('@/pages/LegalPages').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('@/pages/LegalPages').then((m) => ({ default: m.PrivacyPage }))
);
const SafetyPage = lazy(() =>
  import('@/pages/LegalPages').then((m) => ({ default: m.SafetyPage }))
);
const ContactPage = lazy(() =>
  import('@/pages/LegalPages').then((m) => ({ default: m.ContactPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/LegalPages').then((m) => ({ default: m.NotFoundPage }))
);

const FAV_KEY = 'duoza-favourites';

const initialAuth: AuthState = {
  authenticated: false,
  requiresTwoFactor: false,
  user: null,
  sessionCount: 0,
  passkeysCount: 0,
  googleOAuthConfigured: false,
};

function parseRoute(pathname: string): { page: Page; companionId: string | null } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home', companionId: null };
  if (clean === '/explore') return { page: 'explore', companionId: null };
  if (clean === '/bookings') return { page: 'bookings', companionId: null };
  if (clean === '/auth' || clean === '/login') return { page: 'auth', companionId: null };
  if (clean === '/security') return { page: 'security', companionId: null };
  if (clean === '/companion-portal') return { page: 'companion-portal', companionId: null };
  if (clean === '/admin') return { page: 'admin', companionId: null };
  if (clean === '/terms') return { page: 'terms', companionId: null };
  if (clean === '/privacy') return { page: 'privacy', companionId: null };
  if (clean === '/safety') return { page: 'safety', companionId: null };
  if (clean === '/contact') return { page: 'contact', companionId: null };
  if (clean.startsWith('/companion/')) {
    const id = clean.slice('/companion/'.length);
    return id ? { page: 'companion', companionId: id } : { page: 'not-found', companionId: null };
  }
  return { page: 'not-found', companionId: null };
}

function toPath(page: Page, companionId?: string | null): string {
  switch (page) {
    case 'home':
      return '/';
    case 'explore':
      return '/explore';
    case 'bookings':
      return '/bookings';
    case 'auth':
      return '/auth';
    case 'security':
      return '/security';
    case 'companion-portal':
      return '/companion-portal';
    case 'admin':
      return '/admin';
    case 'terms':
      return '/terms';
    case 'privacy':
      return '/privacy';
    case 'safety':
      return '/safety';
    case 'contact':
      return '/contact';
    case 'companion':
      return companionId ? `/companion/${companionId}` : '/explore';
    default:
      return '/404';
  }
}

const PAGE_TITLES: Record<Page, string> = {
  home: 'DUOZA Chhattisgarh — Rent a Boyfriend | Verified Platonic Companionship',
  explore: 'Explore Companions in Raipur, Bilaspur, Bhilai & Korba — DUOZA',
  companion: 'Companion Profile & Booking — DUOZA Chhattisgarh',
  bookings: 'My Bookings — DUOZA Chhattisgarh',
  auth: 'Sign In or Create 18+ Account — DUOZA Chhattisgarh',
  security: 'Account & Security — DUOZA Chhattisgarh',
  'companion-portal': 'Companion Portal — DUOZA Chhattisgarh',
  admin: 'Admin Operations Console — DUOZA Chhattisgarh',
  terms: 'Terms of Service — DUOZA Chhattisgarh',
  privacy: 'Privacy Policy — DUOZA Chhattisgarh',
  safety: 'Safety & Platonic Companionship Policy — DUOZA Chhattisgarh',
  contact: 'Contact Support — DUOZA Chhattisgarh',
  'not-found': '404 Page Not Found — DUOZA Chhattisgarh',
};

export default function App() {
  const initialRoute = parseRoute(window.location.pathname);
  const [page, setPage] = useState<Page>(initialRoute.page);
  const [returnPage, setReturnPage] = useState<Page>('home');
  const [exploreCity, setExploreCity] = useState<string>('all');
  const [companions, setCompanions] = useState<Companion[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(initialRoute.companionId);
  const [openChatOnProfile, setOpenChatOnProfile] = useState(false);
  const [auth, setAuth] = useState<AuthState>(initialAuth);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [favourites, setFavourites] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]') as string[];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.title = PAGE_TITLES[page] ?? PAGE_TITLES.home;
  }, [page]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setPage(parsed.page);
      setSelectedId(parsed.companionId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshBlocks = useCallback(async (isAuthed: boolean) => {
    if (!isAuthed) {
      setBlockedIds([]);
      return;
    }
    try {
      const list = await fetchBlockedCompanions();
      setBlockedIds(list.map((b) => b.companion_id));
    } catch {
      setBlockedIds([]);
    }
  }, []);

  const refreshNotifications = useCallback(async (isAuthed: boolean) => {
    if (!isAuthed) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetchNotifications();
      setNotifications(res.data);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore transient error
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const me = await fetchMe();
      setAuth(me);
      if (me.requiresTwoFactor) {
        setPage('auth');
      }
      await Promise.all([refreshBlocks(me.authenticated), refreshNotifications(me.authenticated)]);
      return me;
    } catch {
      setAuth(initialAuth);
      setBlockedIds([]);
      setNotifications([]);
      setUnreadCount(0);
      return initialAuth;
    }
  }, [refreshBlocks, refreshNotifications]);

  const loadCompanions = useCallback(() => {
    fetchCompanions()
      .then(setCompanions)
      .catch(() => setCompanions([]));
  }, []);

  useEffect(() => {
    loadCompanions();
  }, [loadCompanions]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authParam = params.get('auth');
    if (authParam) {
      params.delete('auth');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }

    refreshAuth().then((me) => {
      if (authParam === '2fa' || me.requiresTwoFactor) {
        setPage('auth');
      }
    });
  }, [refreshAuth]);

  useEffect(() => {
    if (!auth.authenticated) return;
    const timer = window.setInterval(() => {
      void refreshNotifications(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [auth.authenticated, refreshNotifications]);

  const loadBookings = useCallback(() => {
    if (!auth.authenticated) {
      setBookings([]);
      setLoadingBookings(false);
      return;
    }
    setLoadingBookings(true);
    setBookingsError(null);
    fetchBookings()
      .then(setBookings)
      .catch((e: Error) => setBookingsError(e.message))
      .finally(() => setLoadingBookings(false));
  }, [auth.authenticated]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const toggleFavourite = useCallback((id: string) => {
    setFavourites((prev) => {
      const next = prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id];
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const visibleCompanions = useMemo(
    () => companions.filter((c) => !blockedIds.includes(c.id)),
    [companions, blockedIds]
  );

  const selected = companions.find((c) => c.id === selectedId) ?? null;

  const navigate = useCallback(
    (p: Page, options?: { city?: string }) => {
      if (p === 'auth' && page !== 'auth') {
        setReturnPage(page);
      }
      if (p === 'explore' && options?.city) {
        setExploreCity(options.city);
      } else if (p === 'explore' && !options?.city) {
        setExploreCity('all');
      }
      if (p !== 'companion' && p !== 'auth') {
        setSelectedId(null);
        setOpenChatOnProfile(false);
      }
      setPage(p);
      const nextPath = toPath(p, selectedId);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      window.scrollTo({ top: 0 });
    },
    [page, selectedId]
  );

  const navigateByPath = useCallback((path: string) => {
    const parsed = parseRoute(path);
    setPage(parsed.page);
    setSelectedId(parsed.companionId);
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    window.scrollTo({ top: 0 });
  }, []);

  const viewCompanion = (id: string, openChat = false) => {
    setSelectedId(id);
    setOpenChatOnProfile(openChat);
    setPage('companion');
    const nextPath = toPath('companion', id);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0 });
  };

  const handleLogout = async () => {
    await logout().catch(() => {});
    setAuth((prev) => ({
      ...initialAuth,
      googleOAuthConfigured: prev.googleOAuthConfigured,
    }));
    setBookings([]);
    setBlockedIds([]);
    setNotifications([]);
    setUnreadCount(0);
    if (page === 'security' || page === 'admin' || page === 'companion-portal') {
      navigate('home');
    }
  };

  const handleAuthenticated = async (loggedInUser: AuthUser) => {
    await refreshAuth();
    if (loggedInUser.role === 'admin') {
      navigate('admin');
      return;
    }
    if (loggedInUser.role === 'companion') {
      navigate('companion-portal');
      return;
    }
    navigate(returnPage === 'auth' ? 'home' : returnPage);
  };

  const handleCancelBooking = async (id: string) => {
    const updated = await cancelBooking(id);
    setBookings((prev) => prev.map((b) => (b.id === id ? updated : b)));
    void refreshNotifications(auth.authenticated);
  };

  const handleMarkNotificationRead = async (id: string) => {
    await markNotificationRead(id).catch(() => {});
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        page={page}
        user={auth.user}
        authenticated={auth.authenticated}
        notifications={notifications}
        unreadCount={unreadCount}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllRead}
        onNavigate={(p) => navigate(p)}
        onNavigatePath={navigateByPath}
        onLogout={handleLogout}
      />
      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            companions={visibleCompanions}
            favourites={favourites}
            onToggleFavourite={toggleFavourite}
            onView={(id) => viewCompanion(id, false)}
            onExplore={(c) => navigate('explore', { city: c })}
            onNavigate={(p) => navigate(p)}
          />
        )}
        {page === 'explore' && (
          <ExplorePage
            companions={visibleCompanions}
            favourites={favourites}
            initialCity={exploreCity}
            onToggleFavourite={toggleFavourite}
            onView={(id) => viewCompanion(id, false)}
          />
        )}
        {page === 'companion' &&
          (selected ? (
            <CompanionPage
              companion={selected}
              user={auth.user}
              authenticated={auth.authenticated}
              bookings={bookings}
              initialOpenChat={openChatOnProfile}
              onRequireAuth={() => navigate('auth')}
              onBack={() => navigate('explore')}
              onBooked={() => {
                loadBookings();
                void refreshNotifications(auth.authenticated);
                navigate('bookings');
              }}
              onBlocked={(cid) => {
                setBlockedIds((prev) => [...prev, cid]);
                navigate('explore');
              }}
              onCompanionUpdated={loadCompanions}
              onRefreshNotifications={() => {
                void refreshNotifications(auth.authenticated);
              }}
              onNavigate={(p) => navigate(p)}
            />
          ) : companions.length > 0 ? (
            <Suspense fallback={<div className="py-24 text-center text-sm text-slate-400">Loading…</div>}>
              <NotFoundPage onNavigate={(p) => navigate(p)} />
            </Suspense>
          ) : (
            <div className="py-24 text-center text-sm text-slate-400">Loading profile…</div>
          ))}
        {page === 'bookings' && (
          <BookingsPage
            bookings={bookings}
            companions={companions}
            authenticated={auth.authenticated}
            loading={loadingBookings}
            error={bookingsError}
            onExplore={() => navigate('explore')}
            onSignIn={() => navigate('auth')}
            onCancelBooking={handleCancelBooking}
            onOpenCompanionChat={(cid) => viewCompanion(cid, true)}
          />
        )}
        {page === 'auth' && (
          <AuthPage
            requiresTwoFactor={auth.requiresTwoFactor}
            pendingEmail={auth.user?.email}
            googleOAuthConfigured={auth.googleOAuthConfigured}
            onAuthenticated={handleAuthenticated}
            onTwoFactorPending={() => {
              void refreshAuth();
            }}
            onNavigate={(p) => navigate(p)}
          />
        )}
        <Suspense fallback={<div className="py-20 text-center text-sm text-slate-400">Loading…</div>}>
          {page === 'security' &&
            (auth.authenticated && auth.user ? (
              <SecurityPage
                user={auth.user}
                sessionCount={auth.sessionCount}
                companions={companions}
                onRefreshAuth={async () => {
                  await refreshAuth();
                }}
                onBlocksChanged={() => {
                  void refreshBlocks(auth.authenticated);
                }}
                onSignedOut={() => {
                  setAuth((prev) => ({
                    ...initialAuth,
                    googleOAuthConfigured: prev.googleOAuthConfigured,
                  }));
                  setBookings([]);
                  setBlockedIds([]);
                  setNotifications([]);
                  setUnreadCount(0);
                  navigate('home');
                }}
              />
            ) : (
              <AuthPage
                requiresTwoFactor={auth.requiresTwoFactor}
                pendingEmail={auth.user?.email}
                googleOAuthConfigured={auth.googleOAuthConfigured}
                onAuthenticated={handleAuthenticated}
                onTwoFactorPending={() => {
                  void refreshAuth();
                }}
                onNavigate={(p) => navigate(p)}
              />
            ))}
          {page === 'companion-portal' &&
            (auth.authenticated && auth.user && auth.user.role === 'companion' ? (
              <CompanionPortalPage user={auth.user} onCompanionsChanged={loadCompanions} />
            ) : (
              <AuthPage
                requiresTwoFactor={auth.requiresTwoFactor}
                pendingEmail={auth.user?.email}
                googleOAuthConfigured={auth.googleOAuthConfigured}
                onAuthenticated={handleAuthenticated}
                onTwoFactorPending={() => {
                  void refreshAuth();
                }}
                onNavigate={(p) => navigate(p)}
              />
            ))}
          {page === 'admin' &&
            (auth.authenticated && auth.user && auth.user.role === 'admin' ? (
              <AdminPage currentUser={auth.user} onCompanionsChanged={loadCompanions} />
            ) : (
              <AuthPage
                requiresTwoFactor={auth.requiresTwoFactor}
                pendingEmail={auth.user?.email}
                googleOAuthConfigured={auth.googleOAuthConfigured}
                onAuthenticated={handleAuthenticated}
                onTwoFactorPending={() => {
                  void refreshAuth();
                }}
                onNavigate={(p) => navigate(p)}
              />
            ))}
          {page === 'terms' && <TermsPage onNavigate={(p) => navigate(p)} />}
          {page === 'privacy' && <PrivacyPage onNavigate={(p) => navigate(p)} />}
          {page === 'safety' && <SafetyPage onNavigate={(p) => navigate(p)} />}
          {page === 'contact' && <ContactPage onNavigate={(p) => navigate(p)} />}
          {page === 'not-found' && <NotFoundPage onNavigate={(p) => navigate(p)} />}
        </Suspense>
      </main>
      <Footer onNavigate={(p) => navigate(p)} />
    </div>
  );
}
