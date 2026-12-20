import crypto from 'node:crypto';
import { PrismaClient, type Booking, type Companion, type Prisma } from '@prisma/client';
import type { AppConfig } from '../config';
import { buildEnvAdminRecord, resolveEnvAdmin } from './bootstrapAdmin';
import type {
  BookingRecord,
  BookingStatus,
  ChallengeRecord,
  ChallengeType,
  ChatMessageRecord,
  ChatThreadSummary,
  CompanionRecord,
  ContactMessageRecord,
  NotificationRecord,
  PasskeyRecord,
  PaymentMethod,
  PaymentStatus,
  ReportStatus,
  ReviewRecord,
  SafetyReportRecord,
  SessionRecord,
  TransactionRecord,
  UserBlockRecord,
  UserRecord,
  UserRole,
  VerificationStatus,
} from '../types';

export interface CreateUserInput {
  email: string;
  name: string;
  role?: UserRole;
  companionId?: string | null;
  passwordHash?: string | null;
  googleId?: string | null;
  avatarUrl?: string | null;
  isAdultConfirmed?: boolean;
  acceptedTermsAt?: Date | null;
}

export interface CreateCompanionInput {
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
  is_suspended?: boolean;
  verification_status?: VerificationStatus;
  id_doc_type?: string | null;
  id_doc_last4?: string | null;
}

export interface CreateSessionInput {
  tokenHash: string;
  userId: string;
  twoFactorVerified: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: Date;
}

export interface CreatePasskeyInput {
  credentialId: string;
  publicKey: Uint8Array;
  counter: number;
  deviceType: string;
  backedUp: boolean;
  transports: string[];
  name: string;
  userId: string;
}

export interface CreateChallengeInput {
  token: string;
  challenge: string;
  type: ChallengeType;
  userId?: string | null;
  metadata?: Record<string, unknown> | null;
  expiresAt: Date;
}

export interface CreateBookingInput {
  companionId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  date: string;
  startTime: string;
  hours: number;
  activity: string;
  note: string | null;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
}

export interface CreateReviewInput {
  companionId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
}

export interface CreateChatMessageInput {
  companionId: string;
  userId: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
}

export interface CreateSafetyReportInput {
  reporterId: string | null;
  companionId: string;
  reason: string;
  details: string;
}

export interface CreateTransactionInput {
  bookingId: string | null;
  userId: string;
  companionId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  failureReason?: string | null;
}

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
}

export interface CreateContactMessageInput {
  name: string;
  email: string;
  city?: string | null;
  subject: string;
  message: string;
}

export interface AppStore {
  readonly mode: 'prisma' | 'memory';
  close(): Promise<void>;

  // Users
  findUserById(id: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserByGoogleId(googleId: string): Promise<UserRecord | null>;
  findUserByCompanionId(companionId: string): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  createUser(input: CreateUserInput): Promise<UserRecord>;
  updateUser(
    id: string,
    patch: Partial<
      Pick<
        UserRecord,
        | 'name'
        | 'role'
        | 'companionId'
        | 'passwordHash'
        | 'googleId'
        | 'avatarUrl'
        | 'isAdultConfirmed'
        | 'acceptedTermsAt'
        | 'twoFactorEnabled'
        | 'twoFactorSecret'
      >
    >
  ): Promise<UserRecord>;
  deleteUserAccount(userId: string): Promise<boolean>;

  // Sessions
  createSession(input: CreateSessionInput): Promise<SessionRecord>;
  findSessionByTokenHash(tokenHash: string): Promise<{ session: SessionRecord; user: UserRecord } | null>;
  listSessionsByUserId(userId: string): Promise<SessionRecord[]>;
  updateSession(id: string, patch: Partial<Pick<SessionRecord, 'twoFactorVerified'>>): Promise<void>;
  deleteSessionById(id: string, userId: string): Promise<boolean>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  deleteSessionsByUserId(userId: string): Promise<void>;
  countSessionsByUserId(userId: string): Promise<number>;

  // Passkeys
  listPasskeysByUserId(userId: string): Promise<PasskeyRecord[]>;
  findPasskeyByCredentialId(credentialId: string): Promise<PasskeyRecord | null>;
  createPasskey(input: CreatePasskeyInput): Promise<PasskeyRecord>;
  updatePasskeyCounter(id: string, counter: number, lastUsedAt: Date): Promise<void>;
  deletePasskey(id: string, userId: string): Promise<boolean>;

  // Challenges
  createChallenge(input: CreateChallengeInput): Promise<ChallengeRecord>;
  findChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null>;
  deleteChallenge(token: string): Promise<void>;
  consumeChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null>;

  // Marketplace & Portals
  listCompanions(): Promise<CompanionRecord[]>;
  findCompanionById(id: string): Promise<CompanionRecord | null>;
  createCompanion(input: CreateCompanionInput): Promise<CompanionRecord>;
  updateCompanion(id: string, patch: Partial<CreateCompanionInput>): Promise<CompanionRecord | null>;
  deleteCompanion(id: string): Promise<boolean>;
  listReviewsByCompanionId(companionId: string): Promise<ReviewRecord[]>;
  createReview(input: CreateReviewInput): Promise<ReviewRecord>;
  listBookingsByUser(userId: string, email: string): Promise<BookingRecord[]>;
  listAllBookings(): Promise<BookingRecord[]>;
  listBookingsByCompanion(companionId: string): Promise<BookingRecord[]>;
  listBookingsByCompanionAndDate(companionId: string, date: string): Promise<BookingRecord[]>;
  createBooking(input: CreateBookingInput): Promise<BookingRecord>;
  cancelBooking(id: string, userId: string): Promise<BookingRecord | null>;
  updateBookingStatus(
    id: string,
    status: BookingStatus,
    companionId?: string
  ): Promise<BookingRecord | null>;

  // Transactions
  createTransaction(input: CreateTransactionInput): Promise<TransactionRecord>;
  listTransactionsByUser(userId: string): Promise<TransactionRecord[]>;
  listAllTransactions(): Promise<TransactionRecord[]>;
  updateTransactionStatusByBooking(bookingId: string, status: PaymentStatus): Promise<void>;

  // Notifications
  createNotification(input: CreateNotificationInput): Promise<NotificationRecord>;
  listNotificationsByUser(userId: string): Promise<NotificationRecord[]>;
  markNotificationRead(id: string, userId: string): Promise<NotificationRecord | null>;
  markAllNotificationsRead(userId: string): Promise<void>;

  // Chat & Contact
  listChatMessages(companionId: string, userId: string): Promise<ChatMessageRecord[]>;
  createChatMessage(input: CreateChatMessageInput): Promise<ChatMessageRecord>;
  listChatThreadsForUser(userId: string): Promise<ChatThreadSummary[]>;
  listChatThreadsForCompanion(companionId: string): Promise<ChatThreadSummary[]>;
  createContactMessage(input: CreateContactMessageInput): Promise<ContactMessageRecord>;
  listContactMessages(): Promise<ContactMessageRecord[]>;
  updateContactMessageStatus(id: string, status: 'open' | 'resolved'): Promise<ContactMessageRecord | null>;

  // Safety: Reports & Blocks
  createSafetyReport(input: CreateSafetyReportInput): Promise<SafetyReportRecord>;
  listSafetyReports(): Promise<SafetyReportRecord[]>;
  updateSafetyReportStatus(id: string, status: ReportStatus): Promise<SafetyReportRecord | null>;
  listBlockedCompanions(userId: string): Promise<UserBlockRecord[]>;
  isCompanionBlocked(userId: string, companionId: string): Promise<boolean>;
  blockCompanion(userId: string, companionId: string): Promise<UserBlockRecord>;
  unblockCompanion(userId: string, companionId: string): Promise<boolean>;
}

const DEFAULT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export class MemoryStore implements AppStore {
  readonly mode = 'memory' as const;
  private users = new Map<string, UserRecord>();
  private sessions = new Map<string, SessionRecord>();
  private passkeys = new Map<string, PasskeyRecord>();
  private challenges = new Map<string, ChallengeRecord>();
  private companions: CompanionRecord[] = [];
  private reviews: ReviewRecord[] = [];
  private bookings: BookingRecord[] = [];
  private transactions: TransactionRecord[] = [];
  private notifications: NotificationRecord[] = [];
  private chatMessages: ChatMessageRecord[] = [];
  private contactMessages: ContactMessageRecord[] = [];
  private safetyReports: SafetyReportRecord[] = [];
  private userBlocks: UserBlockRecord[] = [];
  private bootstrappedPromise: Promise<void> | null = null;

  private ensureSeeded(): Promise<void> {
    if (!this.bootstrappedPromise) {
      this.bootstrappedPromise = resolveEnvAdmin().then((admin) => {
        if (!admin) return;
        const exists = Array.from(this.users.values()).some((u) => u.email === admin.email);
        if (!exists) {
          const id = crypto.randomUUID();
          this.users.set(id, buildEnvAdminRecord(id, admin));
        }
      });
    }
    return this.bootstrappedPromise;
  }

  async close(): Promise<void> {}

  async findUserById(id: string): Promise<UserRecord | null> {
    await this.ensureSeeded();
    return this.users.get(id) ?? null;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    await this.ensureSeeded();
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return user;
    }
    return null;
  }

