import { SAVE_KEY } from './data.js';

export function createDefaultSave() {
  return {
    collection: {},
    best: 0,
    dailyDay: 0,
    lastClaim: '',
    claimedDays: [],
    pendingBonus: 0,
    rainbowGary: false,
    totalPlaySeconds: 0,
    claimedPlaytime: [],
    rainbowKevin: false,
    kingPigeon: false,
    stage2Beaten: false,
    stage2Champion: false,
  };
}

export function loadSave(storage = globalThis.localStorage) {
  try {
    const data = JSON.parse(storage.getItem(SAVE_KEY) || '{}') || {};
    const collection = data.collection || {};
    return {
      collection,
      best: data.best || 0,
      dailyDay: data.dailyDay || 0,
      lastClaim: data.lastClaim || '',
      claimedDays: data.claimedDays || [],
      pendingBonus: data.pendingBonus || 0,
      rainbowGary: !!data.rainbowGary || !!collection.rainbowGary,
      totalPlaySeconds: data.totalPlaySeconds || 0,
      claimedPlaytime: data.claimedPlaytime || [],
      rainbowKevin: !!data.rainbowKevin || !!collection.rainbowKevin,
      kingPigeon: !!data.kingPigeon || !!collection.kingPigeon,
      stage2Beaten: !!data.stage2Beaten,
      stage2Champion: !!data.stage2Champion,
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveGameData(save, storage = globalThis.localStorage) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function formatPlaytime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return h + 'h ' + rm + 'm';
  }
  return m + 'm ' + s + 's';
}

export function formatPlaytimeShort(sec) {
  const m = Math.floor(sec / 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return h + 'h ' + rm + 'm';
  }
  return m + 'm';
}
