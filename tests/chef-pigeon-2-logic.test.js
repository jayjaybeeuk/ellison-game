import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_ITEMS } from '../js/chef-pigeon-2/data.js';
import {
  rollSpawnItem,
  applyMagnetStep,
  checkBossTrigger,
  resolveItemCatch,
  unlockCollectionItem,
  getElemCount,
  claimDailyReward,
  claimPlaytimeReward,
} from '../js/chef-pigeon-2/logic.js';
import {
  createDefaultSave,
  loadSave,
  saveGameData,
  formatPlaytime,
  formatPlaytimeShort,
} from '../js/chef-pigeon-2/storage.js';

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

describe('Chef Pigeon 2 — spawn table', () => {
  it('rolls every flavoured bread tier in Stage 2', () => {
    const cases = [
      [0.1, 'flavCheese', 80],
      [0.3, 'flavGarlic', 120],
      [0.6, 'flavStrawberry', 150],
      [0.7, 'flavBlueberry', 200],
      [0.9, 'flavChocolate', 250],
      [0.99, 'flavRainbow', 500],
    ];
    for (const [fr, id, pts] of cases) {
      const item = rollSpawnItem(true, sequenceRng([0.5, 0.1, fr]));
      assert.equal(item.type, 'flavoured');
      assert.equal(item.collectId, id);
      assert.equal(item.pts, pts);
      assert.equal(item.isFlavoured, true);
      assert.ok(item.cssClasses.includes('flavoured'));
    }
  });

  it('still spawns eggs, power-ups and food in Stage 2', () => {
    const cases = [
      [0.000001, 'rainbow', 1000],
      [0.01, 'golden', 100],
      [0.04, 'shield', 0],
      [0.08, 'magnet', 0],
      [0.12, 'heart', 0],
      [0.16, 'darkheart', -100],
      [0.48, 'egg', 0],
      [0.55, 'flour', 10],
      [0.99, 'star', 50],
    ];
    for (const [r, type, pts] of cases) {
      const item = rollSpawnItem(true, sequenceRng([r, 0.5]));
      assert.equal(item.type, type);
      assert.equal(item.collectId, type);
      assert.equal(item.pts, pts);
    }

    const dark = rollSpawnItem(true, sequenceRng([0.2, 0.5, 0.9]));
    assert.equal(dark.type, 'dark');
    assert.equal(dark.collectId, 'darkChocolate');
    assert.equal(dark.pts, -40);
    assert.equal(dark.isElemental, false);
  });

  it('rolls the legendary and power-up items', () => {
    const cases = [
      [0.000001, 'rainbow', 1000],
      [0.01, 'golden', 100],
      [0.04, 'shield', 0],
      [0.08, 'magnet', 0],
      [0.12, 'heart', 0],
      [0.16, 'darkheart', -100],
      [0.4, 'egg', 0],
    ];
    for (const [r, type, pts] of cases) {
      const item = rollSpawnItem(false, sequenceRng([r]));
      assert.equal(item.type, type);
      assert.equal(item.pts, pts);
      assert.equal(item.collectId, type);
    }
  });

  it('rolls every dark food tier with and without elemental upgrades', () => {
    const cases = [
      [0.1, 'darkFlour', 'Dark Flour', -10],
      [0.2, 'darkSugar', 'Dark Sugar', -15],
      [0.35, 'darkGary', 'Burnt Gary', -20],
      [0.5, 'darkButter', 'Burnt Butter', -25],
      [0.6, 'darkKevin', 'Burnt Kevin', -30],
      [0.75, 'darkMilk', 'Spoiled Milk', -35],
      [0.9, 'darkChocolate', 'Dark Chocolate', -40],
    ];
    for (const [dr, id, name, pts] of cases) {
      const item = rollSpawnItem(false, sequenceRng([0.2, dr, 0.5]));
      assert.equal(item.type, 'dark');
      assert.equal(item.collectId, id);
      assert.equal(item.darkName, name);
      assert.equal(item.pts, pts);
      assert.equal(item.isDark, true);
      assert.equal(item.isElemental, false);
      assert.ok(item.cssClasses.includes('dark'));
    }

    const elemental = rollSpawnItem(false, sequenceRng([0.2, 0.1, 0.01]));
    assert.equal(elemental.isElemental, true);
    assert.equal(elemental.collectId, 'elemDarkFlour');
    assert.equal(elemental.darkName, 'Dark Fire Flour');
    assert.equal(elemental.pts, -100);
    assert.ok(elemental.cssClasses.includes('elemental'));
  });

  it('rolls every good food tier and the elemental variant', () => {
    const cases = [
      [0.45, 'flour', 10],
      [0.52, 'sugar', 15],
      [0.59, 'gary', 20],
      [0.66, 'butter', 25],
      [0.73, 'kevin', 30],
      [0.8, 'milk', 35],
      [0.87, 'chocolate', 40],
      [0.95, 'star', 50],
    ];
    for (const [r, id, pts] of cases) {
      const item = rollSpawnItem(false, sequenceRng([r, 0.5]));
      assert.equal(item.type, id);
      assert.equal(item.collectId, id);
      assert.equal(item.pts, pts);
      assert.equal(item.isElemental, false);
    }

    const elemental = rollSpawnItem(false, sequenceRng([0.95, 0.01]));
    assert.equal(elemental.isElemental, true);
    assert.equal(elemental.type, 'star');
    assert.equal(elemental.collectId, 'elemStar');
    assert.equal(elemental.elemName, 'Cosmic Star');
    assert.equal(elemental.pts, 500);
  });
});

