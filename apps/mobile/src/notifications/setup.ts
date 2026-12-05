// apps/mobile/src/notifications/setup.ts
//
// Startup registration: notification categories (action buttons), Android
// channels, and the foreground display handler. Safe to call before
// permission is granted — registering channels/categories doesn't require it.
// Called from useNotificationReconciliation (see Task 12), awaited before
// that hook's first reconciliation pass. All calls here are idempotent, since
// the hook's effect re-runs whenever `session` changes (including token
// refreshes for an already-logged-in user), not strictly once per app life.
//
// Each registration is isolated: expo-notifications rejects some calls (e.g.
// a category with no actions), and an unguarded throw used to skip every call
// after it, including the Android channels. A failure here now only loses
// that one registration.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

async function safely(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    console.error(`[notifications setup] failed to register ${label}`, err);
  }
}

// The daily nudge plays through its own channel at alarm volume. Android locks
// a channel's sound and audio usage at creation, so it needs a new id rather
// than changing 'triage' on existing installs.
export const NUDGE_CHANNEL_ID = 'nudge_alarm';

export async function registerNotificationInfrastructure(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Sound is intentionally left at the Android default (on) for both channels
  // — shouldPlaySound: false above only silences the in-app foreground banner;
  // a due-time reminder firing while the app is backgrounded/killed should
  // still audibly alert, which is the point of HIGH importance here.
  //
  // Note: Android locks a channel's importance/sound once created — changing
  // these values here later won't affect existing installs' channels. A
  // future change would need a new channel id (e.g. 'reminders_v2').
  if (Platform.OS === 'android') {
    await safely('reminders channel', () => Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
    }));
    await safely('nudge alarm channel', () => Notifications.setNotificationChannelAsync(NUDGE_CHANNEL_ID, {
      name: 'Daily inbox nudge',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      audioAttributes: { usage: Notifications.AndroidAudioUsage.ALARM },
    }));
    await safely('triage channel', () => Notifications.setNotificationChannelAsync('triage', {
      name: 'Triage',
      importance: Notifications.AndroidImportance.DEFAULT,
    }));
    // Separate channel because Android locks a channel's sound at creation —
    // the custom chime can't be added to 'triage' for existing installs. The
    // sound name is the base filename registered via the expo-notifications
    // plugin's `sounds` array in app.json.
    await safely('checkin channel', () => Notifications.setNotificationChannelAsync('checkin', {
      name: 'Daily check-in',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'checkin.wav',
    }));
  }

  await safely('reminder category', () => Notifications.setNotificationCategoryAsync('reminder', [
    { identifier: 'complete', buttonTitle: 'Complete', options: { opensAppToForeground: false } },
    { identifier: 'snooze_1h', buttonTitle: 'Snooze 1h', options: { opensAppToForeground: false } },
  ]));
  // P1 cards reuse the 'complete' action identifier, which deepLinkHandler
  // already routes via data.taskId. 'reschedule_tomorrow' is card-specific:
  // reminders snooze the notification, cards move the task's due date.
  await safely('p1_card category', () => Notifications.setNotificationCategoryAsync('p1_card', [
    { identifier: 'complete', buttonTitle: 'Complete', options: { opensAppToForeground: false } },
    { identifier: 'reschedule_tomorrow', buttonTitle: 'Reschedule', options: { opensAppToForeground: false } },
  ]));
  // 'nudge' and 'checkin' have no action buttons, so they are not registered:
  // expo-notifications rejects a category with an empty action list. The
  // notifications still reference those category ids, which is harmless.
}
