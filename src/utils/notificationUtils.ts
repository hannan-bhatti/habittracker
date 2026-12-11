/**
 * Thin adapter: executes a reminder plan with Capacitor Local Notifications.
 * All decisions about what to schedule live in domain/reminders.ts.
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import { planSignature, type ReminderRequest } from '../domain/reminders';

export { calculateAdvanceTime } from '../domain/reminders';

const CHANNEL_ID = 'habits-daily-channel';
let lastSignature: string | null = null;

async function ensureChannel(): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Daily Habit Reminders',
      description: 'Advance reminders and timely alerts when scheduled habit times arrive',
      importance: 4,
      visibility: 1,
      vibration: true
    });
  } catch {
    // Unsupported on this platform
  }
}

/** Asks for permission. Call only from a user action (turning reminders on). */
export async function requestReminderPermission(): Promise<boolean> {
  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
    return perm.display === 'granted';
  } catch {
    return false;
  }
}

export type SyncResult = 'scheduled' | 'unchanged' | 'no-permission' | 'error';

/**
 * Replaces all pending notifications with the plan, unless the plan is identical to
 * the last one scheduled in this session. Never prompts for permission.
 */
export async function syncReminders(plan: readonly ReminderRequest[], force = false): Promise<SyncResult> {
  const signature = planSignature(plan);
  if (!force && signature === lastSignature) return 'unchanged';
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return 'no-permission';
    await ensureChannel();

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    }

    if (plan.length > 0) {
      await LocalNotifications.schedule({
        notifications: plan.map((r) => ({
          id: r.id,
          title: r.title,
          body: r.body,
          channelId: CHANNEL_ID,
          schedule: r.daily
            ? { on: { hour: r.daily.hour, minute: r.daily.minute }, repeats: true, allowWhileIdle: true }
            : { at: r.at, allowWhileIdle: true }
        }))
      });
    }
    lastSignature = signature;
    return 'scheduled';
  } catch (err) {
    console.warn('Failed to schedule local notifications:', err);
    return 'error';
  }
}