describe('Chef Pigeon 2 — magnet, boss triggers & catch resolution', () => {
  it('only magnet-attracted food and hearts move toward the player', () => {
    assert.equal(applyMagnetStep(100, 200, 'heart'), 106);
    assert.equal(applyMagnetStep(200, 100, 'star'), 194);
    assert.equal(applyMagnetStep(100, 200, 'magnet'), 100);
    assert.equal(applyMagnetStep(100, 100, 'gary'), 100);
  });

  it('only triggers each boss at its own score, level and HP gate', () => {
    assert.equal(checkBossTrigger({ isStage2: false, score: 500, level: 2, bossHP: 0 }), null);
    assert.equal(checkBossTrigger({ isStage2: true, score: 1000, level: 1, bossHP: 0 }), null);
    assert.equal(checkBossTrigger({ isStage2: true, score: 1000, level: 2, bossHP: 5 }), null);
    assert.equal(checkBossTrigger({ isStage2: true, score: 999, level: 2, bossHP: 0 }), null);
    assert.equal(checkBossTrigger({ isStage2: true, score: 1000, level: 2, bossHP: 0 }).hp, 25);
  });

  it('resolves shield and magnet pickups without scoring', () => {
    const run = { score: 10, health: 100, level: 1, bossHP: 0, isStage2: false };
    const shield = resolveItemCatch(run, { type: 'shield', pts: 0, collectId: 'shield' }, false);
    assert.equal(shield.activateShield, true);
    assert.equal(shield.unlockId, 'shield');
    assert.equal(run.score, 10);

    const magnet = resolveItemCatch(run, { type: 'magnet', pts: 0, collectId: 'magnet' }, false);
    assert.equal(magnet.activateMagnet, true);
    assert.equal(magnet.unlockId, 'magnet');
  });

  it('resolves flavoured, rainbow and golden hearts', () => {
    const flavoured = resolveItemCatch(
      { score: 100, health: 50, isStage2: true },
      { type: 'flavoured', pts: 120, collectId: 'flavGarlic', flavName: 'Garlic Bread' },
      false,
    );
    assert.equal(flavoured.sound, 'flavoured');
    assert.match(flavoured.message, /Garlic Bread/);

    const stage1Rainbow = { score: 0, health: 30, isStage2: false };
    const rainbow = resolveItemCatch(stage1Rainbow, { type: 'rainbow', pts: 1000, collectId: 'rainbow' }, false);
    assert.equal(stage1Rainbow.health, 100);
    assert.equal(stage1Rainbow.score, 1000);
    assert.equal(rainbow.activateShield, true);
    assert.equal(rainbow.activateMagnet, true);

    const stage2Rainbow = { score: 0, health: 50, isStage2: true };
    resolveItemCatch(stage2Rainbow, { type: 'rainbow', pts: 1000, collectId: 'rainbow' }, false);
    assert.equal(stage2Rainbow.health, 80);

    const golden = { score: 0, health: 70, isStage2: true };
    resolveItemCatch(golden, { type: 'golden', pts: 100, collectId: 'golden' }, false);
    assert.equal(golden.health, 80);
    assert.equal(golden.score, 100);
  });

  it('caps hearts at max health', () => {
    const run = { score: 0, health: 90, isStage2: false };
    resolveItemCatch(run, { type: 'heart', pts: 0, collectId: 'heart' }, false);
    assert.equal(run.health, 100);
  });

  it('handles the dark heart gamble both ways', () => {
    const safe = { score: 200, health: 50, isStage2: false };
    const res = resolveItemCatch(safe, { type: 'darkheart', pts: -100, collectId: 'darkheart' }, false);
    assert.equal(safe.health, 80);
    assert.equal(safe.score, 100);
    assert.equal(res.gameOverReason, null);

    const doomed = { score: 50, health: 50, isStage2: false };
    const doom = resolveItemCatch(doomed, { type: 'darkheart', pts: -100, collectId: 'darkheart' }, false);
    assert.equal(doomed.score, -50);
    assert.ok(doom.gameOverReason);
  });

  it('applies Stage 2 egg damage and game over at zero health', () => {
    const hurt = { score: 0, health: 50, isStage2: true };
    const res = resolveItemCatch(hurt, { type: 'egg', pts: 0, collectId: 'egg' }, false);
    assert.equal(hurt.health, 10);
    assert.equal(res.sound, 'splat');
    assert.equal(res.gameOverReason, null);

    const dead = { score: 0, health: 30, isStage2: true };
    const over = resolveItemCatch(dead, { type: 'egg', pts: 0, collectId: 'egg' }, false);
    assert.equal(dead.health, 0);
    assert.ok(over.gameOverReason);
  });

  it('resolves dark food with and without elemental branding', () => {
    const plain = { score: 100, health: 100, isStage2: false };
    const dark = resolveItemCatch(
      plain,
      { type: 'dark', pts: -40, collectId: 'darkChocolate', darkName: 'Dark Chocolate', isElemental: false },
      false,
    );
    assert.equal(plain.score, 60);
    assert.equal(dark.sound, 'dark');
    assert.match(dark.message, /DARK/);

    const elemental = resolveItemCatch(
      { score: 100, health: 100, isStage2: false },
      { type: 'dark', pts: -100, collectId: 'elemDarkFlour', darkName: 'Dark Fire Flour', isElemental: true },
      false,
    );
    assert.equal(elemental.sound, 'elemental');
    assert.match(elemental.message, /ELEMENTAL DARK/);
  });

  it('maps each good food to its sound and message, with fallbacks', () => {
    const foods = [
      ['gary', 20, 'gary'],
      ['kevin', 30, 'kevin'],
      ['flour', 10, 'catch'],
      ['sugar', 15, 'sugar'],
      ['butter', 25, 'butter'],
      ['milk', 35, 'milk'],
      ['chocolate', 40, 'chocolate'],
      ['star', 50, 'win'],
    ];
    for (const [type, pts, sound] of foods) {
      const run = { score: 0, health: 100, isStage2: false };
      const res = resolveItemCatch(run, { type, pts, collectId: type, isElemental: false }, false);
      assert.equal(run.score, pts);
      assert.equal(res.sound, sound);
      assert.equal(res.unlockId, type);
    }

    const unknown = resolveItemCatch({ score: 0, health: 100, isStage2: false }, { type: 'mystery', pts: 5, collectId: 'mystery' }, false);
    assert.equal(unknown.sound, 'catch');
    assert.equal(unknown.message, null);

    const elemental = resolveItemCatch(
      { score: 0, health: 100, isStage2: false },
      { type: 'star', pts: 500, collectId: 'elemStar', isElemental: true, elemName: 'Cosmic Star' },
      false,
    );
    assert.equal(elemental.sound, 'elemental');
    assert.match(elemental.message, /Cosmic Star/);
  });
});

