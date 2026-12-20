import crypto from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { AppConfig } from '../config';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../services/store';

const uuidSchema = z.string().uuid('Invalid booking ID.');

const createBookingSchema = z
  .object({
    companionId: z.string().uuid('Invalid companion ID.'),
    customerName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    customerEmail: z.string().trim().email('Valid email is required.').max(200),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.')
      .refine((val) => {
        const parsed = new Date(`${val}T00:00:00Z`);
        if (Number.isNaN(parsed.getTime())) return false;
        const today = new Date().toISOString().slice(0, 10);
        return val >= today;
      }, 'Booking date cannot be in the past.'),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be HH:MM.')
      .optional()
      .default('17:00'),
    hours: z.number().int().min(1).max(12),
    activity: z.string().trim().min(1).max(120),
    note: z.string().trim().max(1000).nullable().optional(),
    paymentMethod: z.enum(['upi', 'card', 'pay_at_meetup']).optional().default('upi'),
    upiId: z.string().trim().max(100).optional(),
    cardLast4: z.string().trim().regex(/^\d{4}$/).optional(),
    platonicAgreed: z.literal(true, {
      message: 'Please confirm that this booking is strictly platonic.',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === 'upi' && data.upiId && !/^[\w.-]{2,}@[\w.-]{2,}$/.test(data.upiId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['upiId'],
        message: 'Enter a valid UPI ID (e.g. name@okaxis).',
      });
    }
  });

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function createBookingsRouter(
  store: AppStore,
  bookingLimiter: RequestHandler,
  config?: Pick<AppConfig, 'isProduction'>
) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const user = req.auth!.user;
      const bookings = await store.listBookingsByUser(user.id, user.email);
      res.json({ data: bookings });
    } catch (err) {
      next(err);
    }
  });

  router.get('/transactions', async (req, res, next) => {
    try {
      const txs = await store.listTransactionsByUser(req.auth!.user.id);
      res.json({ data: txs });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', bookingLimiter, async (req, res, next) => {
    try {
      const parsed = createBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message ?? 'Invalid booking request.',
        });
        return;
      }

      const input = parsed.data;
      const companion = await store.findCompanionById(input.companionId);
      if (!companion) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }
      if (companion.is_suspended || companion.verification_status === 'rejected') {
        res.status(403).json({ error: 'This companion profile is currently unavailable for booking.' });
        return;
      }
      if (!companion.is_available) {
        res.status(409).json({
          error: `${companion.name} is temporarily paused and not accepting new bookings.`,
        });
        return;
      }

      const weekday = new Date(`${input.date}T00:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      });
      if (companion.available_days.length > 0 && !companion.available_days.includes(weekday)) {
        res.status(409).json({
          error: `${companion.name} is unavailable on ${weekday}. Available days: ${companion.available_days.join(', ')}.`,
        });
        return;
      }

      const blocked = await store.isCompanionBlocked(req.auth!.user.id, companion.id);
      if (blocked) {
        res.status(403).json({
          error: 'You have blocked this companion. Unblock them in Security settings to book.',
        });
        return;
      }

      // Prevent duplicate or overlapping time slots for the same companion on the same date
      const existingOnDate = await store.listBookingsByCompanionAndDate(companion.id, input.date);
      const reqStart = toMinutes(input.startTime);
      const reqEnd = reqStart + input.hours * 60;
      const conflict = existingOnDate.find((b) => {
        const bStart = toMinutes(b.start_time);
        const bEnd = bStart + b.hours * 60;
        return reqStart < bEnd && bStart < reqEnd;
      });
      if (conflict) {
        res.status(409).json({
          error: `${companion.name} already has a booking on ${input.date} overlapping ${conflict.start_time} (${conflict.hours} hrs). Please choose another time or date.`,
        });
        return;
      }

      // Never pretend sandbox UPI/card payments are real payments in production
      if (config?.isProduction && input.paymentMethod !== 'pay_at_meetup') {
        res.status(503).json({
          error:
            'Online UPI/card payments are not enabled yet in production. Please select Pay at Meetup.',
        });
        return;
      }

      // Compute price server-side from companion's authoritative hourly rate
      const totalPrice = companion.hourly_rate * input.hours;
      const prefix =
        input.paymentMethod === 'upi'
          ? 'UPI'
          : input.paymentMethod === 'card'
            ? 'CARD'
            : 'MEET';
      const paymentReference = `DUOZA-${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      // Deterministic sandbox payment failure test support
      const isSandboxFailure =
        (input.paymentMethod === 'upi' && input.upiId?.toLowerCase().startsWith('fail@')) ||
        (input.paymentMethod === 'card' && input.cardLast4 === '0000');

      if (isSandboxFailure) {
        await store.createTransaction({
          bookingId: null,
          userId: req.auth!.user.id,
          companionId: companion.id,
          amount: totalPrice,
          method: input.paymentMethod,
          status: 'failed',
          reference: paymentReference,
          failureReason: 'Declined by sandbox payment gateway',
        });
        res.status(402).json({
          error:
            'Payment declined by sandbox gateway. Please try another UPI ID, card, or Pay at Meetup.',
        });
        return;
      }

      const paymentStatus = input.paymentMethod === 'pay_at_meetup' ? 'pending_meetup' : 'paid';

      const booking = await store.createBooking({
        companionId: companion.id,
        userId: req.auth!.user.id,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        date: input.date,
        startTime: input.startTime,
        hours: input.hours,
        activity: input.activity,
        note: input.note ?? null,
        totalPrice,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        paymentReference,
      });

      await store.createTransaction({
        bookingId: booking.id,
        userId: req.auth!.user.id,
        companionId: companion.id,
        amount: totalPrice,
        method: input.paymentMethod,
        status: paymentStatus,
        reference: paymentReference,
      });

      await store.createNotification({
        userId: req.auth!.user.id,
        type: 'booking_created',
        title: `Booking requested with ${companion.name}`,
        body: `${input.date} at ${input.startTime} (${input.hours} hrs) · Ref ${paymentReference}`,
        link: '/bookings',
      });

      const companionUser = await store.findUserByCompanionId(companion.id);
      if (companionUser) {
        await store.createNotification({
          userId: companionUser.id,
          type: 'booking_incoming',
          title: `New booking request from ${input.customerName}`,
          body: `${input.activity} on ${input.date} at ${input.startTime} (₹${totalPrice})`,
          link: '/companion-portal',
        });
      }

      res.status(201).json({ data: booking });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/cancel', async (req, res, next) => {
    try {
      const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(bookingId).success) {
        res.status(400).json({ error: 'Invalid booking ID.' });
        return;
      }
      const updated = await store.cancelBooking(bookingId, req.auth!.user.id);
      if (!updated) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      const companionUser = await store.findUserByCompanionId(updated.companion_id);
      if (companionUser) {
        await store.createNotification({
          userId: companionUser.id,
          type: 'booking_cancelled',
          title: 'Booking cancelled by customer',
          body: `${updated.customer_name} cancelled their ${updated.date} (${updated.start_time}) booking.`,
          link: '/companion-portal',
        });
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
