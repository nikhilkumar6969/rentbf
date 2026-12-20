import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import type { AppStore } from '../services/store';
import { bookingStatusSchema, companionPatchSchema, verificationSubmitSchema } from './schemas';

const uuidSchema = z.string().uuid('Invalid booking ID.');

export function createCompanionPortalRouter(store: AppStore) {
  const router = Router();

  router.use(requireAuth, requireRole('companion'));

  router.get('/profile', async (req, res, next) => {
    try {
      const companionId = req.auth!.user.companionId;
      if (!companionId) {
        res.status(404).json({ error: 'No companion profile is linked to this account.' });
        return;
      }

      const profile = await store.findCompanionById(companionId);
      if (!profile) {
        res.status(404).json({ error: 'Companion profile not found.' });
        return;
      }

      res.json({ data: profile });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/profile', async (req, res, next) => {
    try {
      const companionId = req.auth!.user.companionId;
      if (!companionId) {
        res.status(404).json({ error: 'No companion profile is linked to this account.' });
        return;
      }

      const parsed = companionPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile data.' });
        return;
      }

      const updated = await store.updateCompanion(companionId, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Companion profile not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.post('/verification', async (req, res, next) => {
    try {
      const companionId = req.auth!.user.companionId;
      if (!companionId) {
        res.status(404).json({ error: 'No companion profile is linked to this account.' });
        return;
      }

      const parsed = verificationSubmitSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message ?? 'Invalid verification details.',
        });
        return;
      }

      const updated = await store.updateCompanion(companionId, {
        id_doc_type: parsed.data.idDocType,
        id_doc_last4: parsed.data.idDocLast4,
        verification_status: 'pending',
      });

      if (!updated) {
        res.status(404).json({ error: 'Companion profile not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/bookings', async (req, res, next) => {
    try {
      const companionId = req.auth!.user.companionId;
      if (!companionId) {
        res.json({ data: [] });
        return;
      }

      const bookings = await store.listBookingsByCompanion(companionId);
      res.json({ data: bookings });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/bookings/:id/status', async (req, res, next) => {
    try {
      const companionId = req.auth!.user.companionId;
      if (!companionId) {
        res.status(404).json({ error: 'No companion profile is linked to this account.' });
        return;
      }

      const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(bookingId).success) {
        res.status(400).json({ error: 'Invalid booking ID.' });
        return;
      }

      const parsed = bookingStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid booking status.' });
        return;
      }

      const updated = await store.updateBookingStatus(bookingId, parsed.data.status, companionId);
      if (!updated) {
        res.status(404).json({ error: 'Booking not found for this companion.' });
        return;
      }

      if (updated.user_id) {
        const companion = await store.findCompanionById(companionId);
        await store.createNotification({
          userId: updated.user_id,
          type: 'booking_status',
          title: `Booking ${parsed.data.status}`,
          body: `${companion?.name ?? 'Your companion'} marked your ${updated.date} (${updated.start_time}) booking as ${parsed.data.status}.`,
          link: '/bookings',
        });
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
