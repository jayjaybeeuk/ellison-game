import { TD_PATH, DEFAULT_RIVALS } from './data.js';

export function defaultState() {
  return {
    coins: 100,
    subs: 0,
    views: 0,
    prestige: 0,
    prestigeItems: {},
    pet: null,
    petLevel: 1,
    city: 'London',
    channel: 'Pigeon Star',
    videos: [],
    songs: [],
    mail: 0,
    questDay: '',
    quests: {},
    questsClaimed: {},
    recorded: false,
    shop: { mic: 0, camera: 0 },
    league: 'Bronze',
    totalVideos: 0,
    totalSongs: 0,
    totalBattles: 0,
    totalWins: 0,
    minigameScore: 0,
    visitedCities: ['London'],
    bonusesClaimed: {},
    completionClaimed: false,
  };
}

export function normalizeState(raw = {}) {
  const S = Object.assign(defaultState(), raw);
  if (!S.pet || !S.pet.name) S.pet = { name: 'Bubbles', level: 1, xp: 0, hunger: 100, happiness: 100 };
  if (!S.shop) S.shop = { mic: 0, camera: 0 };
  if (!S.prestigeItems) S.prestigeItems = {};
  if (!Array.isArray(S.videos)) S.videos = [];
  if (!Array.isArray(S.songs)) S.songs = [];
  if (!Array.isArray(S.visitedCities)) S.visitedCities = ['London'];
  if (!S.bonusesClaimed) S.bonusesClaimed = {};
  if (S.city && !S.visitedCities.includes(S.city)) S.visitedCities.push(S.city);
  clampSave(S);
  return S;
}

export function clampSave(S) {
  S.coins = Math.max(0, Math.floor(S.coins || 0));
  S.subs = Math.max(0, Math.floor(S.subs || 0));
  S.views = Math.max(0, Math.floor(S.views || 0));
  S.mail = Math.max(0, Math.floor(S.mail || 0));
  S.prestige = Math.max(0, Math.floor(S.prestige || 0));
  if (S.pet) {
    S.pet.level = Math.max(1, Math.min(999, Math.floor(S.pet.level || 1)));
    S.pet.xp = Math.max(0, Math.floor(S.pet.xp || 0));
    S.pet.hunger = Math.max(0, Math.min(100, S.pet.hunger ?? 100));
    S.pet.happiness = Math.max(0, Math.min(100, S.pet.happiness ?? 100));
    if (!S.pet.name || !String(S.pet.name).trim()) S.pet.name = 'Bubbles';
  }
  if (!S.channel || !String(S.channel).trim()) S.channel = 'Pigeon Star';
  S.videos = (S.videos || []).slice(0, 10).map((v) => ({ ...v, title: String(v.title || 'Video').slice(0, 30) }));
  S.songs = (S.songs || []).slice(0, 10).map((s) => ({ ...s, title: String(s.title || 'Song').slice(0, 30) }));
  return S;
}

export function defaultTD() {
  return {
    lives: 10,
    wave: 1,
    kills: 0,
    gems: 0,
    towers: {},
    enemies: [],
    playing: false,
    interval: null,
    selected: null,
    raining: false,
    path: TD_PATH.slice(),
  };
}

export function defaultBread() {
  return {
    bread: 0,
    oven: 1,
    workers: 0,
    customers: 0,
    totalBaked: 0,
    totalSold: 0,
    totalEarned: 0,
    tips: 0,
    rush: false,
    rushUntil: 0,
    bakeProgress: 0,
    rating: 1.0,
    day: 1,
    goal: 10,
    soldToday: 0,
    decor: 0,
    sign: 0,
    recipes: ['white'],
  };
}

export function cloneDefaultRivals() {
  return DEFAULT_RIVALS.map((r) => ({ ...r }));
}

