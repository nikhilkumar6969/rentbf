import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { AppConfig } from '../config';
import { requireAuth } from '../middleware/auth';

const uploadSchema = z.object({
  dataUrl: z
    .string()
    .min(30, 'Image data is required.')
    .max(2_200_000, 'Image exceeds 1.5 MB limit.'),
});

function detectImageType(buf: Buffer): { ext: 'png' | 'jpg' | 'webp'; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export function createUploadsRouter(config: AppConfig, bookingLimiter: RequestHandler) {
  const router = Router();

  router.post(
    '/image',
    requireAuth,
    bookingLimiter,
    express.json({ limit: '2.5mb' }),
    async (req, res, next) => {
      try {
        const parsed = uploadSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid image upload.' });
          return;
        }

        const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
          parsed.data.dataUrl.trim()
        );
        if (!match) {
          res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
          return;
        }

        const buffer = Buffer.from(match[2], 'base64');
        if (buffer.length === 0 || buffer.length > 1_500_000) {
          res.status(400).json({ error: 'Image must be between 1 byte and 1.5 MB.' });
          return;
        }

        const detected = detectImageType(buffer);
        if (!detected) {
          res.status(400).json({ error: 'File contents do not match a valid PNG, JPEG, or WebP image.' });
          return;
        }

        await fs.mkdir(config.uploadDir, { recursive: true });
        const filename = `${crypto.randomUUID()}.${detected.ext}`;
        const dest = path.join(config.uploadDir, filename);
        await fs.writeFile(dest, buffer);

        res.status(201).json({
          url: `/uploads/${filename}`,
          mime: detected.mime,
          size: buffer.length,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

export function createUploadsServeRouter(config: AppConfig) {
  const router = Router();
  const safeNameRegex = /^[a-f0-9-]{36}\.(png|jpg|webp)$/i;

  router.get('/:filename', async (req, res) => {
    const filename = Array.isArray(req.params.filename)
      ? req.params.filename[0]
      : req.params.filename;
    if (!safeNameRegex.test(filename)) {
      res.status(404).end();
      return;
    }
    const filePath = path.join(config.uploadDir, filename);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath, (err) => {
      if (err && !res.headersSent) {
        res.status(404).end();
      }
    });
  });

  return router;
}
