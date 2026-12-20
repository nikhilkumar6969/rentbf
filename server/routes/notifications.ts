import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../services/store';

const uuidSchema = z.string().uuid('Invalid notification ID.');

export function createNotificationsRouter(store: AppStore) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const items = await store.listNotificationsByUser(req.auth!.user.id);
      const unreadCount = items.filter((n) => !n.is_read).length;
      res.json({ data: items, unreadCount });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id/read', async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      if (!uuidSchema.safeParse(id).success) {
        res.status(400).json({ error: 'Invalid notification ID.' });
        return;
      }
      const updated = await store.markNotificationRead(id, req.auth!.user.id);
      if (!updated) {
        res.status(404).json({ error: 'Notification not found.' });
        return;
      }
      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  router.post('/read-all', async (req, res, next) => {
    try {
      await store.markAllNotificationsRead(req.auth!.user.id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
