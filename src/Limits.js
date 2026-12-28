import { useState } from 'react';
import { View } from 'react-native';
import { T, Field, Button, s } from './ui';
import { putLimits } from './api';

const fields = [
  ['highSys', 'Upper limit blood pressure: top number'],
  ['highDia', 'Upper limit blood pressure: bottom number'],
  ['lowSys', 'Lower limit blood pressure: top number'],
  ['lowDia', 'Lower limit blood pressure: bottom number'],
];
export default function Limits({ token, data, update }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(([k]) => [k, String(data.limits[k])])));
  const [note, setNote] = useState('');

  const submit = async () => {
    const limits = Object.fromEntries(fields.map(([k]) => [k, Number(values[k])]));
    const { highSys, highDia, lowSys, lowDia } = limits;
    if (!Object.values(limits).every(Number.isInteger) || lowSys < 50 || lowDia < 30 || highSys > 179 || highDia > 119 || lowSys >= highSys || lowDia >= highDia)
      return setNote('Lower limits must be below upper limits. Top numbers: 50 to 179. Bottom numbers: 30 to 119.');
    try {
      await putLimits(token, limits);
      update({ limits });
      setNote('Limits saved.');
    } catch (err) {
      setNote(`Not saved: ${err.message}`);
    }
  };

  return (
    <View>
      <T style={s.h}>Your limits</T>
      <T>Change these only on your doctor’s advice.</T>
      {fields.map(([k, label]) => (
        <Field key={k} label={label} value={values[k]} keyboardType="numeric" onChangeText={(v) => setValues({ ...values, [k]: v })} />
      ))}
      <Button title="Save limits" onPress={submit} />
      {!!note && <T style={s.warn}>{note}</T>}
    </View>
  );
}
