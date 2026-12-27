import AsyncStorage from '@react-native-async-storage/async-storage';

const URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
const KEY = 'midoc:session';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(URL + path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  } catch {
    throw new Error('Cannot reach the server. Is it running?');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || 'Request failed.'), { status: res.status });
  return body;
}

export async function signIn(mode, details) {
  const session = await request(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(details) });
  await AsyncStorage.setItem(KEY, JSON.stringify(session));
  return session;
}

export const signOut = () => AsyncStorage.removeItem(KEY);

// Keeps you signed in when offline, so emergency details stay available.
export async function restoreSession() {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  const session = JSON.parse(raw);
  try {
    await request('/me', { headers: { Authorization: `Bearer ${session.token}` } });
  } catch (err) {
    if (err.status === 401 || err.status === 404) {
      await signOut();
      return null;
    }
  }
  return session;
}
