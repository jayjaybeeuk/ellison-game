import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VIDEO_TYPES,
  MUSIC_TYPES,
  TD_PATH,
  SHADERS,
  ACHIEVEMENTS_LIST,
  CITIES,
  PRESTIGE_ITEMS,
} from '../js/pigeon-tube/data.js';
import {
  defaultState,
  normalizeState,
  clampSave,
  defaultTD,
  defaultBread,
  cloneDefaultRivals,
  loadAllState,
  saveMainState,
} from '../js/pigeon-tube/storage.js';
import {
  fmt,
  leagueFor,
  leagueShort,
  leagueMult,
  cityMult,
  petMult,
  prestigeMult,
  shopMult,
  getCompletion,
  completionMult,
  completionCoinMult,
  claimCompletionBonuses,
  ensureDailyQuests,
  advanceQuest,
  claimQuestAction,
  checkPetLevel,
  uploadVideoAction,
  releaseSongAction,
  resolveBattleAction,
  performPrestigeAction,
} from '../js/pigeon-tube/logic.js';
import {
  tdWaveClearBonus,
  tdKillBonus,
  tdEnemyHP,
  placeOrUpgradeTower,
  createWaveEnemies,
  stepTowerDefense,
} from '../js/pigeon-tube/tower-defense.js';
import {
  breadScore,
  breadPriceFor,
  getBreadLeaderboard,
  sellBreadAction,
  serveCustomerAction,
  upgradeOvenAction,
  buyDecorAction,
  buySignAction,
  hireWorkerAction,
  buyRecipeAction,
  nextBreadDayAction,
  buyFromRivalAction,
  copyRivalRecipeAction,
  resolveRivalChallenge,
} from '../js/pigeon-tube/bread-shop.js';
import {
  createFlappyState,
  stepFlappy,
  createCatchState,
  stepCatch,
  createRaceState,
  stepRace,
} from '../js/pigeon-tube/minigames.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('Pigeon Tube — formatting, leagues & multipliers', () => {
  it('formats numbers with K, M, B, T suffixes', () => {
    assert.equal(fmt(0), '0');
    assert.equal(fmt(999), '999');
    assert.equal(fmt(1500), '1.5K');
    assert.equal(fmt(2500000), '2.5M');
    assert.equal(fmt(3e9), '3.0B');
    assert.equal(fmt(4.2e12), '4.2T');
  });

  it('computes leagues and short labels including BEYOND INFINITY', () => {
    assert.deepEqual(leagueFor(0), { name: 'Bronze', mult: 1, next: 100 });
    assert.deepEqual(leagueFor(100), { name: 'Silver', mult: 1.5, next: 1000 });
    assert.deepEqual(leagueFor(1e15), { name: 'BEYOND INFINITY', mult: 1000, next: 'MAX!' });
    assert.equal(leagueShort('Bronze'), 'Bronze');
    assert.equal(leagueShort('BEYOND INFINITY'), 'BEYOND \u221e');
  });

  it('computes city, pet, prestige, shop, and completion multipliers', () => {
    const S = normalizeState({
      subs: 100,
      city: 'Tokyo',
      pet: { name: 'Bubbles', level: 3, xp: 0, hunger: 100, happiness: 100 },
      prestige: 2,
      shop: { mic: 2, camera: 1 },
      prestigeItems: Object.fromEntries(PRESTIGE_ITEMS.map((i) => [i.id, true])),
      visitedCities: CITIES.map((c) => c.name),
    });
    assert.equal(leagueMult(S), 1.5);
    assert.equal(cityMult(S), 2);
    assert.equal(petMult(S), 2);
    assert.equal(prestigeMult(S), 3);
    assert.equal(shopMult(S), 3);

    const allShaders = Object.keys(SHADERS);
    const comp = getCompletion(S, allShaders, ACHIEVEMENTS_LIST);
    assert.equal(comp.pct, 100);
    assert.equal(comp.all100, true);
    assert.equal(completionMult(S, allShaders, ACHIEVEMENTS_LIST), 2 * 2 * 3 * 5);
    assert.equal(completionCoinMult(S, allShaders, ACHIEVEMENTS_LIST), 2 * 5);
  });
});