  async findUserByGoogleId(googleId: string): Promise<UserRecord | null> {
    await this.ensureSeeded();
    for (const user of this.users.values()) {
      if (user.googleId === googleId) return user;
    }
    return null;
  }

  async findUserByCompanionId(companionId: string): Promise<UserRecord | null> {
    await this.ensureSeeded();
    for (const user of this.users.values()) {
      if (user.companionId === companionId) return user;
    }
    return null;
  }

  async listUsers(): Promise<UserRecord[]> {
    await this.ensureSeeded();
    return Array.from(this.users.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    await this.ensureSeeded();
    const now = new Date();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      email: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      role: input.role ?? 'user',
      companionId: input.companionId ?? null,
      passwordHash: input.passwordHash ?? null,
      googleId: input.googleId ?? null,
      avatarUrl: input.avatarUrl ?? null,
      isAdultConfirmed: input.isAdultConfirmed ?? true,
      acceptedTermsAt: input.acceptedTermsAt ?? now,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(
    id: string,
    patch: Partial<
      Pick<
        UserRecord,
        | 'name'
        | 'role'
        | 'companionId'
        | 'passwordHash'
        | 'googleId'
        | 'avatarUrl'
        | 'isAdultConfirmed'
        | 'acceptedTermsAt'
        | 'twoFactorEnabled'
        | 'twoFactorSecret'
      >
    >
  ): Promise<UserRecord> {
    await this.ensureSeeded();
    const existing = this.users.get(id);
    if (!existing) throw new Error('User not found');
    const updated: UserRecord = { ...existing, ...patch, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async deleteUserAccount(userId: string): Promise<boolean> {
    await this.ensureSeeded();
    const user = this.users.get(userId);
    if (!user) return false;
    await this.deleteSessionsByUserId(userId);
    for (const [pid, pk] of this.passkeys.entries()) {
      if (pk.userId === userId) this.passkeys.delete(pid);
    }
    this.userBlocks = this.userBlocks.filter((b) => b.user_id !== userId);
    this.notifications = this.notifications.filter((n) => n.user_id !== userId);
    if (user.companionId) {
      await this.deleteCompanion(user.companionId);
    }
    this.users.delete(userId);
    return true;
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    const session: SessionRecord = {
      id: crypto.randomUUID(),
      tokenHash: input.tokenHash,
      userId: input.userId,
      twoFactorVerified: input.twoFactorVerified,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt: input.expiresAt,
      createdAt: new Date(),
    };
    this.sessions.set(session.id, session);
    return session;
  }

  async findSessionByTokenHash(
    tokenHash: string
  ): Promise<{ session: SessionRecord; user: UserRecord } | null> {
    await this.ensureSeeded();
    const now = Date.now();
    for (const session of this.sessions.values()) {
      if (session.tokenHash === tokenHash) {
        if (session.expiresAt.getTime() <= now) {
          this.sessions.delete(session.id);
          return null;
        }
        const user = this.users.get(session.userId);
        if (!user) return null;
        return { session, user };
      }
    }
    return null;
  }

  async listSessionsByUserId(userId: string): Promise<SessionRecord[]> {
    const now = Date.now();
    return Array.from(this.sessions.values())
      .filter((s) => s.userId === userId && s.expiresAt.getTime() > now)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async updateSession(
    id: string,
    patch: Partial<Pick<SessionRecord, 'twoFactorVerified'>>
  ): Promise<void> {
    const existing = this.sessions.get(id);
    if (!existing) return;
    this.sessions.set(id, { ...existing, ...patch });
  }

  async deleteSessionById(id: string, userId: string): Promise<boolean> {
    const existing = this.sessions.get(id);
    if (!existing || existing.userId !== userId) return false;
    return this.sessions.delete(id);
  }

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.tokenHash === tokenHash) {
        this.sessions.delete(id);
      }
    }
  }

  async deleteSessionsByUserId(userId: string): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(id);
      }
    }
  }

  async countSessionsByUserId(userId: string): Promise<number> {
    const now = Date.now();
    let count = 0;
    for (const session of this.sessions.values()) {
      if (session.userId === userId && session.expiresAt.getTime() > now) {
        count += 1;
      }
    }
    return count;
  }

  async listPasskeysByUserId(userId: string): Promise<PasskeyRecord[]> {
    return Array.from(this.passkeys.values())
      .filter((pk) => pk.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findPasskeyByCredentialId(credentialId: string): Promise<PasskeyRecord | null> {
    for (const pk of this.passkeys.values()) {
      if (pk.credentialId === credentialId) return pk;
    }
    return null;
  }

  async createPasskey(input: CreatePasskeyInput): Promise<PasskeyRecord> {
    const pk: PasskeyRecord = {
      id: crypto.randomUUID(),
      credentialId: input.credentialId,
      publicKey: new Uint8Array(input.publicKey),
      counter: input.counter,
      deviceType: input.deviceType,
      backedUp: input.backedUp,
      transports: input.transports,
      name: input.name,
      userId: input.userId,
      createdAt: new Date(),
      lastUsedAt: null,
    };
    this.passkeys.set(pk.id, pk);
    return pk;
  }

  async updatePasskeyCounter(id: string, counter: number, lastUsedAt: Date): Promise<void> {
    const existing = this.passkeys.get(id);
    if (!existing) return;
    this.passkeys.set(id, { ...existing, counter, lastUsedAt });
  }

  async deletePasskey(id: string, userId: string): Promise<boolean> {
    const existing = this.passkeys.get(id);
    if (!existing || existing.userId !== userId) return false;
    return this.passkeys.delete(id);
  }

  async createChallenge(input: CreateChallengeInput): Promise<ChallengeRecord> {
    const record: ChallengeRecord = {
      id: crypto.randomUUID(),
      token: input.token,
      challenge: input.challenge,
      type: input.type,
      userId: input.userId ?? null,
      metadata: input.metadata ?? null,
      expiresAt: input.expiresAt,
      createdAt: new Date(),
    };
    this.challenges.set(record.token, record);
    return record;
  }

  async findChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null> {
    const record = this.challenges.get(token);
    if (!record) return null;
    if (record.type !== type || record.expiresAt.getTime() <= Date.now()) {
      this.challenges.delete(token);
      return null;
    }
    return record;
  }

  async deleteChallenge(token: string): Promise<void> {
    this.challenges.delete(token);
  }

  async consumeChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null> {
    const record = this.challenges.get(token);
    if (!record) return null;
    this.challenges.delete(token);
    if (record.type !== type || record.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    return record;
  }

  async listCompanions(): Promise<CompanionRecord[]> {
    return [...this.companions].sort((a, b) => b.rating - a.rating);
  }

  async findCompanionById(id: string): Promise<CompanionRecord | null> {
    return this.companions.find((c) => c.id === id) ?? null;
  }

  async createCompanion(input: CreateCompanionInput): Promise<CompanionRecord> {
    const companion: CompanionRecord = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      age: input.age,
      city: input.city.trim(),
      bio: input.bio.trim(),
      photo_url: input.photo_url.trim(),
      interests: input.interests,
      hourly_rate: input.hourly_rate,
      rating: 5.0,
      reviews_count: 0,
      languages: input.languages,
      available_days: input.available_days ?? DEFAULT_DAYS,
      available_hours: input.available_hours ?? '10:00 - 21:00',
      is_available: input.is_available ?? true,
      is_suspended: input.is_suspended ?? false,
      verification_status: input.verification_status ?? 'pending',
      id_doc_type: input.id_doc_type ?? null,
      id_doc_last4: input.id_doc_last4 ?? null,
    };
    this.companions.unshift(companion);
    return companion;
  }

  async updateCompanion(
    id: string,
    patch: Partial<CreateCompanionInput>
  ): Promise<CompanionRecord | null> {
    const idx = this.companions.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated: CompanionRecord = {
      ...this.companions[idx],
      ...patch,
    };
    this.companions[idx] = updated;
    return updated;
  }

  async deleteCompanion(id: string): Promise<boolean> {
    const before = this.companions.length;
    this.companions = this.companions.filter((c) => c.id !== id);
    if (this.companions.length === before) return false;
    for (const [uid, user] of this.users.entries()) {
      if (user.companionId === id) {
        this.users.set(uid, { ...user, companionId: null, updatedAt: new Date() });
      }
    }
    return true;
  }

  async listReviewsByCompanionId(companionId: string): Promise<ReviewRecord[]> {
    return this.reviews
      .filter((r) => r.companion_id === companionId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async createReview(input: CreateReviewInput): Promise<ReviewRecord> {
    const review: ReviewRecord = {
      id: crypto.randomUUID(),
      companion_id: input.companionId,
      user_id: input.userId,
      author_name: input.authorName,
      rating: input.rating,
      comment: input.comment,
      created_at: new Date().toISOString(),
    };
    this.reviews.unshift(review);

    const compReviews = this.reviews.filter((r) => r.companion_id === input.companionId);
    const avg =
      compReviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, compReviews.length);
    const idx = this.companions.findIndex((c) => c.id === input.companionId);
    if (idx !== -1) {
      this.companions[idx] = {
        ...this.companions[idx],
        rating: Number(avg.toFixed(1)),
        reviews_count: compReviews.length,
      };
    }
    return review;
  }

  async listBookingsByUser(userId: string, email: string): Promise<BookingRecord[]> {
    const normalized = email.trim().toLowerCase();
    return this.bookings
      .filter((b) => b.user_id === userId || b.customer_email.toLowerCase() === normalized)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    return [...this.bookings].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listBookingsByCompanion(companionId: string): Promise<BookingRecord[]> {
    return this.bookings
      .filter((b) => b.companion_id === companionId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listBookingsByCompanionAndDate(
    companionId: string,
    date: string
  ): Promise<BookingRecord[]> {
    return this.bookings.filter(
      (b) => b.companion_id === companionId && b.date === date && b.status !== 'cancelled'
    );
  }

  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    const booking: BookingRecord = {
      id: crypto.randomUUID(),
      companion_id: input.companionId,
      user_id: input.userId,
      customer_name: input.customerName,
      customer_email: input.customerEmail.toLowerCase(),
      date: input.date,
      start_time: input.startTime,
      hours: input.hours,
      activity: input.activity,
      note: input.note,
      total_price: input.totalPrice,
      payment_method: input.paymentMethod,
      payment_status: input.paymentStatus,
      payment_reference: input.paymentReference,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    this.bookings.unshift(booking);
    return booking;
  }

  async cancelBooking(id: string, userId: string): Promise<BookingRecord | null> {
    const idx = this.bookings.findIndex((b) => b.id === id && b.user_id === userId);
    if (idx === -1) return null;
    const current = this.bookings[idx];
    if (current.status === 'completed' || current.status === 'cancelled') {
      return current;
    }
    const nextPaymentStatus: PaymentStatus =
      current.payment_status === 'paid' ? 'refunded' : current.payment_status;
    this.bookings[idx] = {
      ...current,
      status: 'cancelled',
      payment_status: nextPaymentStatus,
    };
    await this.updateTransactionStatusByBooking(id, nextPaymentStatus);
    return this.bookings[idx];
  }

  async updateBookingStatus(
    id: string,
    status: BookingStatus,
    companionId?: string
  ): Promise<BookingRecord | null> {
    const idx = this.bookings.findIndex(
      (b) => b.id === id && (!companionId || b.companion_id === companionId)
    );
    if (idx === -1) return null;
    const current = this.bookings[idx];
    const nextPaymentStatus: PaymentStatus =
      status === 'cancelled' && current.payment_status === 'paid'
        ? 'refunded'
        : current.payment_status;
    this.bookings[idx] = { ...current, status, payment_status: nextPaymentStatus };
    await this.updateTransactionStatusByBooking(id, nextPaymentStatus);
    return this.bookings[idx];
  }

  async createTransaction(input: CreateTransactionInput): Promise<TransactionRecord> {
    const tx: TransactionRecord = {
      id: crypto.randomUUID(),
      booking_id: input.bookingId,
      user_id: input.userId,
      companion_id: input.companionId,
      amount: input.amount,
      method: input.method,
      status: input.status,
      reference: input.reference,
      failure_reason: input.failureReason ?? null,
      created_at: new Date().toISOString(),
    };
    this.transactions.unshift(tx);
    return tx;
  }

  async listTransactionsByUser(userId: string): Promise<TransactionRecord[]> {
    return this.transactions
      .filter((t) => t.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listAllTransactions(): Promise<TransactionRecord[]> {
    return [...this.transactions].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async updateTransactionStatusByBooking(bookingId: string, status: PaymentStatus): Promise<void> {
    this.transactions = this.transactions.map((t) =>
      t.booking_id === bookingId ? { ...t, status } : t
    );
  }

  async createNotification(input: CreateNotificationInput): Promise<NotificationRecord> {
    const n: NotificationRecord = {
      id: crypto.randomUUID(),
      user_id: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      is_read: false,
      link: input.link ?? null,
      created_at: new Date().toISOString(),
    };
    this.notifications.unshift(n);
    return n;
  }

  async listNotificationsByUser(userId: string): Promise<NotificationRecord[]> {
    return this.notifications
      .filter((n) => n.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 40);
  }

  async markNotificationRead(id: string, userId: string): Promise<NotificationRecord | null> {
    const idx = this.notifications.findIndex((n) => n.id === id && n.user_id === userId);
    if (idx === -1) return null;
    this.notifications[idx] = { ...this.notifications[idx], is_read: true };
    return this.notifications[idx];
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    this.notifications = this.notifications.map((n) =>
      n.user_id === userId ? { ...n, is_read: true } : n
    );
  }

  async listChatMessages(companionId: string, userId: string): Promise<ChatMessageRecord[]> {
    return this.chatMessages
      .filter((m) => m.companion_id === companionId && m.user_id === userId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  async createChatMessage(input: CreateChatMessageInput): Promise<ChatMessageRecord> {
    const msg: ChatMessageRecord = {
      id: crypto.randomUUID(),
      companion_id: input.companionId,
      user_id: input.userId,
      sender_role: input.senderRole,
      sender_name: input.senderName,
      body: input.body,
      created_at: new Date().toISOString(),
    };
    this.chatMessages.push(msg);
    return msg;
  }

  async listChatThreadsForUser(userId: string): Promise<ChatThreadSummary[]> {
    await this.ensureSeeded();
    const groups = new Map<string, ChatMessageRecord[]>();
    for (const msg of this.chatMessages) {
      if (msg.user_id === userId) {
        const list = groups.get(msg.companion_id) ?? [];
        list.push(msg);
        groups.set(msg.companion_id, list);
      }
    }
    const user = this.users.get(userId);
    const summaries: ChatThreadSummary[] = [];
    for (const [companionId, list] of groups.entries()) {
      list.sort((a, b) => a.created_at.localeCompare(b.created_at));
      const last = list[list.length - 1];
      const comp = this.companions.find((c) => c.id === companionId);
      summaries.push({
        companion_id: companionId,
        companion_name: comp?.name ?? 'Companion',
        user_id: userId,
        customer_name: user?.name ?? 'Customer',
        last_message: last.body,
        last_message_at: last.created_at,
        message_count: list.length,
      });
    }
    return summaries.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  }

  async listChatThreadsForCompanion(companionId: string): Promise<ChatThreadSummary[]> {
    await this.ensureSeeded();
    const groups = new Map<string, ChatMessageRecord[]>();
    for (const msg of this.chatMessages) {
      if (msg.companion_id === companionId) {
        const list = groups.get(msg.user_id) ?? [];
        list.push(msg);
        groups.set(msg.user_id, list);
      }
    }
    const comp = this.companions.find((c) => c.id === companionId);
    const summaries: ChatThreadSummary[] = [];
    for (const [userId, list] of groups.entries()) {
      list.sort((a, b) => a.created_at.localeCompare(b.created_at));
      const last = list[list.length - 1];
      const user = this.users.get(userId);
      summaries.push({
        companion_id: companionId,
        companion_name: comp?.name ?? 'Companion',
        user_id: userId,
        customer_name: user?.name ?? 'Customer',
        last_message: last.body,
        last_message_at: last.created_at,
        message_count: list.length,
      });
    }
    return summaries.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  }

  async createContactMessage(input: CreateContactMessageInput): Promise<ContactMessageRecord> {
    const msg: ContactMessageRecord = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email.toLowerCase(),
      city: input.city ?? null,
      subject: input.subject,
      message: input.message,
      status: 'open',
      created_at: new Date().toISOString(),
    };
    this.contactMessages.unshift(msg);
    return msg;
  }

  async listContactMessages(): Promise<ContactMessageRecord[]> {
    return [...this.contactMessages].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async updateContactMessageStatus(
    id: string,
    status: 'open' | 'resolved'
  ): Promise<ContactMessageRecord | null> {
    const idx = this.contactMessages.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.contactMessages[idx] = { ...this.contactMessages[idx], status };
    return this.contactMessages[idx];
  }

  async createSafetyReport(input: CreateSafetyReportInput): Promise<SafetyReportRecord> {
    const report: SafetyReportRecord = {
      id: crypto.randomUUID(),
      reporter_id: input.reporterId,
      companion_id: input.companionId,
      reason: input.reason,
      details: input.details,
      status: 'open',
      created_at: new Date().toISOString(),
    };
    this.safetyReports.unshift(report);
    return report;
  }

  async listSafetyReports(): Promise<SafetyReportRecord[]> {
    return [...this.safetyReports].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async updateSafetyReportStatus(
    id: string,
    status: ReportStatus
  ): Promise<SafetyReportRecord | null> {
    const idx = this.safetyReports.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    this.safetyReports[idx] = { ...this.safetyReports[idx], status };
    return this.safetyReports[idx];
  }

  async listBlockedCompanions(userId: string): Promise<UserBlockRecord[]> {
    return this.userBlocks.filter((b) => b.user_id === userId);
  }

  async isCompanionBlocked(userId: string, companionId: string): Promise<boolean> {
    return this.userBlocks.some((b) => b.user_id === userId && b.companion_id === companionId);
  }

  async blockCompanion(userId: string, companionId: string): Promise<UserBlockRecord> {
    const existing = this.userBlocks.find(
      (b) => b.user_id === userId && b.companion_id === companionId
    );
    if (existing) return existing;
    const block: UserBlockRecord = {
      id: crypto.randomUUID(),
      user_id: userId,
      companion_id: companionId,
      created_at: new Date().toISOString(),
    };
    this.userBlocks.push(block);
    return block;
  }

  async unblockCompanion(userId: string, companionId: string): Promise<boolean> {
    const before = this.userBlocks.length;
    this.userBlocks = this.userBlocks.filter(
      (b) => !(b.user_id === userId && b.companion_id === companionId)
    );
    return this.userBlocks.length < before;
  }
}

function toCompanionRecord(c: Companion): CompanionRecord {
  return {
    id: c.id,
    name: c.name,
    age: c.age,
    city: c.city,
    bio: c.bio,
    photo_url: c.photoUrl,
    interests: c.interests,
    hourly_rate: c.hourlyRate,
    rating: c.rating,
    reviews_count: c.reviewsCount,
    languages: c.languages,
    available_days: c.availableDays,
    available_hours: c.availableHours,
    is_available: c.isAvailable,
    is_suspended: c.isSuspended,
    verification_status: c.verificationStatus as VerificationStatus,
    id_doc_type: c.idDocType,
    id_doc_last4: c.idDocLast4,
  };
}

function toBookingRecord(b: Booking): BookingRecord {
  return {
    id: b.id,
    companion_id: b.companionId,
    user_id: b.userId,
    customer_name: b.customerName,
    customer_email: b.customerEmail,
    date: b.date,
    start_time: b.startTime,
    hours: b.hours,
    activity: b.activity,
    note: b.note,
    total_price: b.totalPrice,
    payment_method: b.paymentMethod as PaymentMethod,
    payment_status: b.paymentStatus as PaymentStatus,
    payment_reference: b.paymentReference,
    status: b.status as BookingStatus,
    created_at: b.createdAt.toISOString(),
  };
}

export class PrismaStore implements AppStore {
  readonly mode = 'prisma' as const;

  constructor(private readonly prisma: PrismaClient) {}

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  }

  async findUserByGoogleId(googleId: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { googleId } });
  }

  async findUserByCompanionId(companionId: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { companionId } });
  }

  async listUsers(): Promise<UserRecord[]> {
    return this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    return this.prisma.user.create({
      data: {
        email: input.email.trim().toLowerCase(),
        name: input.name.trim(),
        role: input.role ?? 'user',
        companionId: input.companionId ?? null,
        passwordHash: input.passwordHash ?? null,
        googleId: input.googleId ?? null,
        avatarUrl: input.avatarUrl ?? null,
        isAdultConfirmed: input.isAdultConfirmed ?? true,
        acceptedTermsAt: input.acceptedTermsAt ?? new Date(),
      },
    });
  }

  async updateUser(
    id: string,
    patch: Partial<
      Pick<
        UserRecord,
        | 'name'
        | 'role'
        | 'companionId'
        | 'passwordHash'
        | 'googleId'
        | 'avatarUrl'
        | 'isAdultConfirmed'
        | 'acceptedTermsAt'
        | 'twoFactorEnabled'
        | 'twoFactorSecret'
      >
    >
  ): Promise<UserRecord> {
    return this.prisma.user.update({ where: { id }, data: patch });
  }

  async deleteUserAccount(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return false;
    await this.prisma.userBlock.deleteMany({ where: { userId } });
    await this.prisma.notification.deleteMany({ where: { userId } });
    await this.prisma.user.delete({ where: { id: userId } });
    if (user.companionId) {
      await this.prisma.companion.deleteMany({ where: { id: user.companionId } });
    }
    return true;
  }

  async createSession(input: CreateSessionInput): Promise<SessionRecord> {
    return this.prisma.session.create({ data: input });
  }

  async findSessionByTokenHash(
    tokenHash: string
  ): Promise<{ session: SessionRecord; user: UserRecord } | null> {
    const found = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!found) return null;
    if (found.expiresAt.getTime() <= Date.now()) {
      await this.prisma.session.delete({ where: { id: found.id } }).catch(() => {});
      return null;
    }
    const { user, ...session } = found;
    return { session, user };
  }

  async listSessionsByUserId(userId: string): Promise<SessionRecord[]> {
    return this.prisma.session.findMany({
      where: { userId, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateSession(
    id: string,
    patch: Partial<Pick<SessionRecord, 'twoFactorVerified'>>
  ): Promise<void> {
    await this.prisma.session.update({ where: { id }, data: patch });
  }

  async deleteSessionById(id: string, userId: string): Promise<boolean> {
    const res = await this.prisma.session.deleteMany({ where: { id, userId } });
    return res.count > 0;
  }

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash } });
  }

  async deleteSessionsByUserId(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { userId } });
  }

  async countSessionsByUserId(userId: string): Promise<number> {
    return this.prisma.session.count({
      where: { userId, expiresAt: { gt: new Date() } },
    });
  }

  async listPasskeysByUserId(userId: string): Promise<PasskeyRecord[]> {
    const rows = await this.prisma.passkey.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((pk) => ({ ...pk, publicKey: new Uint8Array(pk.publicKey) }));
  }

  async findPasskeyByCredentialId(credentialId: string): Promise<PasskeyRecord | null> {
    const pk = await this.prisma.passkey.findUnique({ where: { credentialId } });
    return pk ? { ...pk, publicKey: new Uint8Array(pk.publicKey) } : null;
  }

  async createPasskey(input: CreatePasskeyInput): Promise<PasskeyRecord> {
    const pk = await this.prisma.passkey.create({
      data: {
        credentialId: input.credentialId,
        publicKey: Buffer.from(input.publicKey),
        counter: input.counter,
        deviceType: input.deviceType,
        backedUp: input.backedUp,
        transports: input.transports,
        name: input.name,
        userId: input.userId,
      },
    });
    return { ...pk, publicKey: new Uint8Array(pk.publicKey) };
  }

  async updatePasskeyCounter(id: string, counter: number, lastUsedAt: Date): Promise<void> {
    await this.prisma.passkey.update({
      where: { id },
      data: { counter, lastUsedAt },
    });
  }

  async deletePasskey(id: string, userId: string): Promise<boolean> {
    const res = await this.prisma.passkey.deleteMany({ where: { id, userId } });
    return res.count > 0;
  }

  async createChallenge(input: CreateChallengeInput): Promise<ChallengeRecord> {
    const row = await this.prisma.authChallenge.create({
      data: {
        token: input.token,
        challenge: input.challenge,
        type: input.type,
        userId: input.userId ?? null,
        metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
        expiresAt: input.expiresAt,
      },
    });
    return {
      ...row,
      metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    };
  }

  async findChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null> {
    const row = await this.prisma.authChallenge.findUnique({ where: { token } });
    if (!row) return null;
    if (row.type !== type || row.expiresAt.getTime() <= Date.now()) {
      await this.prisma.authChallenge.delete({ where: { id: row.id } }).catch(() => {});
      return null;
    }
    return {
      ...row,
      metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    };
  }

  async deleteChallenge(token: string): Promise<void> {
    await this.prisma.authChallenge.deleteMany({ where: { token } });
  }

  async consumeChallenge(token: string, type: ChallengeType): Promise<ChallengeRecord | null> {
    const row = await this.prisma.authChallenge.findUnique({ where: { token } });
    if (!row) return null;
    await this.prisma.authChallenge.delete({ where: { id: row.id } }).catch(() => {});
    if (row.type !== type || row.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    return {
      ...row,
      metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    };
  }

  async listCompanions(): Promise<CompanionRecord[]> {
    const rows = await this.prisma.companion.findMany({ orderBy: { rating: 'desc' } });
    return rows.map(toCompanionRecord);
  }

  async findCompanionById(id: string): Promise<CompanionRecord | null> {
    const c = await this.prisma.companion.findUnique({ where: { id } });
    return c ? toCompanionRecord(c) : null;
  }

  async createCompanion(input: CreateCompanionInput): Promise<CompanionRecord> {
    const c = await this.prisma.companion.create({
      data: {
        name: input.name.trim(),
        age: input.age,
        city: input.city.trim(),
        bio: input.bio.trim(),
        photoUrl: input.photo_url.trim(),
        interests: input.interests,
        hourlyRate: input.hourly_rate,
        languages: input.languages,
        availableDays: input.available_days ?? DEFAULT_DAYS,
        availableHours: input.available_hours ?? '10:00 - 21:00',
        isAvailable: input.is_available ?? true,
        isSuspended: input.is_suspended ?? false,
        verificationStatus: input.verification_status ?? 'pending',
        idDocType: input.id_doc_type ?? null,
        idDocLast4: input.id_doc_last4 ?? null,
      },
    });
    return toCompanionRecord(c);
  }

  async updateCompanion(
    id: string,
    patch: Partial<CreateCompanionInput>
  ): Promise<CompanionRecord | null> {
    const existing = await this.prisma.companion.findUnique({ where: { id } });
    if (!existing) return null;
    const c = await this.prisma.companion.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.age !== undefined ? { age: patch.age } : {}),
        ...(patch.city !== undefined ? { city: patch.city.trim() } : {}),
        ...(patch.bio !== undefined ? { bio: patch.bio.trim() } : {}),
        ...(patch.photo_url !== undefined ? { photoUrl: patch.photo_url.trim() } : {}),
        ...(patch.interests !== undefined ? { interests: patch.interests } : {}),
        ...(patch.hourly_rate !== undefined ? { hourlyRate: patch.hourly_rate } : {}),
        ...(patch.languages !== undefined ? { languages: patch.languages } : {}),
        ...(patch.available_days !== undefined ? { availableDays: patch.available_days } : {}),
        ...(patch.available_hours !== undefined ? { availableHours: patch.available_hours } : {}),
        ...(patch.is_available !== undefined ? { isAvailable: patch.is_available } : {}),
        ...(patch.is_suspended !== undefined ? { isSuspended: patch.is_suspended } : {}),
        ...(patch.verification_status !== undefined
          ? { verificationStatus: patch.verification_status }
          : {}),
        ...(patch.id_doc_type !== undefined ? { idDocType: patch.id_doc_type } : {}),
        ...(patch.id_doc_last4 !== undefined ? { idDocLast4: patch.id_doc_last4 } : {}),
      },
    });
    return toCompanionRecord(c);
  }

  async deleteCompanion(id: string): Promise<boolean> {
    const res = await this.prisma.companion.deleteMany({ where: { id } });
    return res.count > 0;
  }

  async listReviewsByCompanionId(companionId: string): Promise<ReviewRecord[]> {
    const rows = await this.prisma.review.findMany({
      where: { companionId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      companion_id: r.companionId,
      user_id: r.userId,
      author_name: r.authorName,
      rating: r.rating,
      comment: r.comment,
      created_at: r.createdAt.toISOString(),
    }));
  }

  async createReview(input: CreateReviewInput): Promise<ReviewRecord> {
    const r = await this.prisma.review.create({
      data: {
        companionId: input.companionId,
        userId: input.userId,
        authorName: input.authorName,
        rating: input.rating,
        comment: input.comment,
      },
    });
    const all = await this.prisma.review.findMany({ where: { companionId: input.companionId } });
    const avg = all.reduce((sum, row) => sum + row.rating, 0) / Math.max(1, all.length);
    await this.prisma.companion.update({
      where: { id: input.companionId },
      data: { rating: Number(avg.toFixed(1)), reviewsCount: all.length },
    });
    return {
      id: r.id,
      companion_id: r.companionId,
      user_id: r.userId,
      author_name: r.authorName,
      rating: r.rating,
      comment: r.comment,
      created_at: r.createdAt.toISOString(),
    };
  }

  async listBookingsByUser(userId: string, email: string): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        OR: [{ userId }, { customerEmail: email.trim().toLowerCase() }],
      },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toBookingRecord);
  }

  async listAllBookings(): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toBookingRecord);
  }

  async listBookingsByCompanion(companionId: string): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      where: { companionId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toBookingRecord);
  }

  async listBookingsByCompanionAndDate(
    companionId: string,
    date: string
  ): Promise<BookingRecord[]> {
    const rows = await this.prisma.booking.findMany({
      where: { companionId, date, status: { not: 'cancelled' } },
    });
    return rows.map(toBookingRecord);
  }

  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    const b = await this.prisma.booking.create({
      data: {
        companionId: input.companionId,
        userId: input.userId,
        customerName: input.customerName,
        customerEmail: input.customerEmail.toLowerCase(),
        date: input.date,
        startTime: input.startTime,
        hours: input.hours,
        activity: input.activity,
        note: input.note,
        totalPrice: input.totalPrice,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        paymentReference: input.paymentReference,
      },
    });
    return toBookingRecord(b);
  }

  async cancelBooking(id: string, userId: string): Promise<BookingRecord | null> {
    const existing = await this.prisma.booking.findFirst({ where: { id, userId } });
    if (!existing) return null;
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      return toBookingRecord(existing);
    }
    const nextPaymentStatus =
      existing.paymentStatus === 'paid' ? 'refunded' : existing.paymentStatus;
    const b = await this.prisma.booking.update({
      where: { id },
      data: {
        status: 'cancelled',
        paymentStatus: nextPaymentStatus,
      },
    });
    await this.updateTransactionStatusByBooking(id, nextPaymentStatus as PaymentStatus);
    return toBookingRecord(b);
  }

  async updateBookingStatus(
    id: string,
    status: BookingStatus,
    companionId?: string
  ): Promise<BookingRecord | null> {
    const existing = await this.prisma.booking.findFirst({
      where: companionId ? { id, companionId } : { id },
    });
    if (!existing) return null;
    const nextPaymentStatus =
      status === 'cancelled' && existing.paymentStatus === 'paid'
        ? 'refunded'
        : existing.paymentStatus;
    const b = await this.prisma.booking.update({
      where: { id },
      data: {
        status,
        paymentStatus: nextPaymentStatus,
      },
    });
    await this.updateTransactionStatusByBooking(id, nextPaymentStatus as PaymentStatus);
    return toBookingRecord(b);
  }

  async createTransaction(input: CreateTransactionInput): Promise<TransactionRecord> {
    const tx = await this.prisma.transaction.create({
      data: {
        bookingId: input.bookingId,
        userId: input.userId,
        companionId: input.companionId,
        amount: input.amount,
        method: input.method,
        status: input.status,
        reference: input.reference,
        failureReason: input.failureReason ?? null,
      },
    });
    return {
      id: tx.id,
      booking_id: tx.bookingId,
      user_id: tx.userId,
      companion_id: tx.companionId,
      amount: tx.amount,
      method: tx.method as PaymentMethod,
      status: tx.status as PaymentStatus,
      reference: tx.reference,
      failure_reason: tx.failureReason,
      created_at: tx.createdAt.toISOString(),
    };
  }

  async listTransactionsByUser(userId: string): Promise<TransactionRecord[]> {
    const rows = await this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((tx) => ({
      id: tx.id,
      booking_id: tx.bookingId,
      user_id: tx.userId,
      companion_id: tx.companionId,
      amount: tx.amount,
      method: tx.method as PaymentMethod,
      status: tx.status as PaymentStatus,
      reference: tx.reference,
      failure_reason: tx.failureReason,
      created_at: tx.createdAt.toISOString(),
    }));
  }

  async listAllTransactions(): Promise<TransactionRecord[]> {
    const rows = await this.prisma.transaction.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((tx) => ({
      id: tx.id,
      booking_id: tx.bookingId,
      user_id: tx.userId,
      companion_id: tx.companionId,
      amount: tx.amount,
      method: tx.method as PaymentMethod,
      status: tx.status as PaymentStatus,
      reference: tx.reference,
      failure_reason: tx.failureReason,
      created_at: tx.createdAt.toISOString(),
    }));
  }

  async updateTransactionStatusByBooking(bookingId: string, status: PaymentStatus): Promise<void> {
    await this.prisma.transaction.updateMany({ where: { bookingId }, data: { status } });
  }

  async createNotification(input: CreateNotificationInput): Promise<NotificationRecord> {
    const n = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
      },
    });
    return {
      id: n.id,
      user_id: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      is_read: n.isRead,
      link: n.link,
      created_at: n.createdAt.toISOString(),
    };
  }

  async listNotificationsByUser(userId: string): Promise<NotificationRecord[]> {
    const rows = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return rows.map((n) => ({
      id: n.id,
      user_id: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      is_read: n.isRead,
      link: n.link,
      created_at: n.createdAt.toISOString(),
    }));
  }

  async markNotificationRead(id: string, userId: string): Promise<NotificationRecord | null> {
    const existing = await this.prisma.notification.findFirst({ where: { id, userId } });
    if (!existing) return null;
    const n = await this.prisma.notification.update({ where: { id }, data: { isRead: true } });
    return {
      id: n.id,
      user_id: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      is_read: n.isRead,
      link: n.link,
      created_at: n.createdAt.toISOString(),
    };
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId }, data: { isRead: true } });
  }

  async listChatMessages(companionId: string, userId: string): Promise<ChatMessageRecord[]> {
    const rows = await this.prisma.chatMessage.findMany({
      where: { companionId, userId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((m) => ({
      id: m.id,
      companion_id: m.companionId,
      user_id: m.userId,
      sender_role: m.senderRole,
      sender_name: m.senderName,
      body: m.body,
      created_at: m.createdAt.toISOString(),
    }));
  }

  async createChatMessage(input: CreateChatMessageInput): Promise<ChatMessageRecord> {
    const m = await this.prisma.chatMessage.create({
      data: {
        companionId: input.companionId,
        userId: input.userId,
        senderRole: input.senderRole,
        senderName: input.senderName,
        body: input.body,
      },
    });
    return {
      id: m.id,
      companion_id: m.companionId,
      user_id: m.userId,
      sender_role: m.senderRole,
      sender_name: m.senderName,
      body: m.body,
      created_at: m.createdAt.toISOString(),
    };
  }

  async listChatThreadsForUser(userId: string): Promise<ChatThreadSummary[]> {
    const rows = await this.prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    const companions = await this.listCompanions();
    const user = await this.findUserById(userId);
    const groups = new Map<string, typeof rows>();
    for (const r of rows) {
      const arr = groups.get(r.companionId) ?? [];
      arr.push(r);
      groups.set(r.companionId, arr);
    }
    const result: ChatThreadSummary[] = [];
    for (const [cid, list] of groups.entries()) {
      const last = list[list.length - 1];
      const comp = companions.find((c) => c.id === cid);
      result.push({
        companion_id: cid,
        companion_name: comp?.name ?? 'Companion',
        user_id: userId,
        customer_name: user?.name ?? 'Customer',
        last_message: last.body,
        last_message_at: last.createdAt.toISOString(),
        message_count: list.length,
      });
    }
    return result.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  }

  async listChatThreadsForCompanion(companionId: string): Promise<ChatThreadSummary[]> {
    const rows = await this.prisma.chatMessage.findMany({
      where: { companionId },
      orderBy: { createdAt: 'asc' },
    });
    const comp = await this.findCompanionById(companionId);
    const users = await this.listUsers();
    const groups = new Map<string, typeof rows>();
    for (const r of rows) {
      const arr = groups.get(r.userId) ?? [];
      arr.push(r);
      groups.set(r.userId, arr);
    }
    const result: ChatThreadSummary[] = [];
    for (const [uid, list] of groups.entries()) {
      const last = list[list.length - 1];
      const usr = users.find((u) => u.id === uid);
      result.push({
        companion_id: companionId,
        companion_name: comp?.name ?? 'Companion',
        user_id: uid,
        customer_name: usr?.name ?? 'Customer',
        last_message: last.body,
        last_message_at: last.createdAt.toISOString(),
        message_count: list.length,
      });
    }
    return result.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  }

  async createContactMessage(input: CreateContactMessageInput): Promise<ContactMessageRecord> {
    const c = await this.prisma.contactMessage.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        city: input.city ?? null,
        subject: input.subject,
        message: input.message,
      },
    });
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      city: c.city,
      subject: c.subject,
      message: c.message,
      status: c.status as 'open' | 'resolved',
      created_at: c.createdAt.toISOString(),
    };
  }

  async listContactMessages(): Promise<ContactMessageRecord[]> {
    const rows = await this.prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      city: c.city,
      subject: c.subject,
      message: c.message,
      status: c.status as 'open' | 'resolved',
      created_at: c.createdAt.toISOString(),
    }));
  }

  async updateContactMessageStatus(
    id: string,
    status: 'open' | 'resolved'
  ): Promise<ContactMessageRecord | null> {
    const existing = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!existing) return null;
    const c = await this.prisma.contactMessage.update({ where: { id }, data: { status } });
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      city: c.city,
      subject: c.subject,
      message: c.message,
      status: c.status as 'open' | 'resolved',
      created_at: c.createdAt.toISOString(),
    };
  }

  async createSafetyReport(input: CreateSafetyReportInput): Promise<SafetyReportRecord> {
    const r = await this.prisma.safetyReport.create({
      data: {
        reporterId: input.reporterId,
        companionId: input.companionId,
        reason: input.reason,
        details: input.details,
      },
    });
    return {
      id: r.id,
      reporter_id: r.reporterId,
      companion_id: r.companionId,
      reason: r.reason,
      details: r.details,
      status: r.status as ReportStatus,
      created_at: r.createdAt.toISOString(),
    };
  }

  async listSafetyReports(): Promise<SafetyReportRecord[]> {
    const rows = await this.prisma.safetyReport.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((r) => ({
      id: r.id,
      reporter_id: r.reporterId,
      companion_id: r.companionId,
      reason: r.reason,
      details: r.details,
      status: r.status as ReportStatus,
      created_at: r.createdAt.toISOString(),
    }));
  }

  async updateSafetyReportStatus(
    id: string,
    status: ReportStatus
  ): Promise<SafetyReportRecord | null> {
    const existing = await this.prisma.safetyReport.findUnique({ where: { id } });
    if (!existing) return null;
    const r = await this.prisma.safetyReport.update({ where: { id }, data: { status } });
    return {
      id: r.id,
      reporter_id: r.reporterId,
      companion_id: r.companionId,
      reason: r.reason,
      details: r.details,
      status: r.status as ReportStatus,
      created_at: r.createdAt.toISOString(),
    };
  }

  async listBlockedCompanions(userId: string): Promise<UserBlockRecord[]> {
    const rows = await this.prisma.userBlock.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((b) => ({
      id: b.id,
      user_id: b.userId,
      companion_id: b.companionId,
      created_at: b.createdAt.toISOString(),
    }));
  }

  async isCompanionBlocked(userId: string, companionId: string): Promise<boolean> {
    const row = await this.prisma.userBlock.findUnique({
      where: { userId_companionId: { userId, companionId } },
    });
    return Boolean(row);
  }

  async blockCompanion(userId: string, companionId: string): Promise<UserBlockRecord> {
    const b = await this.prisma.userBlock.upsert({
      where: { userId_companionId: { userId, companionId } },
      update: {},
      create: { userId, companionId },
    });
    return {
      id: b.id,
      user_id: b.userId,
      companion_id: b.companionId,
      created_at: b.createdAt.toISOString(),
    };
  }

  async unblockCompanion(userId: string, companionId: string): Promise<boolean> {
    const res = await this.prisma.userBlock.deleteMany({ where: { userId, companionId } });
    return res.count > 0;
  }
}

export async function createStore(config: AppConfig): Promise<AppStore> {
  if (config.storageMode === 'memory') {
    return new MemoryStore();
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return new PrismaStore(prisma);
  } catch (err) {
    await prisma.$disconnect().catch(() => {});
    if (config.storageMode === 'prisma') {
      throw err;
    }
    console.warn(
      '[DUOZA] PostgreSQL is not reachable at DATABASE_URL; starting in sandbox memory store mode.'
    );
    return new MemoryStore();
  }
}
