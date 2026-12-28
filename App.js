import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save } from './src/storage';
import { restoreSession, signOut, getRecords, putRecords, groups } from './src/api';
import AuthScreen from './src/AuthScreen';
import { T, Button, s } from './src/ui';
import { Home, Records, Readings, Circle } from './src/screens';

const tabs = { Home, Records, Readings, Circle };

// Loads the local copy, then brings records up to date with the account.
async function loadAll({ token, user }) {
  const local = await load(user.id);
  const data = { ...local, name: local.name || user.name };
  try {
    const remote = await getRecords(token);
    for (const g of groups) {
      if (local.synced) data[g] = remote[g];
      else {
        // First sync: keep what was already typed in this browser.
        data[g] = [...new Set([...remote[g], ...local[g]])];
        await putRecords(token, g, data[g]);
      }
    }
    data.synced = true;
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
    setData(next);
    setError('');
    save(session.user.id, next).catch(() => setError('That change was not saved. Try again.'));
    for (const g of groups.filter((g) => g in patch)) {
      // One request at a time, so an older list never overwrites a newer one.
      queue.current = queue.current
        .then(() => putRecords(session.token, g, patch[g]))
        .catch((err) => setError(`Not saved to your account: ${err.message}`));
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
