import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import type {
  AuthState,
  AuthUser,
  Booking,
  ChatMessage,
  ChatThreadSummary,
  Companion,
  CompanionAvailability,
  ContactMessage,
  NotificationItem,
  PasskeySummary,
  PaymentMethod,
  PublicSession,
  ReportStatus,
  Review,
  SafetyReport,
  TotpSetupData,
  TransactionRecord,
  UserBlock,
  UserRole,
  VerificationStatus,
} from '@/types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let payload: Record<string, unknown> = {};
  if (text) {
    try {
      payload = JSON.parse(text) as Record<string, unknown>;
    } catch {
      payload = {};
    }
  }

  if (!res.ok) {
    const message =
      typeof payload.error === 'string'
        ? payload.error
        : res.status === 405
          ? `Request failed with status 405 (Method Not Allowed) for ${path}. Verify Cloudflare Pages API proxy (API_ORIGIN) or VITE_API_BASE_URL configuration.`
          : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return payload as T;
}

// --- Uploads ---

export async function uploadImageFile(file: File): Promise<string> {
  if (file.size > 1_500_000) {
    throw new Error('Image must be smaller than 1.5 MB.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const res = await apiRequest<{ url: string }>('/api/uploads/image', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
  return apiUrl(res.url);
}

// --- Marketplace ---

export async function fetchCompanions(): Promise<Companion[]> {
  const res = await apiRequest<{ data: Companion[] }>('/api/companions');
  return res.data ?? [];
}

export async function fetchCompanionAvailability(
  companionId: string,
  date: string
): Promise<CompanionAvailability> {
  const res = await apiRequest<{ data: CompanionAvailability }>(
    `/api/companions/${companionId}/availability?date=${encodeURIComponent(date)}`
  );
  return res.data;
}

export async function fetchReviews(companionId: string): Promise<Review[]> {
  const res = await apiRequest<{ data: Review[] }>(`/api/companions/${companionId}/reviews`);
  return res.data ?? [];
}

export async function submitCompanionReview(
  companionId: string,
  input: { rating: number; comment: string }
): Promise<Review> {
  const res = await apiRequest<{ data: Review }>(`/api/companions/${companionId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export interface BookingInput {
  companionId: string;
  customerName: string;
  customerEmail: string;
  date: string;
  startTime: string;
  hours: number;
  activity: string;
  note: string | null;
  paymentMethod: PaymentMethod;
  upiId?: string;
  cardLast4?: string;
  platonicAgreed: true;
}

export async function createBooking(input: BookingInput): Promise<Booking> {
  const res = await apiRequest<{ data: Booking }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function fetchBookings(): Promise<Booking[]> {
  const res = await apiRequest<{ data: Booking[] }>('/api/bookings');
  return res.data ?? [];
}

export async function fetchTransactions(): Promise<TransactionRecord[]> {
  const res = await apiRequest<{ data: TransactionRecord[] }>('/api/bookings/transactions');
  return res.data ?? [];
}

export async function cancelBooking(id: string): Promise<Booking> {
  const res = await apiRequest<{ data: Booking }>(`/api/bookings/${id}/cancel`, {
    method: 'PATCH',
  });
  return res.data;
}

// --- Notifications ---

export async function fetchNotifications(): Promise<{
  data: NotificationItem[];
  unreadCount: number;
}> {
  return apiRequest('/api/notifications');
}

export async function markNotificationRead(id: string): Promise<NotificationItem> {
  const res = await apiRequest<{ data: NotificationItem }>(`/api/notifications/${id}/read`, {
    method: 'PATCH',
  });
  return res.data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiRequest('/api/notifications/read-all', { method: 'POST' });
}

// --- Chat & Support ---

export async function fetchChatThreads(): Promise<ChatThreadSummary[]> {
  const res = await apiRequest<{ data: ChatThreadSummary[] }>('/api/chat/threads');
  return res.data ?? [];
}

export async function fetchChatMessages(
  companionId: string,
  customerUserId?: string
): Promise<ChatMessage[]> {
  const qs = customerUserId ? `?userId=${encodeURIComponent(customerUserId)}` : '';
  const res = await apiRequest<{ data: ChatMessage[] }>(`/api/chat/messages/${companionId}${qs}`);
  return res.data ?? [];
}

export async function sendChatMessage(input: {
  companionId: string;
  customerUserId?: string;
  body: string;
}): Promise<ChatMessage> {
  const res = await apiRequest<{ data: ChatMessage }>('/api/chat/messages', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function submitContactForm(input: {
  name: string;
  email: string;
  city?: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/chat/contact', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// --- Safety: Reports & Blocks ---

export async function submitSafetyReport(input: {
  companionId: string;
  reason: string;
  details: string;
}): Promise<{ data: SafetyReport; message: string }> {
  return apiRequest('/api/safety/reports', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchBlockedCompanions(): Promise<UserBlock[]> {
  const res = await apiRequest<{ data: UserBlock[] }>('/api/safety/blocks');
  return res.data ?? [];
}

export async function blockCompanion(companionId: string): Promise<UserBlock> {
  const res = await apiRequest<{ data: UserBlock }>('/api/safety/blocks', {
    method: 'POST',
    body: JSON.stringify({ companionId }),
  });
  return res.data;
}

export async function unblockCompanion(companionId: string): Promise<void> {
  await apiRequest(`/api/safety/blocks/${companionId}`, { method: 'DELETE' });
}

// --- Auth, Profile & Session ---

export async function fetchMe(): Promise<AuthState> {
  return apiRequest<AuthState>('/api/auth/me');
}

export async function updateUserProfile(input: {
  name: string;
  avatarUrl?: string | null;
}): Promise<{ user: AuthUser }> {
  return apiRequest('/api/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function fetchSessions(): Promise<PublicSession[]> {
  const res = await apiRequest<{ data: PublicSession[] }>('/api/auth/sessions');
  return res.data ?? [];
}

export async function revokeSession(id: string): Promise<void> {
  await apiRequest(`/api/auth/sessions/${id}`, { method: 'DELETE' });
}

export async function deleteOwnAccount(input: {
  password?: string;
  confirmation?: string;
}): Promise<void> {
  await apiRequest('/api/auth/account', {
    method: 'DELETE',
    body: JSON.stringify(input),
  });
}

export async function registerWithPassword(input: {
  name: string;
  email: string;
  password: string;
  isAdultConfirmed: true;
  acceptedTerms: true;
  accountType?: 'user' | 'companion';
  city?: string;
  age?: number;
  hourlyRate?: number;
  bio?: string;
}): Promise<{ user: AuthUser; requiresTwoFactor: boolean }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function loginWithPassword(input: {
  email: string;
  password: string;
  portal?: UserRole;
}): Promise<{ user: AuthUser; requiresTwoFactor: boolean }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function requestPasswordReset(email: string): Promise<{
  ok: boolean;
  message: string;
  devResetToken?: string;
}> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function confirmPasswordReset(input: {
  token: string;
  newPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function logout(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST' });
}

export async function logoutAll(): Promise<void> {
  await apiRequest('/api/auth/logout-all', { method: 'POST' });
}

// --- 2FA (otplib) ---

export async function setupTwoFactor(): Promise<TotpSetupData> {
  return apiRequest<TotpSetupData>('/api/auth/2fa/setup', { method: 'POST' });
}

export async function enableTwoFactor(token: string): Promise<{ user: AuthUser }> {
  return apiRequest('/api/auth/2fa/enable', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function verifyTwoFactor(
  token: string
): Promise<{ user: AuthUser; requiresTwoFactor: boolean }> {
  return apiRequest('/api/auth/2fa/verify', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function disableTwoFactor(token: string): Promise<{ user: AuthUser }> {
  return apiRequest('/api/auth/2fa/disable', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

// --- Passkeys (SimpleWebAuthn) ---

export async function fetchPasskeys(): Promise<PasskeySummary[]> {
  const res = await apiRequest<{ data: PasskeySummary[] }>('/api/auth/passkeys');
  return res.data ?? [];
}

export async function registerPasskey(name: string): Promise<PasskeySummary> {
  const { options } = await apiRequest<{ options: PublicKeyCredentialCreationOptionsJSON }>(
    '/api/auth/passkeys/register/options',
    { method: 'POST' }
  );

  const response = await startRegistration({ optionsJSON: options });
  const res = await apiRequest<{ passkey: PasskeySummary }>(
    '/api/auth/passkeys/register/verify',
    {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() || 'Passkey', response }),
    }
  );
  return res.passkey;
}

export async function loginWithPasskey(
  email?: string,
  portal?: UserRole
): Promise<{ user: AuthUser; requiresTwoFactor: boolean }> {
  const { options } = await apiRequest<{ options: PublicKeyCredentialRequestOptionsJSON }>(
    '/api/auth/passkeys/login/options',
    {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {}),
    }
  );

  const response = await startAuthentication({ optionsJSON: options });
  return apiRequest('/api/auth/passkeys/login/verify', {
    method: 'POST',
    body: JSON.stringify({ response, ...(portal ? { portal } : {}) }),
  });
}

export async function deletePasskey(id: string): Promise<void> {
  await apiRequest(`/api/auth/passkeys/${id}`, { method: 'DELETE' });
}

// --- Companion Portal ---

export type CompanionProfileInput = {
  name: string;
  age: number;
  city: string;
  bio: string;
  photo_url: string;
  interests: string[];
  hourly_rate: number;
  languages: string[];
  available_days?: string[];
  available_hours?: string;
  is_available?: boolean;
};

export async function fetchCompanionProfile(): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>('/api/companion-portal/profile');
  return res.data;
}

export async function updateCompanionProfile(
  patch: Partial<CompanionProfileInput>
): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>('/api/companion-portal/profile', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return res.data;
}

export async function submitCompanionVerification(input: {
  idDocType: 'Aadhaar' | 'PAN' | 'Driving License' | 'Passport';
  idDocLast4: string;
}): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>('/api/companion-portal/verification', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function fetchCompanionBookings(): Promise<Booking[]> {
  const res = await apiRequest<{ data: Booking[] }>('/api/companion-portal/bookings');
  return res.data ?? [];
}

export async function updateCompanionBookingStatus(
  id: string,
  status: Booking['status']
): Promise<Booking> {
  const res = await apiRequest<{ data: Booking }>(`/api/companion-portal/bookings/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data;
}

// --- Admin Portal ---

export interface AdminOverview {
  totalUsers: number;
  totalCompanions: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  openReports: number;
  openContacts: number;
  totalCollected: number;
  revenue: number;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const res = await apiRequest<{ data: AdminOverview }>('/api/admin/overview');
  return res.data;
}

export async function fetchAdminBookings(): Promise<Booking[]> {
  const res = await apiRequest<{ data: Booking[] }>('/api/admin/bookings');
  return res.data ?? [];
}

export async function fetchAdminTransactions(): Promise<TransactionRecord[]> {
  const res = await apiRequest<{ data: TransactionRecord[] }>('/api/admin/transactions');
  return res.data ?? [];
}

export async function updateAdminBookingStatus(
  id: string,
  status: Booking['status']
): Promise<Booking> {
  const res = await apiRequest<{ data: Booking }>(`/api/admin/bookings/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data;
}

export async function fetchAdminCompanions(): Promise<Companion[]> {
  const res = await apiRequest<{ data: Companion[] }>('/api/admin/companions');
  return res.data ?? [];
}

export async function createAdminCompanion(input: CompanionProfileInput): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>('/api/admin/companions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function updateAdminCompanion(
  id: string,
  patch: Partial<CompanionProfileInput>
): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>(`/api/admin/companions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return res.data;
}

export async function updateAdminCompanionVerification(
  id: string,
  verificationStatus: VerificationStatus
): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>(
    `/api/admin/companions/${id}/verification`,
    {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    }
  );
  return res.data;
}

export async function updateAdminCompanionModeration(
  id: string,
  isSuspended: boolean
): Promise<Companion> {
  const res = await apiRequest<{ data: Companion }>(
    `/api/admin/companions/${id}/moderation`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isSuspended }),
    }
  );
  return res.data;
}

