import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const supported = true;
const KEY = 'midoc:reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

// No health details here: these can be read on a locked screen.
const mornings = [
  ['Good morning ☀️', 'Take a moment for yourself today. How are you feeling?'],
  ['Rise and shine', 'A new day. If you have medicine due, don’t forget it.'],
  ['Good morning from MiDoc', 'Time for a quick health check-in.'],
];
const others = [
  ['Check on your friend 💜', 'Did you check on your people today? A short message means a lot.'],
  ['Keep MiDoc up to date', 'Has anything changed? Update your health records.'],
  ['Blood pressure log', 'If you’re tracking it, save today’s reading.'],
  ['Emergency contacts', 'Are your contacts’ phone numbers still correct?'],
  ['Who can see your info?', 'Take a minute to review your family circle.'],
  ['A small pause', 'Stretch, drink some water and take a breath.'],
];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

async function add([title, body], date) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'reminders' },
  });
}

// Plans the next 14 days: 8am every day, plus a random afternoon message every other day.
async function plan() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (let day = 0; day < 14; day++) {
    const morning = new Date();
    morning.setDate(morning.getDate() + day);
    morning.setHours(8, 0, 0, 0);
    if (morning > new Date()) await add(pick(mornings), morning);
    if (day % 2 === 1) {
      const later = new Date(morning);
      later.setHours(12 + Math.floor(Math.random() * 7), Math.floor(Math.random() * 60));
      await add(pick(others), later);
    }
  }
}

async function allowed() {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
  const now = await Notifications.getPermissionsAsync();
  return now.granted || (await Notifications.requestPermissionsAsync()).granted;
}

export const isOn = async () => (await AsyncStorage.getItem(KEY)) === 'on';

export async function setOn(on) {
  if (on && !(await allowed())) throw new Error('Allow notifications for this app in your phone settings.');
  if (on) await plan();
  else await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.setItem(KEY, on ? 'on' : 'off');
}

export const refresh = async () => { if (await isOn()) await plan(); };

export async function test() {
  if (!(await allowed())) throw new Error('Notifications are not allowed.');
  await add(pick(others), new Date(Date.now() + 5000));
}
