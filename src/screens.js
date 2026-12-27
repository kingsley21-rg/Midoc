import { useState } from 'react';
import { Linking, Platform, Share, View } from 'react-native';
import { T, Field, Button, s } from './ui';
import { checkPressure, summary } from './health';

const open = (url, fail) => Linking.openURL(url).catch(fail);
const without = (list, i) => list.filter((_, n) => n !== i);

export function Home({ data, update }) {
  const [note, setNote] = useState('');
  const sms = (phone) => {
    const body = encodeURIComponent(`I need help. Please call me.\n\n${summary(data)}`);
    const sep = Platform.OS === 'ios' ? '&' : '?';
    open(`sms:${phone}${sep}body=${body}`, () => setNote('This device cannot send SMS.'));
  };
  return (
    <View style={{ gap: 8 }}>
      <Field label="Your name" value={data.name} onChangeText={(name) => update({ name })} />
      <T style={s.h}>Emergency</T>
      <Button danger title="Call 112" onPress={() => open('tel:112', () => setNote('Dial 112 from a phone.'))} />
      {data.contacts.map((p, i) => (
        <Button key={i} danger title={`Text ${p.name} for help`} onPress={() => sms(p.phone)} />
      ))}
      {!data.contacts.length && <T>Add family or friends in Circle to text them from here.</T>}
      <T style={s.h}>Emergency card</T>
      <T selectable>{summary(data)}</T>
      <Button title="Share my summary" onPress={() => Share.share({ message: summary(data) }).catch(() => setNote('Sharing is not available here. Select and copy the card.'))} />
      {!!note && <T style={s.warn}>{note}</T>}
    </View>
  );
}

function List({ title, items, onChange }) {
  const [value, setValue] = useState('');
  const add = () => {
    if (!value.trim()) return;
    onChange([...items, value.trim()]);
    setValue('');
  };
  return (
    <View>
      <T style={s.h}>{title}</T>
      {items.map((x, i) => (
        <View key={i} style={s.item}>
          <T style={{ flex: 1 }}>{x}</T>
          <Button quiet title="Remove" onPress={() => onChange(without(items, i))} />
        </View>
      ))}
      <Field label={`Add to ${title.toLowerCase()}`} value={value} onChangeText={setValue} onSubmitEditing={add} />
      <Button title="Add" onPress={add} />
    </View>
  );
}

export const Records = ({ data, update }) => (
  <View>
    {['conditions', 'allergies', 'medications'].map((k) => (
      <List key={k} title={k[0].toUpperCase() + k.slice(1)} items={data[k]} onChange={(v) => update({ [k]: v })} />
    ))}
  </View>
);

export function Readings({ data, update }) {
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
      <T style={s.h}>Blood pressure</T>
      <Field label="Top number (systolic)" value={sys} onChangeText={setSys} keyboardType="numeric" />
      <Field label="Bottom number (diastolic)" value={dia} onChangeText={setDia} keyboardType="numeric" />
      <Button title="Save reading" onPress={add} />
      {result && <T style={result.level === 'ok' ? s.text : s.warn}>{result.text}</T>}
      {result && !['ok', 'error'].includes(result.level) && <T>Your circle is not alerted automatically. Use the buttons on Home to reach them.</T>}
      <T style={s.h}>History</T>
      {!data.readings.length && <T>No readings yet. Save your first one above.</T>}
      {data.readings.map((r, i) => (
        <View key={i} style={s.item}>
          <T style={{ flex: 1 }}>{r.sys}/{r.dia}, {r.at}</T>
          <Button quiet title="Remove" onPress={() => update({ readings: without(data.readings, i) })} />
        </View>
      ))}
    </View>
  );
}

export function Circle({ data, update }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const add = () => {
    if (!name.trim() || !phone.trim()) return;
    update({ contacts: [...data.contacts, { name: name.trim(), phone: phone.replace(/[^\d+]/g, '') }] });
    setName('');
    setPhone('');
  };
  return (
    <View>
      <T style={s.h}>Family and friends</T>
      {data.contacts.map((p, i) => (
        <View key={i} style={s.item}>
          <T style={{ flex: 1 }}>{p.name}, {p.phone}</T>
          <Button quiet title="Remove" onPress={() => update({ contacts: without(data.contacts, i) })} />
        </View>
      ))}
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Button title="Add contact" onPress={add} />
    </View>
  );
}
