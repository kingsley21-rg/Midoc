import { useEffect, useRef, useState } from 'react';
import { Animated, Appearance, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save } from './src/storage';
import { restoreSession, signOut, getRecords, putRecords, circle } from './src/api';
import Limits from './src/Limits';
import Family from './src/Family';
import Onboarding from './src/Onboarding';
import WelcomeBack from './src/WelcomeBack';
import Reminders from './src/ReminderCard';
import { refresh as refreshReminders } from './src/reminders';
import AuthScreen from './src/AuthScreen';
import { T, Button, Card, Enter, ThemeContext, useTheme, native } from './src/ui';
import { Home, Records, Readings, Contacts, Help } from './src/screens';

const tabs = { Home: 'home-outline', Records: 'document-text-outline', Readings: 'pulse-outline', Circle: 'people-outline' };
const screens = { Home, Records, Readings };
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

function Main({ mode, toggle }) {
  const { c, s } = useTheme();
  const [help, setHelp] = useState(false);
  const [greet, setGreet] = useState(true);
  const [placed, setPlaced] = useState(false);
  useEffect(() => { refreshReminders().catch(() => {}); }, []);
  const [welcomed, setWelcomed] = useState(undefined);
  useEffect(() => {
    AsyncStorage.getItem('midoc:welcomed').then((v) => setWelcomed(v === 'yes')).catch(() => setWelcomed(true));
  }, []);
  const finishTutorial = () => {
    setWelcomed(true);
    setTab('Home');
    AsyncStorage.setItem('midoc:welcomed', 'yes').catch(() => {});
  };
  const [part, setPart] = useState('Sharing');
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const step = (v) => Animated.timing(pulse, { toValue: v, duration: 900, useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(1.07), step(1)]));
    loop.start();
    return () => loop.stop();
  }, []);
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

  const Screen = screens[tab];
  const icon = (name, label, onPress) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={24} color={c.ink} />
    </Pressable>
  );
  const navButton = (name) => (
    <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected: tab === name }} onPress={() => setTab(name)}
      style={{ flex: 1, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === name ? '#FFFFFF' : 'transparent' }}>
      <Ionicons name={tabs[name]} size={22} color={tab === name ? '#3A2391' : '#E9E4FF'} />
      <Text style={{ fontSize: 14, fontWeight: '700', color: tab === name ? '#3A2391' : '#E9E4FF' }}>{name}</Text>
    </Pressable>
  );
  // Remember the last screen, so a returning user carries on from there.
  useEffect(() => {
    AsyncStorage.getItem('midoc:place')
      .then((v) => {
        const [savedTab, savedPart] = (v || '').split('|');
        if (savedTab) setTab(savedTab);
        if (savedPart) setPart(savedPart);
      })
      .catch(() => {})
      .finally(() => setPlaced(true));
  }, []);
  useEffect(() => {
    if (placed && session) AsyncStorage.setItem('midoc:place', `${tab}|${part}`).catch(() => {});
  }, [placed, session, tab, part]);

  if (welcomed === undefined) return null;
  if (!welcomed) return <Onboarding onDone={() => { setGreet(false); finishTutorial(); }} />;
  if (greet && session) return <WelcomeBack name={session.user.name.split(' ')[0]} onContinue={() => setGreet(false)} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
        <View style={[s.row, { padding: 12 }]}>
          <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#5B3FD1', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="heart" size={20} color="#FFFFFF" /></View>
          <T style={{ flex: 1, fontSize: 24, fontWeight: '800', color: c.strong }}>MiDoc</T>
          {icon(mode === 'dark' ? 'sunny-outline' : 'moon-outline', 'Change light or dark mode', toggle)}
          {session && icon('settings-outline', 'Settings', () => setTab('Settings'))}
        </View>
        {!!error && <T style={[s.warn, { paddingHorizontal: 12 }]}>{error}</T>}
        {session === undefined && <T>Loading…</T>}
        {session === null && <View style={{ flex: 1, padding: 12 }}><AuthScreen onDone={(next) => { setGreet(false); setTab('Home'); setSession(next); }} /></View>}
        {session && (
          <>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
              {!data ? <T>Loading…</T> : (
                <Enter key={tab}>
                  {Screen && <Screen data={data} update={update} go={setTab} />}
                  {tab === 'Circle' && (
                    <View>
                      <View style={[s.row, { marginBottom: 14 }]}>
                        {['Sharing', 'Following', 'Contacts'].map((p) => <Button key={p} grow quiet={part !== p} title={p} onPress={() => setPart(p)} />)}
                      </View>
                      {part === 'Contacts' ? <Contacts data={data} update={update} /> : <Family key={part} mode={part} token={session.token} />}
                    </View>
                  )}
                  {tab === 'Settings' && (
                    <View>
                      <Limits token={session.token} data={data} update={update} />
                      <Reminders />
                      <Card title="Account">
                        <T>Signed in as {session.user.email}</T>
                        <Button quiet title="Show the tutorial again" onPress={() => setWelcomed(false)} />
                        <Button quiet title="Log out" onPress={logout} />
                      </Card>
                      <T>MiDoc records and notifies. It does not diagnose or give new medical advice.</T>
                    </View>
                  )}
                </Enter>
              )}
            </ScrollView>
            <View style={[s.row, { backgroundColor: '#3A2391', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 8, gap: 4 }]}>
              {['Home', 'Records'].map(navButton)}
              <Animated.View style={{ marginTop: -34, transform: [{ scale: pulse }] }}>
                <Pressable accessibilityRole="button" accessibilityLabel="SOS emergency help" onPress={() => setHelp(true)}
                  style={{ width: 82, height: 82, borderRadius: 41, borderWidth: 5, borderColor: '#FFFFFF', backgroundColor: '#B3261E', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900' }}>SOS</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>Help</Text>
                </Pressable>
              </Animated.View>
              {['Readings', 'Circle'].map(navButton)}
            </View>
          </>
        )}
      </View>
      <Modal visible={help} transparent animationType="slide" onRequestClose={() => setHelp(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <ScrollView style={{ flexGrow: 0, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: c.card, borderTopLeftRadius: 22, borderTopRightRadius: 22 }} contentContainerStyle={{ padding: 16, gap: 10 }}>
            <T style={s.h}>Emergency help</T>
            <Help data={data} />
            <Button quiet title="Close" onPress={() => setHelp(false)} />
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function App() {
  const [mode, setMode] = useState(Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');
  useEffect(() => {
    AsyncStorage.getItem('midoc:theme').then((v) => (v === 'dark' || v === 'light') && setMode(v)).catch(() => {});
  }, []);
  const toggle = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    AsyncStorage.setItem('midoc:theme', next).catch(() => {});
  };
  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={mode}><Main mode={mode} toggle={toggle} /></ThemeContext.Provider>
    </SafeAreaProvider>
  );
}
