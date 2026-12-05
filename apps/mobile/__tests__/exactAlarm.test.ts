import { describe, it, expect, vi, beforeEach } from 'vitest';

const platform = { OS: 'android' as 'android' | 'ios' };
const sendIntent = vi.fn(async () => {});
const alert = vi.fn();

vi.mock('react-native', () => ({
  get Platform() { return platform; },
  Alert: { alert: (...args: unknown[]) => alert(...args) },
  Linking: { sendIntent: (...args: unknown[]) => sendIntent(...(args as [])) },
}));

vi.mock('expo-constants', () => ({
  default: { expoConfig: { android: { package: 'com.example.app' } } },
}));

import { promptExactAlarmSettings } from '../src/notifications/exactAlarm';

describe('promptExactAlarmSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    platform.OS = 'android';
  });

  it('shows a prompt with a cancel option and an open-settings option', () => {
    promptExactAlarmSettings();
    expect(alert).toHaveBeenCalledTimes(1);
    const buttons = alert.mock.calls[0][2] as { text: string }[];
    expect(buttons.map((b) => b.text)).toEqual(['Not now', 'Open settings']);
  });

  it('opens the exact alarm page for this app when the user agrees', () => {
    promptExactAlarmSettings();
    const buttons = alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons[1].onPress?.();
    expect(sendIntent).toHaveBeenCalledWith('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', [
      { key: 'android.provider.extra.APP_PACKAGE', value: 'com.example.app' },
    ]);
  });

  it('does nothing on iOS', () => {
    platform.OS = 'ios';
    promptExactAlarmSettings();
    expect(alert).not.toHaveBeenCalled();
  });
});
