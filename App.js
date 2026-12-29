import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save } from './src/storage';
import { restoreSession, signOut, getRecords, putRecords, circle } from './src/api';
import Limits from './src/Limits';
import Family from './src/Family';
import AuthScreen from './src/AuthScreen';
import { T, Button, s } from './src/ui';
import { Home, Records, Readings, Circle } from './src/screens';

const tabs = { Home, Records, Readings, Circle };
const labels = ['conditions', 'allergies', 'medications'];
const groups = [...labels, 'contacts', 'readings'];

const key = (x) => JSON.stringify(typeof x === 'string' ? x : [x.name, x.phone, x.sys, x.dia, x.iso]);
const stamp = (readings) => readings.map((r) => (r.iso ? r : { ...r, iso: new Date().toISOString() }));
const shown = (readings) => readings.map((r) => ({ ...r, at: new Date(r.iso).toLocaleString() }));

// Loads the local copy, then brings it up to date with the account.
async function loadAll({ token, user }) {
  const local = await load(user.id);
  const data = { ...local, name: local.name || user.name };
  data.syncedGroups = local.syncedGroups || (local.synced ? labels : []);
  try {
    const remote = await getRecords(token);
    for (const g of groups) {
      if (data.syncedGroups.includes(g)) data[g] = remote[g];
      else {
        // First sync: keep what was already typed in this browser.
        const mine = g === 'readings' ? stamp(local[g]) : local[g];
        const known = new Set(remote[g].map(key));
        data[g] = [...remote[g], ...mine.filter((x) => !known.has(key(x)))];
        await putRecords(token, g, data[g]);
        data.syncedGroups = [...data.syncedGroups, g];
      }
    }
    data.limits = remote.limits || data.limits;
    data.readings = shown(data.readings);
    await save(user.id, data);
    return { data };
  } catch (err) {
    return { data, warning: `Showing the copy on this device. ${err.message}` };
  }
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Home');
  const [error, setError] = useState('');
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    restoreSession().then(setSession).catch(() => setSession(null));
  }, []);

  useEffect(() => {
    let active = true;
    setData(null);
    setError('');
    if (session)
      loadAll(session)
        .then(({ data, warning }) => {
          if (!active) return;
          setData(data);
          if (warning) setError(warning);
        })
        .catch(() => active && setError('Could not read your saved records. Close and reopen the app.'));
    return () => { active = false; };
  }, [session]);

  const update = (patch) => {
    const next = { ...data, ...patch };
    if (patch.readings) next.readings = stamp(patch.readings);
    setData(next);
    setError('');
    save(session.user.id, next).catch(() => setError('That change was not saved. Try again.'));
    for (const g of groups.filter((g) => g in patch)) {
      if (!next.syncedGroups.includes(g)) {
        setError('Saved on this device only. Refresh when the server is running.');
        continue;
      }
      // One request at a time, so an older list never overwrites a newer one.
      queue.current = queue.current
        .then(() => putRecords(session.token, g, next[g]))
        .then(async () => {
          if (g !== 'readings' || next[g].length <= data[g].length) return;
          const { sent, failed } = await circle(session.token, '/alert', 'POST');
          if (failed) setError('Some alert emails failed. Contact your family yourself.');
          else if (sent) setError(`Alert email sent to ${sent} ${sent === 1 ? 'person' : 'people'}.`);
        })
        .catch((err) => setError(`Could not finish saving or alerting: ${err.message}`));
    }
  };

  const logout = () => signOut().then(() => { setSession(null); setTab('Home'); });

  const Screen = tabs[tab];
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.app}>
        <StatusBar style="dark" />
        <View style={s.column}>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <T style={s.brand}>MiDoc</T>
            {session && <Button quiet title="Log out" onPress={logout} />}
          </View>
          {!!error && <T style={s.warn}>{error}</T>}
          {session === undefined && <T>Loading…</T>}
          {session === null && <AuthScreen onDone={setSession} />}
          {session && (
            <>
              <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
                {data ? <Screen data={data} update={update} /> : <T>Loading…</T>}
                {data && tab === 'Readings' && <Limits token={session.token} data={data} update={update} />}
                {data && tab === 'Circle' && <Family token={session.token} />}
              </ScrollView>
              <View style={s.row}>
                {Object.keys(tabs).map((name) => (
                  <Button key={name} title={name} quiet={tab !== name} onPress={() => setTab(name)} grow />
                ))}
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
