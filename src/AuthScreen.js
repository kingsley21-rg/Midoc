import { useState } from 'react';
import { Linking, ScrollView } from 'react-native';
import { T, Field, Button, s } from './ui';
import { signIn } from './api';

export default function AuthScreen({ onDone }) {
  const [mode, setMode] = useState('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'register';

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      onDone(await signIn(mode, { name, email, password }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
      <T style={s.h}>{isNew ? 'Create your account' : 'Log in'}</T>
      {isNew && <Field label="Name" value={name} onChangeText={setName} />}
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Password (at least 8 characters)" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
      {!!error && <T style={s.warn}>{error}</T>}
      <Button title={busy ? 'Please wait…' : isNew ? 'Sign up' : 'Log in'} onPress={submit} />
      <Button quiet title={isNew ? 'I already have an account' : 'Create a new account'} onPress={() => { setMode(isNew ? 'login' : 'register'); setError(''); }} />
      <Button danger title="Emergency: call 112" onPress={() => Linking.openURL('tel:112').catch(() => setError('Dial 112 from a phone.'))} />
    </ScrollView>
  );
}
