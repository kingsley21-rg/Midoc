import { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { native, Confirm } from './ui';

const white = { color: '#FFFFFF', textAlign: 'center' };

export default function WelcomeBack({ name, onContinue }) {
  const beat = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: native }).start();
    const to = (v, ms) => Animated.timing(beat, { toValue: v, duration: ms, useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([to(1.22, 180), to(1, 180), to(1.14, 160), to(1, 160), Animated.delay(600)]));
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#4B2FB8' }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <Animated.View style={{ width: '100%', maxWidth: 420, alignItems: 'center', gap: 28, opacity: fade }}>
          <Text style={[white, { fontSize: 34, fontWeight: '900' }]}>Welcome back{name ? `, ${name}` : ''}</Text>
          <Animated.View style={{ transform: [{ scale: beat }] }}>
            <Ionicons name="heart" size={140} color="#FFFFFF" />
          </Animated.View>
          <Text style={[white, { fontSize: 18 }]}>Continue where you stopped.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Continue" onPress={onContinue}
            style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.92 : 1 }] })}>
            <Ionicons name="arrow-forward" size={34} color="#43279A" />
          </Pressable>
          <View style={{ alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 8 }}>
            <Confirm title="Emergency: call 112" question="Call emergency services (112) now?" yes="Yes, call" onYes={() => Linking.openURL('tel:112').catch(() => {})} />
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
