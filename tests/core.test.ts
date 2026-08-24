import { describe, expect, it } from 'vitest';
import { calculateMotionEvents } from '../src/utils/motion';
import { calculateHumidityStatus, calculateLightStatus, calculateTemperatureStatus } from '../src/utils/status';
import { settingsSchema } from '../src/validators/settings.validator';
import { telemetrySchema } from '../src/validators/telemetry.validator';

describe('threshold helpers', () => {
  it('treats exact thresholds as normal', () => {
    expect(calculateTemperatureStatus(30, 18, 30)).toBe('NORMAL');
    expect(calculateHumidityStatus(30, 30, 75)).toBe('NORMAL');
    expect(calculateLightStatus(500, 500, 3000)).toBe('NORMAL');
  });
  it('detects out-of-range values', () => {
    expect(calculateTemperatureStatus(31, 18, 30)).toBe('HIGH');
    expect(calculateHumidityStatus(20, 30, 75)).toBe('LOW');
    expect(calculateLightStatus(3500, 500, 3000)).toBe('BRIGHT');
  });
});

describe('motion analytics', () => {
  it('uses cumulative deltas and handles resets', () => {
    expect(calculateMotionEvents([11, 13, 2, 5], 10)).toBe(8);
    expect(calculateMotionEvents([5])).toBe(0);
  });
});

describe('validation', () => {
  it('rejects malformed telemetry', () => {
    expect(telemetrySchema.safeParse({ device_id: 'ESP32_01' }).success).toBe(false);
  });
  it('requires coherent settings', () => {
    const result = settingsSchema.safeParse({ highTemperature: 18, lowTemperature: 18, highHumidity: 75, lowHumidity: 30, lowLight: 500, highLight: 3000, samplingIntervalSeconds: 10, publishIntervalSeconds: 2 });
    expect(result.success).toBe(false);
  });
});