describe('Chef Pigeon 2 — collection, daily & playtime edge cases', () => {
  it('increments duplicate catches and unlocks the King only once', () => {
    const save = createDefaultSave();
    const first = unlockCollectionItem(save, 'flour');
    assert.equal(first.isNew, true);
    assert.equal(first.item.id, 'flour');
    const again = unlockCollectionItem(save, 'flour');
    assert.equal(again.isNew, false);
    assert.equal(save.collection.flour, 2);

    ALL_ITEMS.filter((i) => i.elemental).forEach((item) => unlockCollectionItem(save, item.id));
    assert.equal(getElemCount(save.collection), 16);
    assert.equal(save.kingPigeon, true);
    const afterKing = unlockCollectionItem(save, 'star');
    assert.equal(afterKing.kingUnlocked, false);
  });

  it('caps the daily streak at day 30', () => {
    const save = createDefaultSave();
    save.dailyDay = 29;
    const day30 = claimDailyReward(save, 'Mon Jan 01 2026');
    assert.equal(day30.nextDay, 30);
    assert.equal(day30.reward.title, 'RAINBOW GARY!');
    assert.equal(day30.unlockedRainbowGary, true);
    assert.equal(save.pendingBonus, 1000);

    const sameDay = claimDailyReward(save, 'Mon Jan 01 2026');
    assert.equal(sameDay.claimed, false);
    assert.equal(sameDay.alreadyClaimed, true);

    const capped = claimDailyReward(save, 'Tue Jan 02 2026');
    assert.equal(capped.claimed, false);
    assert.equal(capped.completed, true);
    assert.equal(save.dailyDay, 30);
    assert.equal(save.pendingBonus, 1000);
    assert.equal(save.collection.rainbowGary, 1);
    assert.deepEqual(save.claimedDays, [30]);
  });

  it('rejects playtime rewards that are already claimed or not on the list', () => {
    const save = createDefaultSave();
    save.totalPlaySeconds = 3600;
    save.claimedPlaytime = [1];
    assert.equal(claimPlaytimeReward(save, 1).claimed, false);
    assert.equal(claimPlaytimeReward(save, 2).claimed, false);
  });

  it('loads defaults from broken storage and reports save failures', () => {
    const broken = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('denied');
      },
    };
    const fresh = loadSave(broken);
    assert.equal(fresh.best, 0);
    assert.deepEqual(fresh.collection, {});
    assert.equal(saveGameData(createDefaultSave(), broken), false);
  });

  it('derives rainbow flags from the collection on load', () => {
    const storage = createMemoryStorage();
    saveGameData(
      {
        collection: { rainbowGary: 1, rainbowKevin: 1, kingPigeon: 1 },
        best: 7,
      },
      storage,
    );
    const loaded = loadSave(storage);
    assert.equal(loaded.rainbowGary, true);
    assert.equal(loaded.rainbowKevin, true);
    assert.equal(loaded.kingPigeon, true);
    assert.equal(loaded.best, 7);
  });

  it('formats playtime boundaries', () => {
    assert.equal(formatPlaytime(59), '0m 59s');
    assert.equal(formatPlaytime(3600), '1h 0m');
    assert.equal(formatPlaytimeShort(0), '0m');
    assert.equal(formatPlaytimeShort(3600), '1h 0m');
  });
});
