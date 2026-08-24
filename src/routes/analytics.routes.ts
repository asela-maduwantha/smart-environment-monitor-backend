import { Router } from 'express';
import { analytics, environmentChart } from '../controllers/analytics.controller';
export const analyticsRouter = Router()
  .get('/:deviceId/analytics', analytics)
  .get('/:deviceId/charts/environment', environmentChart);
