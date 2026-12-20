import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../services/store';

const uuidSchema = z.string().uuid('Invalid companion ID.');

const reviewInputSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Review comment must be at least 5 characters.').max(600),
});

export function createCompanionsRouter(store: AppStore, bookingLimiter?: RequestHandler) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const companions = await store.listCompanions();
      const visible = companions.filter(
        (c) => !c.is_suspended && c.verification_status !== 'rejected'
      );
      res.json({ data: visible });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/availability', async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(id).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }
      const companion = await store.findCompanionById(id);
      if (!companion || companion.is_suspended) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }
      const date =
        typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
          ? req.query.date
          : new Date().toISOString().slice(0, 10);

      const bookings = await store.listBookingsByCompanionAndDate(id, date);
      res.json({
        data: {
          is_available: companion.is_available,
          available_days: companion.available_days,
          available_hours: companion.available_hours,
          bookedSlots: bookings.map((b) => ({
            start_time: b.start_time,
            hours: b.hours,
            status: b.status,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/reviews', async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(id).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }
      const reviews = await store.listReviewsByCompanionId(id);
      res.json({ data: reviews });
    } catch (err) {
      next(err);
    }
  });

  const postHandlers: RequestHandler[] = [requireAuth];
  if (bookingLimiter) postHandlers.push(bookingLimiter);

  router.post('/:id/reviews', ...postHandlers, async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(id).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const parsed = reviewInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid review.' });
        return;
      }

      const companion = await store.findCompanionById(id);
      if (!companion) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      const user = req.auth!.user;
      const userBookings = await store.listBookingsByUser(user.id, user.email);
      const hasEligibleBooking = userBookings.some(
        (b) =>
          b.companion_id === id &&
          (b.status === 'confirmed' || b.status === 'completed')
      );
      if (!hasEligibleBooking) {
        res.status(403).json({
          error: 'Only customers with a confirmed or completed booking can leave a verified review.',
        });
        return;
      }

      const review = await store.createReview({
        companionId: id,
        userId: user.id,
        authorName: user.name,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      });

      res.status(201).json({ data: review });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
