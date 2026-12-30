import { useState } from 'react';
import { Linking, Platform, Share, View } from 'react-native';
import { T, Card, Notice, Field, Button, Confirm, useTheme } from './ui';
import { checkPressure, summary } from './health';

const without = (list, i) => list.filter((_, n) => n !== i);
const flag = (r, limits) => ({ urgent: '▲ Very high', high: '▲ Above limit', low: '▼ Below limit' }[checkPressure(r.sys, r.dia, limits).level]);

export function Help({ data }) {
  const [note, setNote] = useState('');
  const open = (url, fail) => Linking.openURL(url).catch(() => setNote(fail));
  const text = (phone) => {
    const body = encodeURIComponent(`I need help. Please call me.\n\n${summary(data)}`);
    open(`sms:${phone}${Platform.OS === 'ios' ? '&' : '?'}body=${body}`, 'This device cannot send SMS.');
  };
  return (
    <View style={{ gap: 10 }}>
      <Confirm title="Call 112" icon="call" question="Call emergency services (112) now?" yes="Yes, call" onYes={() => open('tel:112', 'Dial 112 from a phone.')} />
      {data?.contacts.map((p, i) => (
        <Confirm key={i} title={`Text ${p.name} for help`} question={`Send a help text to ${p.name}?`} yes="Send text" onYes={() => text(p.phone)} />
      ))}
      {data && !data.contacts.length && <T>Add contacts under Circle to text them from here.</T>}
      {!!note && <T>{note}</T>}
    </View>
  );
}

function Reading({ r, limits, onRemove }) {
  const { s } = useTheme();
  return (
    <View style={s.item}>
      <View style={{ flex: 1 }}>
        <T style={{ fontSize: 20, fontWeight: '800' }}>{r.sys}/{r.dia} mmHg</T>
        <T style={s.muted}>{r.at}</T>
        {!!flag(r, limits) && <T style={s.warn}>{flag(r, limits)}</T>}
      </View>
      {onRemove && <Button quiet title="Remove" onPress={onRemove} />}
    </View>
  );
}

export function Home({ data, update, go }) {
  const [note, setNote] = useState('');
  const list = (a) => a.join(', ') || 'None recorded';
  return (
    <View>
      <T style={{ fontSize: 26, fontWeight: '800', marginBottom: 12 }}>Hello, {data.name.split(' ')[0]}</T>
      <Card title="Your latest reading">
        {data.readings[0] ? <Reading r={data.readings[0]} limits={data.limits} /> : <T>No readings yet.</T>}
        <Button quiet title="View readings" onPress={() => go('Readings')} />
      </Card>
      <Card title="Emergency card">
        <Field label="Your name" value={data.name} onChangeText={(name) => update({ name })} />
        {['conditions', 'allergies', 'medications'].map((k) => (
          <View key={k}><T style={{ fontWeight: '800' }}>{k[0].toUpperCase() + k.slice(1)}</T><T>{list(data[k])}</T></View>
        ))}
        <Button title="Share my summary" onPress={() => Share.share({ message: summary(data) }).catch(() => setNote('Sharing is not available here.'))} />
        {!!note && <T>{note}</T>}
      </Card>
    </View>
  );
}

function List({ title, items, onChange }) {
  const { s } = useTheme();
  const [value, setValue] = useState('');
  const add = () => {
    if (!value.trim()) return;
    onChange([...items, value.trim()]);
    setValue('');
  };
  return (
    <Card title={title}>
      {items.map((x, i) => (
        <View key={i} style={s.item}><T style={{ flex: 1 }}>{x}</T><Button quiet title="Remove" onPress={() => onChange(without(items, i))} /></View>
      ))}
      {!items.length && <T style={s.muted}>None recorded</T>}
      <View style={s.row}>
        <Field style={{ flex: 1 }} placeholder={`Add to ${title.toLowerCase()}`} value={value} onChangeText={setValue} onSubmitEditing={add} />
        <Button title="Add" onPress={add} />
      </View>
    </Card>
  );
}
export const Records = ({ data, update }) => (
  <View>
    {['conditions', 'allergies', 'medications'].map((k) => (
      <List key={k} title={k[0].toUpperCase() + k.slice(1)} items={data[k]} onChange={(v) => update({ [k]: v })} />
    ))}
  </View>
);

