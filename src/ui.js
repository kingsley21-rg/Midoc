import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export const c = { ink: '#14302E', paper: '#F3F8F7', teal: '#0B6E69', line: '#C5DAD7', red: '#B3261E', white: '#FFFFFF' };

export const s = StyleSheet.create({
  app: { flex: 1, backgroundColor: c.paper },
  column: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 16, gap: 12 },
  brand: { fontSize: 28, fontWeight: '800', color: c.teal },
  h: { fontSize: 20, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  text: { fontSize: 16, color: c.ink, lineHeight: 23 },
  warn: { color: c.red, fontWeight: '600', marginVertical: 8 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 10 },
  input: { borderWidth: 1, borderColor: c.line, backgroundColor: c.white, borderRadius: 8, padding: 12, fontSize: 16, color: c.ink, marginBottom: 8 },
  button: { backgroundColor: c.teal, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center' },
});

export const T = ({ style, ...p }) => <Text style={[s.text, style]} {...p} />;

export const Field = ({ label, ...p }) => (
  <View>
    <T>{label}</T>
    <TextInput style={s.input} accessibilityLabel={label} {...p} />
  </View>
);

export const Button = ({ title, onPress, quiet, danger, grow }) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    style={[s.button, grow && { flex: 1 }, quiet && { backgroundColor: c.line }, danger && { backgroundColor: c.red }]}
  >
    <T style={{ color: quiet ? c.ink : c.white, fontWeight: '700' }}>{title}</T>
  </Pressable>
);
