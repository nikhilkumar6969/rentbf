import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import type { AppStore } from '../services/store';
import { toPublicUser } from '../types';
import {
  adminModerationSchema,
  adminVerificationSchema,
  bookingStatusSchema,
  companionInputSchema,
  companionPatchSchema,
} from './schemas';

const uuidSchema = z.string().uuid('Invalid resource ID.');

const userRoleUpdateSchema = z.object({
  role: z.enum(['user', 'companion', 'admin']),
  companionId: z.string().uuid().nullable().optional(),
});

const reportStatusSchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']),
});

const contactStatusSchema = z.object({
  status: z.enum(['open', 'resolved']),
});

export function createAdminRouter(store: AppStore) {
  const router = Router();

  router.use(requireAuth, requireRole('admin'));

  router.get('/overview', async (_req, res, next) => {
    try {
      const [users, companions, bookings, reports, transactions, contacts] = await Promise.all([
        store.listUsers(),
        store.listCompanions(),
        store.listAllBookings(),
        store.listSafetyReports(),
        store.listAllTransactions(),
        store.listContactMessages(),
      ]);

      const pendingBookings = bookings.filter((b) => b.status === 'pending').length;
      const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length;
      const openReports = reports.filter((r) => r.status === 'open' || r.status === 'reviewing').length;
      const openContacts = contacts.filter((c) => c.status === 'open').length;
      const revenue = bookings
        .filter((b) => b.status === 'confirmed' || b.status === 'completed')
        .reduce((sum, b) => sum + b.total_price, 0);
      const totalCollected = transactions
        .filter((t) => t.status === 'paid')
        .reduce((sum, t) => sum + t.amount, 0);

      res.json({
        data: {
          totalUsers: users.length,
          totalCompanions: companions.length,
          totalBookings: bookings.length,
          pendingBookings,
          confirmedBookings,
          openReports,
          openContacts,
          totalCollected,
          revenue,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/bookings', async (_req, res, next) => {
    try {
      const bookings = await store.listAllBookings();
      res.json({ data: bookings });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/bookings/:id/status', async (req, res, next) => {
    try {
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

      const updated = await store.updateBookingStatus(bookingId, parsed.data.status);
      if (!updated) {
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }

      if (updated.user_id) {
        await store.createNotification({
          userId: updated.user_id,
          type: 'booking_status',
          title: `Booking ${parsed.data.status}`,
          body: `Admin updated your ${updated.date} (${updated.start_time}) booking to ${parsed.data.status}.`,
          link: '/bookings',
        });
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/transactions', async (_req, res, next) => {
    try {
      const transactions = await store.listAllTransactions();
      res.json({ data: transactions });
    } catch (err) {
      next(err);
    }
  });

  router.get('/companions', async (_req, res, next) => {
    try {
      const companions = await store.listCompanions();
      res.json({ data: companions });
    } catch (err) {
      next(err);
    }
  });

  router.post('/companions', async (req, res, next) => {
    try {
      const parsed = companionInputSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid companion data.' });
        return;
      }

      const created = await store.createCompanion({
        ...parsed.data,
        verification_status: 'verified',
      });
      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/companions/:id', async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const parsed = companionPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid companion data.' });
        return;
      }

      const updated = await store.updateCompanion(companionId, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/companions/:id/verification', async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const parsed = adminVerificationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }

      const updated = await store.updateCompanion(companionId, {
        verification_status: parsed.data.verificationStatus,
      });
      if (!updated) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      const companionUser = await store.findUserByCompanionId(companionId);
      if (companionUser) {
        await store.createNotification({
          userId: companionUser.id,
          type: 'verification_updated',
          title: `ID Verification: ${parsed.data.verificationStatus}`,
          body: `Your companion verification status was updated to ${parsed.data.verificationStatus}.`,
          link: '/companion-portal',
        });
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/companions/:id/moderation', async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const parsed = adminModerationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid moderation payload.' });
        return;
      }

      const updated = await store.updateCompanion(companionId, {
        is_suspended: parsed.data.isSuspended,
      });
      if (!updated) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/companions/:id', async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const deleted = await store.deleteCompanion(companionId);
      if (!deleted) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/users', async (_req, res, next) => {
    try {
      const users = await store.listUsers();
      res.json({ data: users.map(toPublicUser) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/users/:id/role', async (req, res, next) => {
    try {
      const targetId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(targetId).success) {
        res.status(400).json({ error: 'Invalid user ID.' });
        return;
      }

      const parsed = userRoleUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid role update.' });
        return;
      }

      if (targetId === req.auth!.user.id && parsed.data.role !== 'admin') {
        res.status(400).json({ error: 'You cannot remove Admin access from your own active account.' });
        return;
      }

      const existing = await store.findUserById(targetId);
      if (!existing) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const nextCompanionId =
        parsed.data.role === 'companion'
          ? parsed.data.companionId !== undefined
            ? parsed.data.companionId
            : existing.companionId
          : null;

      if (nextCompanionId) {
        const comp = await store.findCompanionById(nextCompanionId);
        if (!comp) {
          res.status(404).json({ error: 'Linked companion profile not found.' });
          return;
        }
      }

      const updated = await store.updateUser(targetId, {
        role: parsed.data.role,
        companionId: nextCompanionId,
      });

      res.json({ data: toPublicUser(updated) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/reports', async (_req, res, next) => {
    try {
      const reports = await store.listSafetyReports();
      res.json({ data: reports });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/reports/:id', async (req, res, next) => {
    try {
      const reportId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(reportId).success) {
        res.status(400).json({ error: 'Invalid report ID.' });
        return;
      }

      const parsed = reportStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid report status.' });
        return;
      }

      const updated = await store.updateSafetyReportStatus(reportId, parsed.data.status);
      if (!updated) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/contacts', async (_req, res, next) => {
    try {
      const items = await store.listContactMessages();
      res.json({ data: items });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/contacts/:id', async (req, res, next) => {
    try {
      const contactId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(contactId).success) {
        res.status(400).json({ error: 'Invalid contact message ID.' });
        return;
      }

      const parsed = contactStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid contact status.' });
        return;
      }

      const updated = await store.updateContactMessageStatus(contactId, parsed.data.status);
      if (!updated) {
        res.status(404).json({ error: 'Contact message not found.' });
        return;
      }

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