// Fits any screen width: the last 7 readings as dots, oldest on the left.
function Chart({ readings, limits }) {
  const { s, c } = useTheme();
  const points = readings.slice(0, 7).reverse();
  const all = [...points.flatMap((r) => [r.sys, r.dia]), ...Object.values(limits)];
  const min = Math.min(...all) - 10, max = Math.max(...all) + 15;
  const y = (v) => ((v - min) / (max - min)) * 180;
  return (
    <Card title="Trend">
      <View style={{ height: 180 }}>
        {Object.values(limits).map((v, i) => <View key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: y(v), borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.warn }} />)}
        <View style={{ flexDirection: 'row', height: 180 }}>
          {points.map((r, i) => (
            <View key={i} style={{ flex: 1 }}>
              {[r.sys, r.dia].map((v, n) => (
                <View key={n} style={{ position: 'absolute', alignSelf: 'center', bottom: y(v) - 5, alignItems: 'center' }}>
                  <T style={{ fontSize: 13 }}>{v}</T>
                  <View style={{ width: 10, height: 10, borderRadius: n ? 0 : 5, backgroundColor: c.strong }} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
      <T style={s.muted}>Oldest on the left. Round: top number. Square: bottom number. Dashed lines: your limits ({limits.highSys}/{limits.highDia} upper, {limits.lowSys}/{limits.lowDia} lower).</T>
    </Card>
  );
}

export function Readings({ data, update }) {
  const { s } = useTheme();
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [result, setResult] = useState(null);
  const add = () => {
    const a = Number(sys), b = Number(dia);
    if (!(a >= 50 && a <= 300 && b >= 30 && b <= 200 && a > b))
      return setResult({ level: 'error', text: 'Check the numbers. The top number is usually like 120, the bottom like 80.' });
    update({ readings: [{ sys: a, dia: b, at: new Date().toLocaleString() }, ...data.readings] });
    setResult(checkPressure(a, b, data.limits));
    setSys('');
    setDia('');
  };
  return (
    <View>
      <Notice closable>⚠ Change your blood pressure limits only with your doctor’s consent. Wrong limits can hide a dangerous reading or raise false warnings. MiDoc does not diagnose.</Notice>
      <Card title="Record blood pressure">
        <View style={s.row}>
          <Field style={{ flex: 1 }} label="Top" placeholder="120" keyboardType="numeric" value={sys} onChangeText={setSys} />
          <Field style={{ flex: 1 }} label="Bottom" placeholder="80" keyboardType="numeric" value={dia} onChangeText={setDia} />
        </View>
        <Button title="Save reading" onPress={add} />
        {result && <T style={result.level === 'ok' ? null : s.warn}>{result.text}</T>}
        {result && !['ok', 'error'].includes(result.level) && <T>If you need help now, tap SOS Help.</T>}
      </Card>
      {data.readings.length > 0 && <Chart readings={data.readings} limits={data.limits} />}
      <Card title="History">
        {!data.readings.length && <T>No readings yet. Save your first one above.</T>}
        {data.readings.map((r, i) => <Reading key={i} r={r} limits={data.limits} onRemove={() => update({ readings: without(data.readings, i) })} />)}
      </Card>
    </View>
  );
}

export function Contacts({ data, update }) {
  const { s } = useTheme();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const add = () => {
    if (!name.trim() || !phone.trim()) return;
    update({ contacts: [...data.contacts, { name: name.trim(), phone: phone.replace(/[^\d+]/g, '') }] });
    setName('');
    setPhone('');
  };
  return (
    <Card title="Emergency contacts">
      {data.contacts.map((p, i) => (
        <View key={i} style={s.item}><T style={{ flex: 1 }}>{p.name}, {p.phone}</T><Button quiet title="Remove" onPress={() => update({ contacts: without(data.contacts, i) })} /></View>
      ))}
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
      <Button title="Add contact" onPress={add} />
    </Card>
  );
}
