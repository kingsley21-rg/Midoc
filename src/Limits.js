import { useState } from 'react';
import { T, Card, Notice, Field, Button } from './ui';
import { putLimits } from './api';

const fields = [['highSys', 'Upper limit: top number'], ['highDia', 'Upper limit: bottom number'], ['lowSys', 'Lower limit: top number'], ['lowDia', 'Lower limit: bottom number']];

export default function Limits({ token, data, update }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(([k]) => [k, String(data.limits[k])])));
  const [agreed, setAgreed] = useState(false);
  const [note, setNote] = useState('');
  const submit = async () => {
    const limits = Object.fromEntries(fields.map(([k]) => [k, Number(values[k])]));
    const { highSys, highDia, lowSys, lowDia } = limits;
    if (!agreed) return setNote('Confirm that your doctor agreed first.');
    if (!Object.values(limits).every(Number.isInteger) || lowSys < 50 || lowDia < 30 || highSys > 179 || highDia > 119 || lowSys >= highSys || lowDia >= highDia)
      return setNote('Lower limits must be below upper limits. Top numbers: 50 to 179. Bottom numbers: 30 to 119.');
    try {
      await putLimits(token, limits);
      update({ limits });
      setAgreed(false);
      setNote('Limits saved.');
    } catch (err) {
      setNote(`Not saved: ${err.message}`);
    }
  };
  return (
    <Card title="Your limits">
      <Notice>⚠ Change these limits only with your doctor’s consent. Wrong limits can hide a dangerous reading or raise false warnings.</Notice>
      {fields.map(([k, label]) => <Field key={k} label={label} keyboardType="numeric" value={values[k]} onChangeText={(v) => setValues({ ...values, [k]: v })} />)}
      <Button quiet icon={agreed ? 'checkbox' : 'square-outline'} title="My doctor agreed to these" onPress={() => setAgreed(!agreed)} />
      <Button title="Save limits" onPress={submit} />
      {!!note && <T>{note}</T>}
    </Card>
  );
}
