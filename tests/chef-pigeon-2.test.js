import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_ITEMS,
  DAILY_REWARDS,
  PLAYTIME_REWARDS,
  FLAVOURED_BREADS,
} from '../js/chef-pigeon-2/data.js';
import {
  createDefaultSave,
  loadSave,
  saveGameData,
  formatPlaytime,
  formatPlaytimeShort,
} from '../js/chef-pigeon-2/storage.js';
import {
  getUnlockedCount,
  getElemCount,
  getFlavCount,
  getOriginalCount,
  isStage2Unlocked,
  shouldUnlockKing,
  unlockCollectionItem,
  claimDailyReward,
  claimPlaytimeReward,
  rollSpawnItem,
  applyMagnetStep,
  checkBossTrigger,
  resolveItemCatch,
} from '../js/chef-pigeon-2/logic.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function sequenceRng(values) {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
}

describe('Chef Pigeon 2 — data tables', () => {
  it('has expected item and reward counts', () => {
    assert.equal(ALL_ITEMS.length, 47);
    assert.equal(ALL_ITEMS.filter((i) => !i.flavoured).length, 41);
    assert.equal(ALL_ITEMS.filter((i) => i.flavoured).length, 6);
    assert.equal(ALL_ITEMS.filter((i) => i.elemental).length, 16);
    assert.equal(DAILY_REWARDS.length, 30);
    assert.equal(DAILY_REWARDS[29].title, 'RAINBOW GARY!');
    assert.equal(PLAYTIME_REWARDS.length, 7);
    assert.equal(FLAVOURED_BREADS.length, 6);
  });
});

describe('Chef Pigeon 2 — storage & formatting', () => {
  it('saves and loads data with defaults', () => {
    const storage = createMemoryStorage();
    const fresh = loadSave(storage);
    assert.equal(fresh.best, 0);
    assert.equal(fresh.rainbowGary, false);

    fresh.best = 1234;
    fresh.collection.rainbowGary = 1;
    assert.equal(saveGameData(fresh, storage), true);

    const loaded = loadSave(storage);
    assert.equal(loaded.best, 1234);
    assert.equal(loaded.rainbowGary, true);
  });

  it('formats playtime strings accurately', () => {
    assert.equal(formatPlaytime(0), '0m 0s');
    assert.equal(formatPlaytime(125), '2m 5s');
    assert.equal(formatPlaytime(3665), '1h 1m');
    assert.equal(formatPlaytimeShort(125), '2m');
    assert.equal(formatPlaytimeShort(7260), '2h 1m');
  });
});

describe('Chef Pigeon 2 — collection, King & Stage 2 unlocks', () => {
  it('unlocks Elemental King Pigeon when all 16 elementals are collected', () => {
    const save = createDefaultSave();
    const elementals = ALL_ITEMS.filter((i) => i.elemental);
    for (let i = 0; i < 15; i++) {
      const res = unlockCollectionItem(save, elementals[i].id);
      assert.equal(res.isNew, true);
      assert.equal(res.kingUnlocked, false);
    }
    assert.equal(getElemCount(save.collection), 15);
    assert.equal(shouldUnlockKing(save), false);

    const finalRes = unlockCollectionItem(save, elementals[15].id);
    assert.equal(finalRes.kingUnlocked, true);
    assert.equal(save.kingPigeon, true);
    assert.equal(save.collection.kingPigeon, 1);
    assert.equal(save.pendingBonus, 2000);
  });

  it('unlocks Stage 2 only after all 41 original items are collected', () => {
    const save = createDefaultSave();
    const originals = ALL_ITEMS.filter((i) => !i.flavoured);
    originals.slice(0, 40).forEach((item) => {
      save.collection[item.id] = 1;
    });
    save.collection.flavCheese = 1;
    assert.equal(getFlavCount(save.collection), 1);
    assert.equal(getOriginalCount(save.collection), 40);
    assert.equal(isStage2Unlocked(save.collection), false);

    save.collection[originals[40].id] = 1;
    assert.equal(getOriginalCount(save.collection), 41);
    assert.equal(isStage2Unlocked(save.collection), true);
    assert.equal(getUnlockedCount(save.collection), 42);
  });
});

