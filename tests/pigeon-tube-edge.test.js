import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CITIES,
  SHADERS,
  ACHIEVEMENTS_LIST,
  VIDEO_TYPES,
  MUSIC_TYPES,
  BREAD_TYPES,
  TD_PATH,
} from '../js/pigeon-tube/data.js';
import {
  normalizeState,
  clampSave,
  defaultTD,
  defaultBread,
  cloneDefaultRivals,
  loadAllState,
  saveMainState,
  saveBreadState,
  saveRivalsState,
} from '../js/pigeon-tube/storage.js';
import {
  fmt,
  leagueShort,
  cityMult,
  petMult,
  prestigeMult,
  shopMult,
  getCompletion,
  claimCompletionBonuses,
  antiSpam,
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
  createWaveEnemies,
  placeOrUpgradeTower,
  stepTowerDefense,
} from '../js/pigeon-tube/tower-defense.js';
import {
  breadPrice,
  breadPriceFor,
  sellBreadAction,
  serveCustomerAction,
  upgradeOvenAction,
  buyDecorAction,
  buySignAction,
  hireWorkerAction,
  buyRecipeAction,
  refreshRivalsAction,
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

function brokenStorage() {
  return {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
  };
}

describe('Pigeon Tube — formatting and multiplier fallbacks', () => {
  it('falls back safely for unknown labels, cities, pets, prestige and shop items', () => {
    assert.equal(fmt(undefined), '0');
    assert.equal(leagueShort('Silver'), 'Silver');
    assert.equal(cityMult({ city: 'Atlantis' }), 1);
    assert.equal(petMult({}), 1);
    assert.equal(prestigeMult({}), 1);
    assert.equal(shopMult({}), 1);
  });

  it('reports zero completion for a fresh save', () => {
    const c = getCompletion(normalizeState({}), [], []);
    assert.equal(c.pct, 3); // the starting city still counts
    assert.equal(c.allShaders, false);
    assert.equal(c.allPrestige, false);
    assert.equal(c.allAch, false);
    assert.equal(c.all100, false);
  });

  it('awards the partial and mega completion bonuses exactly once', () => {
    const partial = normalizeState({});
    partial.visitedCities = CITIES.map((c) => c.name);
    const travel = claimCompletionBonuses(partial, [], []);
    assert.equal(travel.gained, 15000);
    assert.deepEqual(travel.msgs, ['World Traveler +15000']);

    const full = normalizeState({});
    full.prestigeItems = Object.fromEntries(Object.keys(SHADERS).map((id) => [id, true]));
    full.visitedCities = CITIES.map((c) => c.name);
    const all = claimCompletionBonuses(full, Object.keys(SHADERS), ACHIEVEMENTS_LIST);
    assert.equal(all.gained, 150000);
    assert.equal(all.mega100, true);
    assert.equal(claimCompletionBonuses(full, Object.keys(SHADERS), ACHIEVEMENTS_LIST).gained, 0);
  });
});

describe('Pigeon Tube — quests, pet, videos, songs, battles & prestige edges', () => {
  it('resets quests on a new day, caps progress, and only pays once', () => {
    const S = normalizeState({});
    assert.equal(ensureDailyQuests(S, 'day 1'), true);
    assert.equal(ensureDailyQuests(S, 'day 1'), false);
    assert.equal(Object.keys(S.quests).length, 5);

    assert.equal(advanceQuest(S, 'post3', 10, 'day 1'), true);
    assert.equal(S.quests.post3, 3);
    assert.equal(advanceQuest(S, 'nope', 1, 'day 1'), false);

    assert.equal(claimQuestAction(S, 'post3').claimed, true);
    assert.equal(claimQuestAction(S, 'post3').claimed, false);

    const notReady = normalizeState({});
    advanceQuest(notReady, 'mail5', 1, 'day 2');
    assert.equal(claimQuestAction(notReady, 'mail5').claimed, false);
  });

  it('levels a pet through several thresholds at once', () => {
    const S = normalizeState({});
    S.pet.xp = 1000;
    const res = checkPetLevel(S);
    assert.equal(res.leveled, true);
    assert.equal(S.pet.level, 5);
    assert.equal(S.pet.xp, 0);
  });

  it('applies prestige perks and the viral every-tenth-video bonus', () => {
    const a = normalizeState({});
    a.totalVideos = 9;
    a.prestigeItems.instantViral = true;
    const viral = uploadVideoAction(a, VIDEO_TYPES[0], '', [], [], () => 0.5);

    const b = normalizeState({});
    b.totalVideos = 9;
    const plain = uploadVideoAction(b, VIDEO_TYPES[0], '', [], [], () => 0.5);

    assert.ok(viral.views > plain.views * 9);
  });

  it('uses the type name for blank titles and keeps only ten videos', () => {
    const S = normalizeState({});
    const video = uploadVideoAction(S, VIDEO_TYPES[0], '   ', [], [], () => 0.5, '12:00');
    assert.equal(video.title, VIDEO_TYPES[0].n);
    assert.equal(S.videos[0].when, '12:00');

    for (let i = 0; i < 12; i++) {
      uploadVideoAction(S, VIDEO_TYPES[0], 'Video ' + i, [], [], () => 0.5);
    }
    assert.equal(S.videos.length, 10);
    assert.equal(S.totalVideos, 13);
  });

  it('falls back to the song name and doubles coins with the perk', () => {
    const plainState = normalizeState({});
    const perkState = normalizeState({});
    perkState.prestigeItems.doubleCoins = true;

    const plain = releaseSongAction(plainState, MUSIC_TYPES[0], '', [], []);
    const perk = releaseSongAction(perkState, MUSIC_TYPES[0], '', [], []);
    assert.equal(plain.title, 'Pigeon Pop');
    assert.ok(perk.coins >= plain.coins * 2);
  });

  it('loses subs in a battle, unless NEVER LOSE is owned', () => {
    const S = normalizeState({ subs: 100 });
    const lost = resolveBattleAction(S, 100000, [], [], () => 0);
    assert.equal(lost.won, false);
    assert.equal(lost.lost, 5);
    assert.equal(S.subs, 95);

    const safe = normalizeState({ subs: 100 });
    safe.prestigeItems.neverLose = true;
    const saved = resolveBattleAction(safe, 100000, [], [], () => 0);
    assert.equal(saved.savedByPrestige, true);
    assert.equal(saved.lost, 0);
    assert.equal(safe.subs, 100);
  });

  it('refuses to prestige below one billion subs', () => {
    const S = normalizeState({ subs: 10 });
    const TD = defaultTD();
    const res = performPrestigeAction(S, TD);
    assert.equal(res.prestiged, false);
    assert.equal(res.nextState, S);
  });

  it('detects anti-spam windows', () => {
    assert.equal(antiSpam(1000, 500, 1200), true);
    assert.equal(antiSpam(1000, 500, 1600), false);
  });
});

describe('Pigeon Tube — storage edge cases', () => {
  it('normalizes malformed and partial saves', () => {
    const S = normalizeState({
      pet: null,
      shop: null,
      prestigeItems: null,
      videos: 'nope',
      songs: null,
      visitedCities: null,
      city: 'Paris',
      coins: -5,
      subs: 12.9,
    });
    assert.equal(S.pet.name, 'Bubbles');
    assert.deepEqual(S.shop, { mic: 0, camera: 0 });
    assert.deepEqual(S.prestigeItems, {});
    assert.deepEqual(S.videos, []);
    assert.deepEqual(S.songs, []);
    assert.deepEqual(S.visitedCities, ['London', 'Paris']);
    assert.equal(S.coins, 0);
    assert.equal(S.subs, 12);
  });

  it('clamps pet, channel and video fields', () => {
    const S = normalizeState({});
    S.pet = { name: '   ', level: 1200, xp: -50, hunger: 300, happiness: -20 };
    S.channel = '   ';
    S.videos = [{ title: '' }, { title: 'y'.repeat(50) }];
    S.songs = [{ title: '' }];
    clampSave(S);

    assert.equal(S.pet.level, 999);
    assert.equal(S.pet.xp, 0);
    assert.equal(S.pet.hunger, 100);
    assert.equal(S.pet.happiness, 0);
    assert.equal(S.pet.name, 'Bubbles');
    assert.equal(S.channel, 'Pigeon Star');
    assert.equal(S.videos[0].title, 'Video');
    assert.equal(S.videos[1].title.length, 30);
    assert.equal(S.songs[0].title, 'Song');
  });

  it('recovers from corrupt JSON and out-of-range tower defense values', () => {
    const storage = createMemoryStorage();
    storage.setItem('pigeontube_mega', 'not json');
    storage.setItem(
      'pigeontube_td',
      JSON.stringify({ lives: 0, wave: 0, kills: -5, gems: -1, towers: { 7: { type: 'bread', level: 1 } } }),
    );
    storage.setItem('pigeonAch', 'bad');
    storage.setItem('ownedShaders', 'bad');
    storage.setItem('activeShader', 'neon');
    storage.setItem('pigeonBread', JSON.stringify({ recipes: ['golden'], day: 3 }));
    storage.setItem('breadRivals', '[]');
    storage.setItem('breadLeaderPrizes', 'bad');
    storage.setItem('flappyBest', 'abc');

    const all = loadAllState(storage);
    assert.equal(all.S.city, 'London');
    assert.equal(all.TD.lives, 10);
    assert.equal(all.TD.wave, 1);
    assert.equal(all.TD.kills, 0);
    assert.equal(all.TD.gems, 0);
    assert.equal(all.TD.towers[7].type, 'bread');
    assert.deepEqual(all.achievements, []);
    assert.deepEqual(all.ownedShaders, []);
    assert.equal(all.activeShader, 'neon');
    assert.equal(all.bread.day, 3);
    assert.deepEqual(all.bread.recipes, ['golden']);
    assert.equal(all.rivals.length, 7);
    assert.deepEqual(all.leaderPrizesClaimed, {});
    assert.equal(all.flappyBest, 0);
    assert.equal(all.catchBest, 0);
    assert.equal(all.raceWins, 0);
  });

  it('falls back to defaults when storage keeps throwing', () => {
    const broken = brokenStorage();
    const all = loadAllState(broken);
    assert.equal(all.S.coins, 100);
    assert.equal(all.TD.lives, 10);
    assert.equal(all.bread.recipes[0], 'white');
    assert.equal(all.rivals.length, 7);

    assert.equal(
      saveMainState({ S: normalizeState({}), TD: defaultTD(), ownedShaders: [], activeShader: 'none', achievements: [] }, broken),
      false,
    );
    assert.equal(saveBreadState(defaultBread(), broken), false);
    assert.equal(saveRivalsState(cloneDefaultRivals(), {}, broken), false);
  });
});

describe('Pigeon Tube — Tower Defense branches', () => {
  it('rejects missing selection, unknown towers, unaffordable builds and max levels', () => {
    const TD = defaultTD();
    const S = normalizeState({ coins: 1e6 });

    assert.equal(placeOrUpgradeTower(TD, S, 7).message, 'Pick a tower first!');
    TD.selected = 'nope';
    assert.equal(placeOrUpgradeTower(TD, S, 7).ok, false);

    const poor = normalizeState({ coins: 0 });
    TD.selected = 'bread';
    const broke = placeOrUpgradeTower(TD, poor, 7);
    assert.equal(broke.ok, false);
    assert.match(broke.message, /Need/);

    TD.towers[7] = { type: 'bread', level: 5 };
    assert.equal(placeOrUpgradeTower(TD, S, 7).message, 'MAX LEVEL!');

    TD.towers[8] = { type: 'bread', level: 1 };
    const notEnough = placeOrUpgradeTower(TD, normalizeState({ coins: 100 }), 8);
    assert.equal(notEnough.ok, false);
    assert.match(notEnough.message, /Need/);

    TD.towers[9] = { type: 'nope', level: 1 };
    assert.equal(placeOrUpgradeTower(TD, S, 9).ok, false);
  });

  it('spawns ordinary waves without bosses', () => {
    const wave = createWaveEnemies(5, TD_PATH);
    assert.equal(wave.isBoss, false);
    assert.equal(wave.isPigeon, false);
    assert.equal(wave.enemies.length, 3 + 5 * 2);
    assert.equal(wave.enemies.every((e) => e.isPigeon === false), true);
  });

  it('does nothing when the wave is not running', () => {
    const res = stepTowerDefense(defaultTD(), normalizeState({}), 1);
    assert.equal(res.waveCleared, false);
    assert.equal(res.gameOver, false);
    assert.deepEqual(res.achievements, []);
  });

  it('pays the doubled wave bonus and awards milestone achievements', () => {
    const TD = defaultTD();
    TD.playing = true;
    TD.wave = 99;
    const S = normalizeState({ coins: 0 });
    S.prestigeItems.doubleCoins = true;

    const res = stepTowerDefense(TD, S, 2);
    assert.equal(res.waveCleared, true);
    assert.equal(res.clearedWave, 99);
    assert.equal(TD.wave, 100);
    assert.equal(res.bonus, tdWaveClearBonus(99) * 2 * 2);
    assert.ok(res.achievements.includes('Wave 100!'));

    const TD2 = defaultTD();
    TD2.playing = true;
    TD2.wave = 499;
    const res2 = stepTowerDefense(TD2, normalizeState({ coins: 0 }), 1);
    assert.ok(res2.achievements.includes('Wave 500!'));
    assert.equal(TD2.wave, 500);
  });

  it('drops chests, gems and achievements for bosses and the pigeon boss', () => {
    const TD = defaultTD();
    TD.playing = true;
    TD.towers[7] = { type: 'god', level: 1 };
    TD.enemies = [{ step: -1, pos: 0, hp: 1, max: 1, isBoss: true, isPigeon: false }];
    const S = normalizeState({ coins: 0 });
    const boss = stepTowerDefense(TD, S, 1);
    assert.deepEqual(boss.bossChests, [false]);
    assert.ok(S.coins > 0);

    const TD2 = defaultTD();
    TD2.playing = true;
    TD2.towers[7] = { type: 'god', level: 1 };
    TD2.enemies = [{ step: -1, pos: 0, hp: 1, max: 1, isBoss: true, isPigeon: true }];
    const pigeon = stepTowerDefense(TD2, normalizeState({ coins: 0 }), 1);
    assert.deepEqual(pigeon.bossChests, [true]);
    assert.equal(TD2.gems, 10);
    assert.equal(pigeon.pigeonDefeated, true);
    assert.ok(pigeon.achievements.includes('Pigeon Slayer!'));
  });

  it('applies fire and rain damage multipliers', () => {
    const TD = defaultTD();
    TD.playing = true;
    TD.raining = true;
    TD.towers[7] = { type: 'doom', level: 1 };
    TD.enemies = [{ step: -1, pos: 0, hp: 10000, max: 10000, isBoss: false, isPigeon: false }];
    stepTowerDefense(TD, normalizeState({ coins: 0 }), 1);
    assert.equal(TD.enemies[0].hp, 10000 - 2000 * 2 * 1.5);
  });

  it('loses one life per escape and ends the run when lives run out', () => {
    const TD = defaultTD();
    TD.playing = true;
    TD.wave = 7;
    TD.lives = 2;
    TD.enemies = [{ step: TD.path.length - 1, pos: 0, hp: 9999, max: 9999, isBoss: false, isPigeon: false }];
    const survived = stepTowerDefense(TD, normalizeState({ coins: 0 }), 1);
    assert.equal(survived.gameOver, false);
    assert.equal(TD.lives, 1);

    const TD2 = defaultTD();
    TD2.playing = true;
    TD2.wave = 7;
    TD2.lives = 3;
    TD2.enemies = [{ step: TD2.path.length - 1, pos: 0, hp: 9999, max: 9999, isBoss: false, isPigeon: true }];
    const over = stepTowerDefense(TD2, normalizeState({ coins: 0 }), 1);
    assert.equal(over.gameOver, true);
    assert.equal(over.gameOverWave, 7);
    assert.equal(TD2.lives, 10);
    assert.equal(TD2.wave, 1);
  });
});

describe('Pigeon Tube — Bread Shop branches', () => {
  it('prices the default and unknown bread types from the white loaf', () => {
    const bread = defaultBread();
    assert.equal(breadPrice(bread, 1000), 15);
    assert.equal(breadPriceFor(bread, 'mystery', 1000), 15);
  });

  it('rejects invalid sales and serving with no stock', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 0 });
    assert.equal(sellBreadAction(bread, S, 1).ok, false);
    bread.bread = 1;
    assert.equal(sellBreadAction(bread, S, 2).ok, false);
    assert.equal(sellBreadAction(bread, S, 0).ok, false);
    bread.bread = 0;
    assert.equal(serveCustomerAction(bread, S).ok, false);
  });

  it('rejects every unaffordable upgrade, recipe and purchase', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 0 });
    assert.equal(upgradeOvenAction(bread, S).ok, false);
    assert.equal(buyDecorAction(bread, S).ok, false);
    assert.equal(buySignAction(bread, S).ok, false);
    assert.equal(buySignAction(bread, S).alreadyOwned, false);
    assert.equal(hireWorkerAction(bread, S).ok, false);
    assert.equal(buyRecipeAction(bread, S).ok, false);
    assert.equal(copyRivalRecipeAction(bread, S, cloneDefaultRivals()[0]).reason, 'coins');
  });

  it('handles owning every recipe and buying from rivals with no coins or stock', () => {
    const bread = defaultBread();
    bread.recipes = BREAD_TYPES.map((t) => t.id);
    assert.equal(buyRecipeAction(bread, normalizeState({ coins: 1e9 })).allOwned, true);

    const rival = cloneDefaultRivals()[0];
    const noCoins = buyFromRivalAction(bread, normalizeState({ coins: 0 }), rival, 'white', 10);
    assert.equal(noCoins.reason, 'coins');

    const noStock = buyFromRivalAction(bread, normalizeState({ coins: 100 }), { ...rival, stock: 0 }, 'white', 10);
    assert.equal(noStock.reason, 'stock');
  });

  it('refuses to copy a recipe that is already owned', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 1000 });
    const res = copyRivalRecipeAction(bread, S, { ...cloneDefaultRivals()[0], special: 'White Bread' });
    assert.equal(res.reason, 'owned');
    assert.equal(res.recipe.id, 'white');
  });

  it('refuses to advance the day before the sales goal', () => {
    const bread = defaultBread();
    const res = nextBreadDayAction(bread, normalizeState({}), cloneDefaultRivals());
    assert.equal(res.ok, false);
    assert.equal(res.remaining, 10);
  });

  it('lets rivals bake more each day', () => {
    const rivals = cloneDefaultRivals();
    refreshRivalsAction(rivals, () => 0.5);
    rivals.forEach((r) => {
      assert.ok(r.score > 0);
      assert.equal(r.stock <= 100, true);
      assert.ok(r.day >= 4);
    });
  });

  it('loses a challenge and pays the rival', () => {
    const bread = defaultBread();
    const S = normalizeState({ coins: 2000 });
    const res = resolveRivalChallenge(bread, S, cloneDefaultRivals()[0], () => 0);
    assert.equal(res.won, false);
    assert.equal(S.coins, 1000);
  });
});