describe('Pigeon Tube — storage, quests, pet, videos, songs, battle & prestige', () => {
  it('clamps invalid save values and persists round-trip', () => {
    const storage = createMemoryStorage();
    const S = normalizeState({ coins: -50, subs: 12.9, channel: '   ' });
    clampSave(S);
    assert.equal(S.coins, 0);
    assert.equal(S.subs, 12);
    assert.equal(S.channel, 'Pigeon Star');

    const TD = defaultTD();
    TD.gems = 25;
    saveMainState({ S, TD, ownedShaders: ['neon'], activeShader: 'neon', achievements: ['First Video!'] }, storage);
    const loaded = loadAllState(storage);
    assert.equal(loaded.S.subs, 12);
    assert.equal(loaded.TD.gems, 25);
    assert.deepEqual(loaded.ownedShaders, ['neon']);
    assert.equal(loaded.activeShader, 'neon');
  });

  it('tracks daily quests, pet leveling, videos, songs, battles, and completion bonuses', () => {
    const S = normalizeState({ coins: 500, subs: 200 });
    ensureDailyQuests(S, 'Mon Jan 01 2026');
    advanceQuest(S, 'post3', 3, 'Mon Jan 01 2026');
    const qClaim = claimQuestAction(S, 'post3');
    assert.equal(qClaim.claimed, true);
    assert.equal(qClaim.reward, 1000);
    assert.equal(claimQuestAction(S, 'post3').claimed, false);

    S.pet.xp = 250;
    const lvl = checkPetLevel(S);
    assert.equal(lvl.leveled, true);
    assert.equal(S.pet.level, 2);

    S.recorded = true;
    const vid = uploadVideoAction(S, VIDEO_TYPES[0], 'My Cool Video', [], [], () => 0.5, '12:00');
    assert.ok(vid.views > 0);
    assert.equal(S.recorded, false);
    assert.equal(S.videos.length, 1);

    const song = releaseSongAction(S, MUSIC_TYPES[0], 'Hit Track', [], []);
    assert.ok(song.fans >= 10);
    assert.equal(S.songs.length, 1);

    const battle = resolveBattleAction(S, 10, [], [], () => 0.1);
    assert.equal(battle.won, true);
    assert.ok(battle.gained >= 1);

    const bonus = claimCompletionBonuses(S, Object.keys(SHADERS), []);
    assert.equal(bonus.gained, 5000);
    assert.equal(claimCompletionBonuses(S, Object.keys(SHADERS), []).gained, 0);
  });

  it('prestiges at 1B subs while preserving pet, prestige items, and visited cities', () => {
    const S = normalizeState({ subs: 1e9, city: 'Moon Base', visitedCities: ['London', 'Moon Base'] });
    S.pet.level = 7;
    S.prestigeItems.goldenMic = true;
    const TD = defaultTD();
    TD.gems = 40;

    const res = performPrestigeAction(S, TD);
    assert.equal(res.prestiged, true);
    assert.equal(res.nextState.prestige, 1);
    assert.equal(res.nextState.subs, 0);
    assert.equal(res.nextState.pet.level, 7);
    assert.equal(res.nextState.prestigeItems.goldenMic, true);
    assert.equal(TD.gems, 40);
  });
});

describe('Pigeon Tube — Tower Defense', () => {
  it('calculates wave bonuses, kill bonuses, and enemy HP scaling', () => {
    assert.equal(tdWaveClearBonus(1), 5100);
    assert.equal(tdWaveClearBonus(1000), 50000); // capped
    assert.equal(tdKillBonus(10, false), 40);
    assert.equal(tdKillBonus(10, true), 2040);
    assert.ok(tdEnemyHP(50) > tdEnemyHP(10));
  });

  it('places and upgrades towers and rejects path tiles', () => {
    const TD = defaultTD();
    const S = normalizeState({ coins: 1000 });
    TD.selected = 'bread';

    const onPath = placeOrUpgradeTower(TD, S, TD_PATH[0]);
    assert.equal(onPath.ok, false);

    // Tile 7 is grass (not in TD_PATH)
    const placed = placeOrUpgradeTower(TD, S, 7);
    assert.equal(placed.ok, true);
    assert.equal(placed.action, 'place');
    assert.equal(S.coins, 900);
    assert.equal(TD.towers[7].level, 1);

    const upgraded = placeOrUpgradeTower(TD, S, 7);
    assert.equal(upgraded.ok, true);
    assert.equal(upgraded.action, 'upgrade');
    assert.equal(TD.towers[7].level, 2);
    assert.equal(S.coins, 700);
  });

  it('spawns boss and wave 750 pigeon boss and resolves combat ticks', () => {
    const w750 = createWaveEnemies(750, TD_PATH);
    assert.equal(w750.isBoss, true);
    assert.equal(w750.isPigeon, true);
    assert.equal(w750.enemies[0].isPigeon, true);

    const TD = defaultTD();
    const S = normalizeState({ coins: 0 });
    TD.playing = true;
    TD.towers[7] = { type: 'god', level: 1 }; // adjacent to tile 0
    TD.enemies = [{ step: -1, pos: 0, hp: 50, max: 50, isBoss: false, isPigeon: false }];

    const res = stepTowerDefense(TD, S, 1);
    assert.equal(TD.kills, 1);
    assert.equal(res.waveCleared, true);
    assert.equal(TD.wave, 2);
    assert.ok(S.coins > 0);
  });
});