export async function deleteAdminCompanion(id: string): Promise<void> {
  await apiRequest(`/api/admin/companions/${id}`, { method: 'DELETE' });
}

export async function fetchAdminUsers(): Promise<AuthUser[]> {
  const res = await apiRequest<{ data: AuthUser[] }>('/api/admin/users');
  return res.data ?? [];
}

export async function updateAdminUserRole(
  id: string,
  role: UserRole,
  companionId?: string | null
): Promise<AuthUser> {
  const res = await apiRequest<{ data: AuthUser }>(`/api/admin/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role, companionId }),
  });
  return res.data;
}

export async function fetchAdminReports(): Promise<SafetyReport[]> {
  const res = await apiRequest<{ data: SafetyReport[] }>('/api/admin/reports');
  return res.data ?? [];
}

export async function updateAdminReportStatus(
  id: string,
  status: ReportStatus
): Promise<SafetyReport> {
  const res = await apiRequest<{ data: SafetyReport }>(`/api/admin/reports/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data;
}

export async function fetchAdminContacts(): Promise<ContactMessage[]> {
  const res = await apiRequest<{ data: ContactMessage[] }>('/api/admin/contacts');
  return res.data ?? [];
}

export async function updateAdminContactStatus(
  id: string,
  status: 'open' | 'resolved'
): Promise<ContactMessage> {
  const res = await apiRequest<{ data: ContactMessage }>(`/api/admin/contacts/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return res.data;
}
