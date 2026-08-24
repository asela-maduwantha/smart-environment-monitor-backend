import { z } from 'zod';

export const deviceStatusSchema = z.object({
  device_id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,100}$/),
  status: z.enum(['ONLINE', 'OFFLINE']),
  timestamp: z.string().datetime({ offset: true }),
}).strict();

export const configAckSchema = z.object({
  device_id: z.string().trim().regex(/^[A-Za-z0-9_-]{1,100}$/),
  success: z.boolean(),
  timestamp: z.string().datetime({ offset: true }),
  message: z.string().max(500).optional(),
}).strict();