export function loadAllState(storage = globalThis.localStorage) {
  let rawS = {};
  try {
    rawS = JSON.parse(storage.getItem('pigeontube_mega') || '{}') || {};
  } catch {
    rawS = {};
  }
  const S = normalizeState(rawS);

  let TD = defaultTD();
  try {
    const t = JSON.parse(storage.getItem('pigeontube_td') || '{}') || {};
    if (t.towers) TD = { ...TD, ...t };
    TD.enemies = [];
    TD.playing = false;
    TD.interval = null;
    TD.path = TD_PATH.slice();
    TD.lives = Math.max(1, Math.min(10, TD.lives || 10));
    TD.wave = Math.max(1, TD.wave || 1);
    TD.kills = Math.max(0, TD.kills || 0);
    TD.gems = Math.max(0, TD.gems || 0);
  } catch {
    // keep defaults
  }

  let achievements = [];
  try {
    achievements = JSON.parse(storage.getItem('pigeonAch') || '[]') || [];
  } catch {
    achievements = [];
  }

  let ownedShaders = [];
  try {
    ownedShaders = JSON.parse(storage.getItem('ownedShaders') || '[]') || [];
  } catch {
    ownedShaders = [];
  }

  let activeShader = 'none';
  try {
    activeShader = storage.getItem('activeShader') || 'none';
  } catch {
    activeShader = 'none';
  }

  let bread = defaultBread();
  try {
    const b = JSON.parse(storage.getItem('pigeonBread') || '{}');
    if (b && b.recipes) bread = { ...bread, ...b };
  } catch {
    // keep defaults
  }

  let rivals = cloneDefaultRivals();
  try {
    const r = JSON.parse(storage.getItem('breadRivals') || '[]');
    if (r && r.length === 7) rivals = r;
  } catch {
    // keep defaults
  }

  let leaderPrizesClaimed = {};
  try {
    leaderPrizesClaimed = JSON.parse(storage.getItem('breadLeaderPrizes') || '{}') || {};
  } catch {
    leaderPrizesClaimed = {};
  }

  let flappyBest = 0;
  let catchBest = 0;
  let raceWins = 0;
  try {
    flappyBest = parseInt(storage.getItem('flappyBest') || '0', 10) || 0;
    catchBest = parseInt(storage.getItem('catchBest') || '0', 10) || 0;
    raceWins = parseInt(storage.getItem('raceWins') || '0', 10) || 0;
  } catch {
    // ignore
  }

  return {
    S,
    TD,
    achievements,
    ownedShaders,
    activeShader,
    bread,
    rivals,
    leaderPrizesClaimed,
    flappyBest,
    catchBest,
    raceWins,
  };
}

export function saveMainState({ S, TD, ownedShaders, activeShader, achievements }, storage = globalThis.localStorage) {
  clampSave(S);
  for (let i = 0; i < 3; i++) {
    try {
      storage.setItem('pigeontube_mega', JSON.stringify(S));
      storage.setItem(
        'pigeontube_td',
        JSON.stringify({ lives: TD.lives, wave: TD.wave, kills: TD.kills, gems: TD.gems, towers: TD.towers }),
      );
      storage.setItem('ownedShaders', JSON.stringify(ownedShaders));
      storage.setItem('activeShader', activeShader);
      storage.setItem('pigeonAch', JSON.stringify(achievements));
      return true;
    } catch {
      // retry up to 3 times
    }
  }
  return false;
}

export function saveBreadState(bread, storage = globalThis.localStorage) {
  try {
    storage.setItem('pigeonBread', JSON.stringify(bread));
    return true;
  } catch {
    return false;
  }
}

export function saveRivalsState(rivals, leaderPrizesClaimed, storage = globalThis.localStorage) {
  try {
    storage.setItem('breadRivals', JSON.stringify(rivals));
    storage.setItem('breadLeaderPrizes', JSON.stringify(leaderPrizesClaimed));
    return true;
  } catch {
    return false;
  }
}
