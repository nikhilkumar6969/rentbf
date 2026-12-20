import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import type { AppStore } from '../services/store';

const uuidSchema = z.string().uuid('Invalid companion ID.');

const reportSchema = z.object({
  companionId: z.string().uuid('Invalid companion ID.'),
  reason: z.enum([
    'Non-platonic or sexual solicitation',
    'Illegal activity or safety threat',
    'Harassment or disrespectful conduct',
    'Fake profile or misrepresentation',
    'Other safety concern',
  ]),
  details: z.string().trim().min(10, 'Please describe the issue (min 10 characters).').max(1500),
});

const blockSchema = z.object({
  companionId: z.string().uuid('Invalid companion ID.'),
});

export function createSafetyRouter(store: AppStore, bookingLimiter: RequestHandler) {
  const router = Router();

  router.post('/reports', bookingLimiter, async (req, res, next) => {
    try {
      const parsed = reportSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid report.' });
        return;
      }

      const companion = await store.findCompanionById(parsed.data.companionId);
      if (!companion) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }

      const report = await store.createSafetyReport({
        reporterId: req.auth?.user.id ?? null,
        companionId: parsed.data.companionId,
        reason: parsed.data.reason,
        details: parsed.data.details,
      });

      res.status(201).json({
        data: report,
        message: 'Report submitted to our Trust & Safety team for immediate review.',
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/blocks', requireAuth, async (req, res, next) => {
    try {
      const blocks = await store.listBlockedCompanions(req.auth!.user.id);
      res.json({ data: blocks });
    } catch (err) {
      next(err);
    }
  });

  router.post('/blocks', requireAuth, async (req, res, next) => {
    try {
      const parsed = blockSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }
      const companion = await store.findCompanionById(parsed.data.companionId);
      if (!companion) {
        res.status(404).json({ error: 'Companion not found.' });
        return;
      }
      const block = await store.blockCompanion(req.auth!.user.id, parsed.data.companionId);
      res.status(201).json({ data: block });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/blocks/:companionId', requireAuth, async (req, res, next) => {
    try {
      const companionId = Array.isArray(req.params.companionId)
        ? req.params.companionId[0]
        : req.params.companionId;
      if (!uuidSchema.safeParse(companionId).success) {
        res.status(400).json({ error: 'Invalid companion ID.' });
        return;
      }
      await store.unblockCompanion(req.auth!.user.id, companionId);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
