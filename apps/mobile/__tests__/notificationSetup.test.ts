import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls: string[] = [];

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));

vi.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, DEFAULT: 3 },
  AndroidAudioUsage: { ALARM: 4 },
  setNotificationHandler: vi.fn(),
  setNotificationChannelAsync: vi.fn(async (id: string) => {
    calls.push(`channel:${id}`);
  }),
  setNotificationCategoryAsync: vi.fn(async (id: string, actions: unknown[]) => {
    calls.push(`category:${id}`);
    if (id === 'reminder') {
      // Simulates a rejected registration; setup must keep going past it.
      throw new Error('Invalid arguments provided for notification category.');
    }
    expect(actions.length).toBeGreaterThan(0);
  }),
}));

import * as Notifications from 'expo-notifications';
import { registerNotificationInfrastructure } from '../src/notifications/setup';

describe('registerNotificationInfrastructure', () => {
  beforeEach(() => {
    calls.length = 0;
    vi.clearAllMocks();
  });

  it('creates all Android channels even when a category call rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await registerNotificationInfrastructure();

    expect(calls).toEqual(expect.arrayContaining([
      'channel:reminders',
      'channel:triage',
      'channel:nudge_alarm',
      'channel:checkin',
      'category:reminder',
      'category:p1_card',
    ]));
  });

  it('never registers a category with an empty action list', async () => {
    await registerNotificationInfrastructure();

    const categoryCalls = vi.mocked(Notifications.setNotificationCategoryAsync).mock.calls;
    for (const [, actions] of categoryCalls) {
      expect(actions.length).toBeGreaterThan(0);
    }
  });

  it('creates channels before categories', async () => {
    await registerNotificationInfrastructure();

    const firstCategory = calls.findIndex((c) => c.startsWith('category:'));
    const lastChannel = calls.map((c, i) => (c.startsWith('channel:') ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
    expect(lastChannel).toBeLessThan(firstCategory);
  });
});
