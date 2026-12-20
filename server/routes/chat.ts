import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../services/store';

const uuidSchema = z.string().uuid('Invalid identifier.');

const sendMessageSchema = z.object({
  companionId: z.string().uuid('Invalid companion ID.'),
  customerUserId: z.string().uuid('Invalid user ID.').optional(),
  body: z.string().trim().min(1, 'Message cannot be empty.').max(1000, 'Message is too long.'),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(100),
  email: z.string().trim().email('Valid email is required.').max(200),
  city: z.string().trim().max(80).optional(),
  subject: z.string().trim().min(3, 'Subject is required.').max(150),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(2000),
});

export function createChatRouter(store: AppStore, bookingLimiter: RequestHandler) {
  const router = Router();

  router.post('/contact', bookingLimiter, async (req, res, next) => {
    try {
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid contact request.' });
        return;
      }

      const saved = await store.createContactMessage({
        name: parsed.data.name,
        email: parsed.data.email,
        city: parsed.data.city ?? null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      });

      res.status(201).json({
        ok: true,
        data: saved,
        message:
          'Support message received. Our Chhattisgarh safety & support team will reply within 24 hours.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/threads', requireAuth, async (req, res, next) => {
    try {
      const user = req.auth!.user;
      if (user.role === 'companion' && user.companionId) {
        const threads = await store.listChatThreadsForCompanion(user.companionId);
        res.json({ data: threads });
        return;
      }
      const threads = await store.listChatThreadsForUser(user.id);
      res.json({ data: threads });
    } catch (err) {
      next(err);
    }
  });

  router.get('/messages/:companionId', requireAuth, async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.companionId)
        ? req.params.companionId[0]
        : req.params.companionId;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }

      const user = req.auth!.user;
      const targetUserId =
        user.role === 'companion' &&
        user.companionId === companionId &&
        typeof req.query.userId === 'string' &&
        uuidSchema.safeParse(req.query.userId).success
          ? req.query.userId
          : user.id;

      const messages = await store.listChatMessages(companionId, targetUserId);
      res.json({ data: messages });
    } catch (err) {
      next(err);
    }
  });

  router.post('/messages', requireAuth, bookingLimiter, async (req, res, next) => {
    try {
      const parsed = sendMessageSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid message.' });
        return;
      }

      const user = req.auth!.user;
      const { companionId, customerUserId, body } = parsed.data;

      const companion = await store.findCompanionById(companionId);
      if (!companion) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      const targetUserId =
        user.role === 'companion' && user.companionId === companionId && customerUserId
          ? customerUserId
          : user.id;

      const blocked = await store.isCompanionBlocked(targetUserId, companionId);
      if (blocked) {
        res.status(403).json({
          error: 'Messaging is disabled because this companion is blocked.',
        });
        return;
      }

      const msg = await store.createChatMessage({
        companionId,
        userId: targetUserId,
        senderRole: user.role,
        senderName: user.name,
        body,
      });

      if (user.role === 'companion') {
        await store.createNotification({
          userId: targetUserId,
          type: 'chat_message',
          title: `New message from ${companion.name}`,
          body: body.slice(0, 120),
          link: `/companion/${companion.id}`,
        });
      } else {
        const companionUser = await store.findUserByCompanionId(companionId);
        if (companionUser) {
          await store.createNotification({
            userId: companionUser.id,
            type: 'chat_message',
            title: `New message from ${user.name}`,
            body: body.slice(0, 120),
            link: '/companion-portal',
          });
        }
      }

      res.status(201).json({ data: msg });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
