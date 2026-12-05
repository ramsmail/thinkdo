// apps/mobile/src/notifications/exactAlarm.ts
//
// Android 14+ denies exact alarms by default for newly installed apps, so a
// reminder scheduled for an exact time (the daily check-in, nudge, and P1
// cards) can be delivered late or not at all. Reinstalling resets the grant.
//
// expo-notifications 56 has no API to read or request this permission (it
// arrived in SDK 58), so this opens the system page for the app directly.
// It never blocks the toggle: if the user declines, the notification is still
// scheduled and arrives at an approximate time.
import { Alert, Linking, Platform } from 'react-native';
import Constants from 'expo-constants';

const EXACT_ALARM_ACTION = 'android.settings.REQUEST_SCHEDULE_EXACT_ALARM';
const APP_PACKAGE_EXTRA = 'android.provider.extra.APP_PACKAGE';

export function promptExactAlarmSettings(): void {
  if (Platform.OS !== 'android') return;
  const packageName = Constants.expoConfig?.android?.package;
  if (!packageName) return;

  Alert.alert(
    'Allow exact alarms',
    'Android can delay daily reminders unless ThinkDo may schedule exact alarms. On the next screen, turn on "Alarms and reminders".',
    [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Open settings',
        onPress: () => {
          Linking.sendIntent(EXACT_ALARM_ACTION, [
            { key: APP_PACKAGE_EXTRA, value: packageName },
          ]).catch((err) => console.error('[exactAlarm] failed to open exact alarm settings', err));
        },
      },
    ]
  );
}
