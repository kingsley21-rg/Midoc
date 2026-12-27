import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save, emptyData } from './src/storage';
import { T, Button, s } from './src/ui';
import { Home, Records, Readings, Circle } from './src/screens';

const tabs = { Home, Records, Readings, Circle };

export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Home');
  const [error, setError] = useState('');

  useEffect(() => {
    load().then(setData).catch(() => setError('Could not read your saved records. Close and reopen the app.'));
  }, []);

  const update = (patch) => {
    const next = { ...data, ...patch };
    setData(next);
    save(next).catch(() => setError('That change was not saved. Try again.'));
  };

  const Screen = tabs[tab];
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.app}>
        <StatusBar style="dark" />
        <View style={s.column}>
          <T style={s.brand}>MiDoc</T>
          {!!error && <T style={s.warn}>{error}</T>}
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
            {data ? <Screen data={data || emptyData} update={update} /> : <T>Loading…</T>}
          </ScrollView>
          <View style={s.row}>
            {Object.keys(tabs).map((name) => (
              <Button key={name} title={name} quiet={tab !== name} onPress={() => setTab(name)} grow />
            ))}
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
