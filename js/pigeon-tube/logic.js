import { CITIES, LEAGUE_SHORT, QUESTS } from './data.js';
import { defaultState } from './storage.js';

export function fmt(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(1) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return Math.floor(n || 0).toString();
}

export function leagueFor(subs) {
  const names = [
    'Bronze',
    'Silver',
    'Gold',
    'Platinum',
    'Diamond',
    'Master',
    'Grandmaster',
    'Legend',
    'Mythic',
    'GOD',
    'SUPER GOD',
    'HYPER GOD',
    'ULTRA GOD',
    'INFINITY',
    'BEYOND INFINITY',
  ];
  let idx = 0;
  let need = 100;
  while (subs >= need && idx < names.length - 1) {
    need *= 10;
    idx++;
  }
  if (subs >= 1e15) return { name: 'BEYOND INFINITY', mult: 1000, next: 'MAX!' };
  return { name: names[idx], mult: 1 + idx * 0.5, next: need };
}

export function leagueShort(name) {
  return LEAGUE_SHORT[name] || name;
}

export function leagueMult(S) {
  return leagueFor(S.subs).mult;
}

export function cityMult(S) {
  const c = CITIES.find((x) => x.name === S.city);
  return c ? c.mult : 1;
}

export function petMult(S) {
  return 1 + ((S.pet?.level || 1) - 1) * 0.5;
}

export function prestigeMult(S) {
  return 1 + (S.prestige || 0);
}

export function shopMult(S) {
  return 1 + (S.shop?.mic || 0) * 0.5 + (S.shop?.camera || 0) * 1;
}

export function getCompletion(S, ownedShaders, achievements) {
  const shaders = ownedShaders.length;
  const prestigeCount = Object.keys(S.prestigeItems || {}).filter((k) => S.prestigeItems[k]).length;
  const ach = achievements.length;
  const cities = (S.visitedCities || []).length;
  const total = 6 + 5 + 12 + 6;
  const done = shaders + prestigeCount + ach + cities;
  const pct = Math.floor((done / total) * 100);
  return {
    shaders,
    prestigeCount,
    ach,
    cities,
    done,
    total,
    pct,
    allShaders: shaders >= 6,
    allPrestige: prestigeCount >= 5,
    allAch: ach >= 12,
    allCities: cities >= 6,
    all100: pct >= 100,
  };
}

export function completionMult(S, ownedShaders, achievements) {
  const c = getCompletion(S, ownedShaders, achievements);
  let m = 1;
  if (c.allShaders) m *= 2;
  if (c.allPrestige) m *= 2;
  if (c.allAch) m *= 3;
  if (c.all100) m *= 5;
  return m;
}

export function completionCoinMult(S, ownedShaders, achievements) {
  const c = getCompletion(S, ownedShaders, achievements);
  let m = 1;
  if (c.allPrestige) m *= 2;
  if (c.all100) m *= 5;
  return m;
}

export function claimCompletionBonuses(S, ownedShaders, achievements) {
  const c = getCompletion(S, ownedShaders, achievements);
  let gained = 0;
  const msgs = [];
  if (c.allShaders && !S.bonusesClaimed.shaders) {
    S.bonusesClaimed.shaders = true;
    gained += 5000;
    msgs.push('Rainbow King +5000');
  }
  if (c.allPrestige && !S.bonusesClaimed.prestige) {
    S.bonusesClaimed.prestige = true;
    gained += 10000;
    msgs.push('Prestige Master +10000');
  }
  if (c.allAch && !S.bonusesClaimed.ach) {
    S.bonusesClaimed.ach = true;
    gained += 20000;
    msgs.push('Legend +20000');
  }
  if (c.allCities && !S.bonusesClaimed.cities) {
    S.bonusesClaimed.cities = true;
    gained += 15000;
    msgs.push('World Traveler +15000');
  }
  let mega100 = false;
  if (c.all100 && !S.completionClaimed) {
    S.completionClaimed = true;
    gained += 100000;
    msgs.push('MEGA 100% +100000!');
    mega100 = true;
  }
  if (gained > 0) S.coins += gained;
  return { gained, msgs, mega100, completion: c };
}

export function antiSpam(last, ms, now = Date.now()) {
  return now - last < ms;
}

export function ensureDailyQuests(S, today) {
  if (S.questDay !== today) {
    S.questDay = today;
    S.quests = {};
    QUESTS.forEach((q) => {
      S.quests[q.id] = 0;
    });
    S.questsClaimed = {};
    return true;
  }
  return false;
}

