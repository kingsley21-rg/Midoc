import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

export const native = Platform.OS !== 'web';
const palettes = {
  light: { bg: '#F7F5FF', card: '#FFFFFF', ink: '#1F1647', muted: '#554C7D', line: '#DAD4F2', soft: '#EEEAFD', strong: '#43279A', danger: '#A61C1C', dangerSoft: '#FDECEC', warn: '#8A4B00', warnSoft: '#FFF4E5' },
  dark: { bg: '#120E22', card: '#1D1736', ink: '#F1EEFF', muted: '#BCB3E0', line: '#3B3266', soft: '#2C2352', strong: '#C4B5FF', danger: '#FF9D94', dangerSoft: '#3A1C1C', warn: '#FFC56E', warnSoft: '#392A12' },
};

const make = (c) => ({
  c,
  s: StyleSheet.create({
    text: { fontSize: 16, lineHeight: 23, color: c.ink },
    muted: { color: c.muted },
    h: { fontSize: 20, fontWeight: '800', color: c.ink },
    card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 14, gap: 10, marginBottom: 14 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    item: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 },
    input: { minHeight: 48, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, color: c.ink, borderRadius: 12, padding: 12, fontSize: 16 },
    notice: { backgroundColor: c.warnSoft, borderWidth: 2, borderColor: c.warn, borderRadius: 12, padding: 12, marginBottom: 14 },
    warn: { color: c.warn, fontWeight: '700' },
  }),
});
const themes = { light: make(palettes.light), dark: make(palettes.dark) };
export const ThemeContext = createContext('light');
export const useTheme = () => themes[useContext(ThemeContext)];

export function T({ style, ...p }) {
  const { s } = useTheme();
  return <Text style={[s.text, style]} {...p} />;
}
export function Card({ title, children, style }) {
  const { s } = useTheme();
  return <View style={[s.card, style]}>{!!title && <T style={s.h}>{title}</T>}{children}</View>;
}
export function Notice({ children, closable }) {
  const { s, c } = useTheme();
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <View style={[s.notice, { flexDirection: 'row', alignItems: 'flex-start', gap: 4 }]}>
      <T style={[s.warn, { flex: 1 }]}>{children}</T>
      {closable && (
        <Pressable accessibilityRole="button" accessibilityLabel="Close warning" onPress={() => setClosed(true)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={24} color={c.warn} />
        </Pressable>
      )}
    </View>
  );
}
export function Field({ label, style, ...p }) {
  const { s, c } = useTheme();
  return (
    <View style={style}>
      {!!label && <T style={{ fontWeight: '700' }}>{label}</T>}
      <TextInput style={s.input} placeholderTextColor={c.muted} accessibilityLabel={label || p.placeholder} {...p} />
    </View>
  );
}
export function Button({ title, onPress, quiet, danger, grow, icon }) {
  const { c } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: native }).start();
  const color = quiet ? c.strong : '#FFFFFF';
  return (
    <Animated.View style={[{ transform: [{ scale }] }, grow && { flex: 1 }]}>
      <Pressable accessibilityRole="button" onPress={onPress} onPressIn={() => to(0.96)} onPressOut={() => to(1)}
        style={{ minHeight: 48, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? '#A61C1C' : quiet ? c.soft : '#5B3FD1' }}>
        {!!icon && <Ionicons name={icon} size={20} color={color} />}
        <Text style={{ color, fontSize: 16, fontWeight: '800' }}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}
// A button that asks once before doing something urgent.
export function Confirm({ title, question, yes, onYes, icon }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button danger title={title} icon={icon} onPress={() => setAsking(true)} />;
  return (
    <View style={{ gap: 8 }}>
      <T style={{ fontWeight: '800' }}>{question}</T>
      <Button danger title={yes} onPress={() => { setAsking(false); onYes(); }} />
      <Button quiet title="Cancel" onPress={() => setAsking(false)} />
    </View>
  );
}
export function Enter({ children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: native }).start(); }, []);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}