describe('Pigeon Tube — Bread Shop & Rival Shops', () => {
  it('calculates bread prices, rush doubling, scoring, and leaderboard ranking', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 10000, channel: 'Test Bakery' });
    const rivals = cloneDefaultRivals();

    assert.equal(breadPriceFor(bread, 'white', 1000), 15);
    bread.rush = true;
    bread.rushUntil = 2000;
    assert.equal(breadPriceFor(bread, 'white', 1000), 30);

    bread.bread = 10;
    const sold = sellBreadAction(bread, S, 10, 1000);
    assert.equal(sold.ok, true);
    assert.equal(sold.earn, 300);
    assert.equal(sold.goalDone, true);

    assert.ok(breadScore(bread) > 0);
    const lb = getBreadLeaderboard(bread, S, rivals);
    assert.equal(lb.all.length, 8);
    assert.equal(lb.you.name, 'Test Bakery');
  });

  it('handles upgrades, recipes, next day, rival purchases, recipe copying, and challenges', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 20000 });
    const rivals = cloneDefaultRivals();

    assert.equal(upgradeOvenAction(bread, S).ok, true);
    assert.equal(buyDecorAction(bread, S).ok, true);
    assert.equal(buySignAction(bread, S).ok, true);
    assert.equal(buySignAction(bread, S).ok, false);
    assert.equal(hireWorkerAction(bread, S).ok, true);
    assert.equal(buyRecipeAction(bread, S).ok, true);
    assert.ok(bread.recipes.includes('golden'));

    bread.bread = 2;
    assert.equal(serveCustomerAction(bread, S, () => 0.5).ok, true);

    bread.soldToday = bread.goal;
    const nextDay = nextBreadDayAction(bread, S, rivals, () => 0.5);
    assert.equal(nextDay.ok, true);
    assert.equal(bread.day, 2);

    const buyRes = buyFromRivalAction(bread, S, rivals[0], 'white', 10, 0);
    assert.equal(buyRes.ok, true);

    // Copy Queen Crust's Rainbow Bread recipe
    const copyRes = copyRivalRecipeAction(bread, S, rivals[1]);
    assert.equal(copyRes.ok, true);
    assert.equal(copyRes.recipe.id, 'rainbow');

    bread.rating = 5;
    bread.oven = 20;
    const chal = resolveRivalChallenge(bread, S, rivals[6], () => 0);
    assert.equal(chal.won, true);
  });
});

describe('Pigeon Tube — Mini-Games', () => {
  it('steps Flappy Pigeon scoring and collision', () => {
    const f = createFlappyState(0);
    f.playing = true;
    f.pipes = [{ x: 51, gapY: 110 }];
    const res = stepFlappy(f, () => 0.5);
    assert.equal(res.scored, true);
    assert.equal(f.score, 1);
    assert.equal(res.gameOver, false);

    f.y = 260;
    const over = stepFlappy(f, () => 0.5);
    assert.equal(over.gameOver, true);
    assert.equal(f.playing, false);
  });

  it('steps Bread Catch catches and misses', () => {
    const c = createCatchState(0);
    c.playing = true;
    c.x = 160;
    c.breads = [
      { x: 165, y: 235, speed: 5 },
      { x: 20, y: 275, speed: 5 },
    ];
    stepCatch(c, () => 0.9);
    assert.equal(c.caught, 1);
    assert.equal(c.missed, 1);
  });

  it('steps Pigeon Race until a winner crosses 280', () => {
    const r = createRaceState(0);
    r.playing = true;
    r.racers = [278, 100, 50, 10];
    const res = stepRace(r, () => 0.9);
    assert.equal(res.winner, 0);
    assert.equal(r.playing, false);
  });
});