describe('Chef Pigeon 2 — daily & playtime rewards', () => {
  it('prevents double daily claims on same day and unlocks Rainbow Gary on day 30', () => {
    const save = createDefaultSave();
    const first = claimDailyReward(save, 'Mon Jan 01 2026');
    assert.equal(first.claimed, true);
    assert.equal(first.nextDay, 1);
    assert.equal(save.pendingBonus, 10);

    const dup = claimDailyReward(save, 'Mon Jan 01 2026');
    assert.equal(dup.claimed, false);
    assert.equal(dup.alreadyClaimed, true);

    save.dailyDay = 29;
    save.rainbowKevin = true;
    const day30 = claimDailyReward(save, 'Tue Jan 02 2026');
    assert.equal(day30.claimed, true);
    assert.equal(day30.unlockedRainbowGary, true);
    assert.equal(day30.unlockedDoubleRainbow, true);
    assert.equal(save.rainbowGary, true);
    assert.equal(save.collection.rainbowGary, 1);
  });

  it('claims playtime rewards when threshold met and unlocks Rainbow Kevin at 60m', () => {
    const save = createDefaultSave();
    save.totalPlaySeconds = 30;
    assert.equal(claimPlaytimeReward(save, 1).claimed, false);

    save.totalPlaySeconds = 3600;
    save.rainbowGary = true;
    const res = claimPlaytimeReward(save, 60);
    assert.equal(res.claimed, true);
    assert.equal(res.unlockedRainbowKevin, true);
    assert.equal(res.unlockedDoubleRainbow, true);
    assert.equal(save.rainbowKevin, true);
    assert.equal(save.pendingBonus, 1000);

    // Cannot claim twice
    assert.equal(claimPlaytimeReward(save, 60).claimed, false);
  });
});

describe('Chef Pigeon 2 — spawning, magnet, catches & boss', () => {
  it('spawns flavoured bread in Stage 2 and elemental food when rolled', () => {
    const flav = rollSpawnItem(true, sequenceRng([0.5, 0.05, 0.99]));
    assert.equal(flav.type, 'flavoured');
    assert.equal(flav.collectId, 'flavRainbow');
    assert.equal(flav.pts, 500);

    const elemGood = rollSpawnItem(false, sequenceRng([0.95, 0.01]));
    assert.equal(elemGood.type, 'star');
    assert.equal(elemGood.isElemental, true);
    assert.equal(elemGood.collectId, 'elemStar');
    assert.equal(elemGood.pts, 500);
  });

  it('pulls good food toward player and pushes hazards away with magnet', () => {
    assert.equal(applyMagnetStep(100, 200, 'gary'), 106);
    assert.equal(applyMagnetStep(200, 100, 'gary'), 194);
    assert.equal(applyMagnetStep(100, 200, 'egg'), 97);
    assert.equal(applyMagnetStep(200, 100, 'dark'), 203);
    assert.equal(applyMagnetStep(100, 200, 'shield'), 100);
  });

  it('resolves egg damage, shield block, dark heart gamble, and dark food floor', () => {
    const run = { score: 50, health: 100, level: 1, bossHP: 0, isStage2: false };

    // Egg blocked by shield
    const blocked = resolveItemCatch(run, { type: 'egg', pts: 0, collectId: 'egg' }, true);
    assert.equal(run.health, 100);
    assert.equal(blocked.sound, 'blocked');
    assert.equal(blocked.unlockId, null);

    // Egg hits without shield
    const hit = resolveItemCatch(run, { type: 'egg', pts: 0, collectId: 'egg' }, false);
    assert.equal(run.health, 66);
    assert.equal(hit.gameOverReason, null);

    // Dark heart drops score below 0 -> game over
    const dh = resolveItemCatch(run, { type: 'darkheart', pts: -100, collectId: 'darkheart' }, false);
    assert.equal(run.score, -50);
    assert.equal(run.health, 96);
    assert.ok(dh.gameOverReason);

    // Dark food clamps score at 0 (does not game over)
    run.score = 10;
    const dark = resolveItemCatch(
      run,
      { type: 'dark', pts: -40, collectId: 'darkChocolate', darkName: 'Dark Chocolate', isElemental: false },
      false,
    );
    assert.equal(run.score, 0);
    assert.equal(dark.gameOverReason, null);
  });

  it('triggers Stage 1 and Stage 2 bosses at score thresholds', () => {
    assert.equal(checkBossTrigger({ isStage2: false, score: 499, level: 1, bossHP: 0 }), null);
    const b1 = checkBossTrigger({ isStage2: false, score: 500, level: 1, bossHP: 0 });
    assert.equal(b1.nextLevel, 2);
    assert.equal(b1.hp, 10);

    const b2 = checkBossTrigger({ isStage2: true, score: 1000, level: 2, bossHP: 0 });
    assert.equal(b2.nextLevel, 3);
    assert.equal(b2.hp, 25);
  });
});
