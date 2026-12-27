import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (userId) => `midoc:v1:${userId}`;

export const emptyData = {
  name: '',
  conditions: [],
  allergies: [],
  medications: [],
  contacts: [],
  readings: [],
  limits: { highSys: 140, highDia: 90, lowSys: 90, lowDia: 60 },
};

export async function load(userId) {
  const raw = await AsyncStorage.getItem(key(userId));
  return raw ? { ...emptyData, ...JSON.parse(raw) } : emptyData;
}

export const save = (userId, data) => AsyncStorage.setItem(key(userId), JSON.stringify(data));
