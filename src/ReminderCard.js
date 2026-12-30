import { useEffect, useState } from 'react';
import { T, Card, Button } from './ui';
import { supported, isOn, setOn, test } from './reminders';

export default function Reminders() {
  const [on, set] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => { isOn().then(set).catch(() => {}); }, []);
  const run = async (task) => {
    setNote('');
    try { await task(); } catch (err) { setNote(err.message); }
  };
  return (
    <Card title="Reminders">
      {!supported && <T>Reminders work in the Android and iPhone app, not in the browser.</T>}
      {supported && <T>A morning message, and a check-in every other day.</T>}
      {supported && <Button quiet={!on} title={on ? '✓ Reminders on' : 'Turn on reminders'} onPress={() => run(async () => { await setOn(!on); set(!on); })} />}
      {supported && <Button quiet title="Test in 5 seconds" onPress={() => run(test)} />}
      {!!note && <T>{note}</T>}
    </Card>
  );
}
