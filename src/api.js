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

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export const groups = ['conditions', 'allergies', 'medications'];
export const getRecords = (token) => request('/records', { headers: bearer(token) });
export const putRecords = (token, group, items) =>
  request(`/records/${group}`, { method: 'PUT', headers: bearer(token), body: JSON.stringify({ items }) });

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
    await request('/me', { headers: bearer(session.token) });
  } catch (err) {
    if (err.status === 401 || err.status === 404) {
      await signOut();
      return null;
    }
  }
  return session;
}

export const putLimits = (token, limits) =>
  request('/records/limits', { method: 'PUT', headers: bearer(token), body: JSON.stringify(limits) });

export const circle = (token, path = '', method = 'GET', body) =>
  request(`/circle${path}`, { method, headers: bearer(token), body: body && JSON.stringify(body) });