export function advanceQuest(S, id, amt = 1, today) {
  ensureDailyQuests(S, today);
  const q = QUESTS.find((x) => x.id === id);
  if (!q) return false;
  if (S.quests[id] == null) S.quests[id] = 0;
  S.quests[id] = Math.min(S.quests[id] + amt, q.target);
  return true;
}

export function claimQuestAction(S, id) {
  const q = QUESTS.find((x) => x.id === id);
  if (!q || (S.quests[id] || 0) < q.target || S.questsClaimed[id]) {
    return { claimed: false };
  }
  S.questsClaimed[id] = true;
  S.coins += q.reward;
  return { claimed: true, reward: q.reward };
}

export function checkPetLevel(S) {
  let leveled = false;
  while (S.pet.xp >= S.pet.level * 100) {
    S.pet.xp -= S.pet.level * 100;
    S.pet.level++;
    leveled = true;
  }
  return { leveled, level: S.pet.level };
}

export function uploadVideoAction(S, videoType, rawTitle, ownedShaders, achievements, rng = Math.random, when = '') {
  const title = (String(rawTitle || '').trim() || videoType.n).slice(0, 30);
  const viral = S.prestigeItems?.instantViral && (S.totalVideos + 1) % 10 === 0 ? 10 : 1;
  const golden = S.prestigeItems?.goldenMic ? 2 : 1;
  const views = Math.floor(
    videoType.base *
      leagueMult(S) *
      cityMult(S) *
      petMult(S) *
      prestigeMult(S) *
      shopMult(S) *
      completionMult(S, ownedShaders, achievements) *
      (S.recorded ? 1.5 : 1) *
      golden *
      viral *
      (0.8 + rng() * 0.6),
  );
  const ns = Math.floor(views * 0.1 * (1 + rng() * 0.5));
  const coins = Math.floor(
    views * 0.05 * (S.prestigeItems?.doubleCoins ? 2 : 1) * completionCoinMult(S, ownedShaders, achievements),
  );
  S.views += views;
  S.subs += ns;
  S.coins += coins;
  S.mail += ns;
  S.totalVideos++;
  S.recorded = false;
  S.videos.unshift({ title, views, subs: ns, when });
  if (S.videos.length > 10) S.videos.pop();
  return { title, views, subs: ns, coins };
}

export function releaseSongAction(S, musicType, rawTitle, ownedShaders, achievements) {
  const title = (String(rawTitle || '').trim() || musicType.n).slice(0, 30);
  const fans = Math.max(
    10,
    Math.floor(
      musicType.base *
        leagueMult(S) *
        cityMult(S) *
        petMult(S) *
        prestigeMult(S) *
        completionMult(S, ownedShaders, achievements),
    ),
  );
  const coins = Math.floor(
    fans * 0.1 * (S.prestigeItems?.doubleCoins ? 2 : 1) * completionCoinMult(S, ownedShaders, achievements),
  );
  S.subs += fans;
  S.mail += fans;
  S.coins += coins;
  S.totalSongs++;
  S.songs.unshift({ title, fans });
  return { title, fans, coins };
}

export function resolveBattleAction(S, oppSubs, ownedShaders, achievements, rng = Math.random) {
  const opp = Math.max(10, oppSubs || 100);
  const my = S.subs * petMult(S) * leagueMult(S) * completionMult(S, ownedShaders, achievements);
  const op = opp * (0.8 + rng() * 0.4);
  S.totalBattles++;
  if (my >= op) {
    const gained = Math.max(1, Math.floor(opp * 0.1));
    S.subs += gained;
    S.mail += gained;
    S.totalWins++;
    return { won: true, gained, lost: 0, savedByPrestige: false };
  }
  if (S.prestigeItems?.neverLose) {
    return { won: false, gained: 0, lost: 0, savedByPrestige: true };
  }
  const lost = Math.floor(S.subs * 0.05);
  S.subs = Math.max(0, S.subs - lost);
  return { won: false, gained: 0, lost, savedByPrestige: false };
}

export function performPrestigeAction(S, TD) {
  if (S.subs < 1e9) return { prestiged: false, nextState: S };
  const nextPrestige = S.prestige + 1;
  const preserved = {
    prestige: nextPrestige,
    prestigeItems: S.prestigeItems,
    pet: S.pet,
    channel: S.channel,
    visitedCities: S.visitedCities,
    bonusesClaimed: S.bonusesClaimed,
    completionClaimed: S.completionClaimed,
  };
  const nextState = Object.assign(defaultState(), preserved);
  TD.playing = false;
  TD.enemies = [];
  return { prestiged: true, nextState };
}
