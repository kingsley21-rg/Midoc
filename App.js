import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save } from './src/storage';
import { restoreSession, signOut } from './src/api';
import AuthScreen from './src/AuthScreen';
import { T, Button, s } from './src/ui';
import { Home, Records, Readings, Circle } from './src/screens';

const tabs = { Home, Records, Readings, Circle };

export default function App() {
  const [session, setSession] = useState(undefined);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Home');
  const [error, setError] = useState('');

  useEffect(() => {
    restoreSession().then(setSession).catch(() => setSession(null));
  }, []);

  useEffect(() => {
    setData(null);
    setError('');
    if (!session) return;
    load(session.user.id)
      .then((d) => setData({ ...d, name: d.name || session.user.name }))
      .catch(() => setError('Could not read your saved records. Close and reopen the app.'));
  }, [session]);

  const update = (patch) => {
    const next = { ...data, ...patch };
    setData(next);
    save(session.user.id, next).catch(() => setError('That change was not saved. Try again.'));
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