describe('Pigeon Tube — Mini-Game branches', () => {
  it('does nothing before a Flappy run starts', () => {
    const res = stepFlappy(createFlappyState());
    assert.equal(res.gameOver, false);
    assert.equal(res.scored, false);
  });

  it('spawns and retires pipes and detects collisions', () => {
    const flappy = createFlappyState();
    flappy.playing = true;
    flappy.pipes = [{ x: 100, gapY: 110 }];
    stepFlappy(flappy, () => 0.5);
    assert.equal(flappy.pipes.length, 2);
    assert.equal(flappy.pipes[1].x, 320);

    flappy.pipes = [{ x: -38, gapY: 110 }, { x: 320, gapY: 110 }];
    stepFlappy(flappy);
    assert.equal(flappy.pipes.length, 1);
    assert.equal(flappy.pipes[0].x, 317);

    const gap = createFlappyState();
    gap.playing = true;
    gap.y = 140;
    gap.pipes = [{ x: 50, gapY: 110, scored: true }];
    assert.equal(stepFlappy(gap).gameOver, false);

    const crash = createFlappyState();
    crash.playing = true;
    crash.y = 100;
    crash.pipes = [{ x: 50, gapY: 110 }];
    assert.equal(stepFlappy(crash).gameOver, true);
  });

  it('spawns falling bread and ends after three misses', () => {
    const catcher = createCatchState();
    catcher.playing = true;
    stepCatch(catcher, () => 0.01);
    assert.equal(catcher.breads.length, 1);

    const misses = createCatchState();
    misses.playing = true;
    misses.missed = 2;
    misses.breads = [{ x: 0, y: 269, speed: 10 }];
    const res = stepCatch(misses, () => 0.9);
    assert.equal(res.gameOver, true);
    assert.equal(misses.playing, false);
  });

  it('does nothing before a race starts', () => {
    assert.equal(stepRace(createRaceState()).winner, -1);
  });
});
