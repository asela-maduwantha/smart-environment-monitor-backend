import type { Request, Response } from 'express';
import { getAnalytics, getEnvironmentChart } from '../services/analytics.service';
import { sendSuccess } from '../utils/apiResponse';
import { analyticsQuerySchema, chartQuerySchema, deviceIdParamSchema } from '../validators/reading.validator';

export async function analytics(request: Request, response: Response): Promise<void> {
  const { deviceId } = deviceIdParamSchema.parse(request.params);
  const { range } = analyticsQuerySchema.parse(request.query);
  sendSuccess(response, await getAnalytics(deviceId, range));
}

export async function environmentChart(request: Request, response: Response): Promise<void> {
  const { deviceId } = deviceIdParamSchema.parse(request.params);
  const { range } = chartQuerySchema.parse(request.query);
  sendSuccess(response, await getEnvironmentChart(deviceId, range));
}
