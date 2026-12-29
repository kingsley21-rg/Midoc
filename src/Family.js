import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { T, Field, Button, s } from './ui';
import { circle } from './api';

export default function Family({ token }) {
  const [list, setList] = useState({ sharing: [], watching: [] });
  const [share, setShare] = useState({ records: false, readings: false });
  const [code, setCode] = useState('');
  const [entered, setEntered] = useState('');
  const [viewed, setViewed] = useState(null);
  const [note, setNote] = useState('');

  const run = async (task) => {
    setNote('');
    try {
      await task();
    } catch (err) {
      setNote(err.message);
    }
  };
  const refresh = async () => setList(await circle(token));
  useEffect(() => { run(refresh); }, []);

  const remove = (id) => run(async () => {
    await circle(token, `/${id}`, 'DELETE');
    setViewed(null);
    await refresh();
  });
  const view = (p) => run(async () => {
    setViewed(null);
    try {
      setViewed({ name: p.name, ...(await circle(token, `/${p.id}`)) });
    } finally {
      await refresh();
    }
  });
  const favourite = (p) => run(async () => {
    await circle(token, `/${p.id}/favourite`, 'PUT', { favourite: !p.favourite });
    await refresh();
  });
  const person = (p) => (
    <View key={p.id} style={[s.item, { flexWrap: 'wrap' }]}>
      <T style={{ flex: 1 }}>{p.name}</T>
      {p.removed ? <T style={s.warn}>Access removed by host</T> : <Button title="View" onPress={() => view(p)} />}
      <Button quiet title={p.favourite ? '★ Unfavourite' : '☆ Favourite'} onPress={() => favourite(p)} />
      {!p.removed && <Button quiet title="Leave" onPress={() => remove(p.id)} />}
    </View>
  );
  const favourites = list.watching.filter((p) => p.favourite);
  const others = list.watching.filter((p) => !p.favourite);
  const toggle = (k, label) => (
    <Button quiet={!share[k]} title={`${share[k] ? '✓ ' : ''}${label}`} onPress={() => { setShare({ ...share, [k]: !share[k] }); setCode(''); }} />
  );

  return (
    <View style={{ gap: 8 }}>
      <T style={s.h}>Share my health information</T>
      <T>Choose what to share, then send the code only to someone you trust.</T>
      {toggle('records', 'Conditions, allergies, medications')}
      {toggle('readings', 'Blood pressure readings')}
      <Button title="Create invite code" onPress={() => run(async () => setCode((await circle(token, '/invites', 'POST', share)).code))} />
      {!!code && <T selectable style={s.h}>{code}</T>}
      {!!code && <T>Works once, for 48 hours.</T>}
      {list.sharing.map((p) => (
        <View key={p.id} style={s.item}>
          <T style={{ flex: 1 }}>{p.name} ({p.email}) sees {[p.see_records && 'records', p.see_readings && 'readings'].filter(Boolean).join(' and ')}</T>
          {p.see_readings && (
            <Button quiet={!p.alerts} title={p.alerts ? '✓ Alerts on' : 'Alerts off'} onPress={() => run(async () => {
              await circle(token, `/${p.id}/alerts`, 'PUT', { alerts: !p.alerts });
              await refresh();
            })} />
          )}
          <Button quiet title="Remove access" onPress={() => remove(p.id)} />
        </View>
      ))}

      <T style={s.h}>Favourites</T>
      {favourites.map(person)}
      {!favourites.length && <T>Tap ☆ Favourite on someone to keep them here.</T>}

      <T style={s.h}>People I look out for</T>
      <Field label="Invite code you received" value={entered} onChangeText={setEntered} autoCapitalize="none" />
      <Button title="Join" onPress={() => run(async () => { await circle(token, '/join', 'POST', { code: entered }); setEntered(''); await refresh(); })} />
      {others.map(person)}
      {!!note && <T style={s.warn}>{note}</T>}
      {viewed && (
        <View>
          <T style={s.h}>{viewed.name}</T>
          {viewed.records && [['condition', 'Conditions'], ['allergy', 'Allergies'], ['medication', 'Medications']].map(([kind, title]) => (
            <View key={kind}>
              <T style={s.h}>{title}</T>
              <T>{viewed.records.filter((r) => r.kind === kind).map((r) => r.label).join(', ') || 'None recorded'}</T>
            </View>
          ))}
          {viewed.readings && <T style={s.h}>Blood pressure readings</T>}
          {viewed.readings?.map((r, i) => (
            <View key={i} style={s.item}>
              <T style={{ fontWeight: '700' }}>{r.sys}/{r.dia} mmHg</T>
              <T>{new Date(r.taken_at).toLocaleString()}</T>
            </View>
          ))}
          {viewed.readings?.length === 0 && <T>None recorded</T>}
        </View>
      )}
    </View>
  );
}
