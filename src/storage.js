import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'midoc:v1';

export const emptyData = {
  name: '',
  conditions: [],
  allergies: [],
  medications: [],
  contacts: [],
  readings: [],
  limits: { highSys: 140, highDia: 90, lowSys: 90, lowDia: 60 },
};

export async function load() {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...emptyData, ...JSON.parse(raw) } : emptyData;
}

export const save = (data) => AsyncStorage.setItem(KEY, JSON.stringify(data));
