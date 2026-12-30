import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { native, Confirm } from './ui';
import { Linking } from 'react-native';

const slides = [
  ['heart', 'Welcome to MiDoc', 'Your health information, and the people who care about you, in one place.'],
  ['document-text', 'Keep your records', 'Add conditions, allergies and medications under Records.'],
  ['pulse', 'Track blood pressure', 'Save readings and see warnings. Change limits only with your doctor’s consent.'],
  ['people', 'Build your circle', 'Share with a one-time code. You choose what each person sees and who gets email alerts.'],
  ['call', 'Get help fast', 'Tap SOS Help to call 112 or text your contacts. MiDoc asks you to confirm first.'],
];
const white = { color: '#FFFFFF', textAlign: 'center' };
const bubble = (size, pos) => ({ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(255,255,255,0.09)', ...pos });

export default function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const enter = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const [icon, title, text] = slides[step];
  const last = step === slides.length - 1;

  useEffect(() => {
    enter.setValue(0);
    Animated.spring(enter, { toValue: 1, friction: 7, useNativeDriver: native }).start();
  }, [step]);
  useEffect(() => {
    const go = (v) => Animated.timing(float, { toValue: v, duration: 1600, useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([go(-12), go(0)]));
    loop.start();
    return () => loop.stop();
  }, []);

  const pill = (label, onPress) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 54, borderRadius: 27, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <Text style={{ color: '#43279A', fontSize: 18, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#4B2FB8' }}>
      <StatusBar style="light" />
      <View style={bubble(260, { top: -90, right: -80 })} />
      <View style={bubble(200, { bottom: 60, left: -90 })} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center', padding: 24, gap: 18 }}>
        <Animated.View style={{ alignItems: 'center', gap: 18, opacity: enter, transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
          <Animated.View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ translateY: float }] }}>
            <Ionicons name={icon} size={68} color="#5B3FD1" />
          </Animated.View>
          <Text style={[white, { fontSize: 32, fontWeight: '900' }]}>{title}</Text>
          <Text style={[white, { fontSize: 18, lineHeight: 27, minHeight: 82 }]}>{text}</Text>
        </Animated.View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {slides.map((_, i) => <View key={i} style={{ width: i === step ? 28 : 10, height: 10, borderRadius: 5, backgroundColor: i === step ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }} />)}
        </View>
        {pill(step === 0 ? 'Let’s go' : last ? 'Get started' : 'Next', () => (last ? onDone() : setStep(step + 1)))}
        {!last && (
          <Pressable accessibilityRole="button" onPress={onDone} style={{ minHeight: 48, justifyContent: 'center' }}>
            <Text style={[white, { fontSize: 16, fontWeight: '700' }]}>Skip</Text>
          </Pressable>
        )}
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 8 }}>
          <Confirm title="Emergency: call 112" question="Call emergency services (112) now?" yes="Yes, call" onYes={() => Linking.openURL('tel:112').catch(() => {})} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
