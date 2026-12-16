import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEYS,
  BOT_STATS,
  WEAPONS,
  DASH_COOLDOWN,
  BLOCK_DURATION,
  clamp,
  getPlatformBounds,
  formatTimer,
  createDefaultProgress,
  loadProgress,
  saveProgress,
  buyShopItem,
  equipWeapon,
  toggleShieldLoadout,
  createMatch,
  resizeMatch,
  startMatch,
  triggerJump,
  triggerDash,
  triggerBlock,
  finishMatch,
  triggerAttack,
  tickTimer,
  stepMatch,
} from '../js/stick-fighter/engine.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

describe('Stick Fighter — helpers & persistence', () => {
  it('clamps numbers, computes platform bounds, and formats timer', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-2, 0, 10), 0);
    assert.equal(clamp(15, 0, 10), 10);

    const b = getPlatformBounds(400);
    assert.equal(b.minX, 24);
    assert.equal(b.maxX, 306);

    const tiny = getPlatformBounds(100, 180);
    assert.equal(tiny.minX, 12);
    assert.equal(tiny.maxX, 12);

    assert.equal(formatTimer(180), '3:00');
    assert.equal(formatTimer(65), '1:05');
    assert.equal(formatTimer(-4), '0:00');
  });

  it('loads and saves coins, owned gear, and valid loadouts', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadProgress(storage), createDefaultProgress());
    assert.deepEqual(loadProgress(null), createDefaultProgress());
    assert.doesNotThrow(() => saveProgress(createDefaultProgress(), null));

    const p = createDefaultProgress();
    p.coins = 175;
    p.ownsSword = true;
    p.ownsShield = true;
    p.loadoutWeapon = 'sword';
    p.loadoutShield = true;
    saveProgress(p, storage);

    assert.equal(storage.getItem(STORAGE_KEYS.coins), '175');
    assert.deepEqual(loadProgress(storage), p);

    // Rejects unowned equipment stored in corrupted localStorage
    storage.setItem(STORAGE_KEYS.loadWeapon, 'axe');
    storage.setItem(STORAGE_KEYS.shield, 'no');
    const sanitized = loadProgress(storage);
    assert.equal(sanitized.loadoutWeapon, 'none');
    assert.equal(sanitized.loadoutShield, false);

    // Accepts owned axe
    storage.setItem(STORAGE_KEYS.axe, 'yes');
    storage.setItem(STORAGE_KEYS.loadWeapon, 'axe');
    assert.equal(loadProgress(storage).loadoutWeapon, 'axe');
  });

  it('handles throwing storage safely', () => {
    const broken = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
    };
    assert.deepEqual(loadProgress(broken), createDefaultProgress());
    assert.doesNotThrow(() => saveProgress(createDefaultProgress(), broken));
  });
});

describe('Stick Fighter — shop & loadout', () => {
  it('buys sword, axe, and shield and rejects invalid or unaffordable purchases', () => {
    const p = createDefaultProgress();
    assert.equal(buyShopItem(p, 'laser').reason, 'unknown_item');
    assert.equal(buyShopItem(p, 'sword').reason, 'not_enough_coins');

    p.coins = 350;
    assert.equal(buyShopItem(p, 'sword').ok, true);
    assert.equal(buyShopItem(p, 'sword').reason, 'already_owned');
    assert.equal(buyShopItem(p, 'axe').ok, true);
    assert.equal(buyShopItem(p, 'axe').reason, 'already_owned');
    assert.equal(buyShopItem(p, 'shield').ok, true);
    assert.equal(buyShopItem(p, 'shield').reason, 'already_owned');
    assert.equal(p.coins, 30);
  });

  it('equips owned weapons and toggles shield only when owned', () => {
    const p = createDefaultProgress();
    assert.equal(equipWeapon(p, 'laser').reason, 'unknown_weapon');
    assert.equal(equipWeapon(p, 'sword').reason, 'not_owned');
    assert.equal(equipWeapon(p, 'axe').reason, 'not_owned');
    assert.equal(toggleShieldLoadout(p).reason, 'not_owned');

    p.ownsSword = true;
    p.ownsAxe = true;
    p.ownsShield = true;
    assert.equal(equipWeapon(p, 'sword').ok, true);
    assert.equal(p.loadoutWeapon, 'sword');
    assert.equal(equipWeapon(p, 'axe').ok, true);
    assert.equal(p.loadoutWeapon, 'axe');
    assert.equal(equipWeapon(p, 'none').ok, true);
    assert.equal(p.loadoutWeapon, 'none');

    assert.equal(toggleShieldLoadout(p).shield, true);
    assert.equal(toggleShieldLoadout(p).shield, false);
  });
});

describe('Stick Fighter — match movement, combat & timer', () => {
  it('creates, resizes, jumps, dashes, and moves within platform bounds', () => {
    const p = createDefaultProgress();
    const m = createMatch(400, 'unknown', p);
    assert.equal(m.botType, 'easy');
    assert.equal(triggerJump(m), false);
    assert.equal(triggerDash(m), false);
    assert.equal(triggerBlock(m), false);
    assert.equal(triggerAttack(m, p).attacked, false);
    assert.equal(tickTimer(m, p), null);
    assert.equal(stepMatch(m, p).playerHit, false);

    startMatch(m, 400, 'medium', p);
    assert.equal(m.playing, true);
    assert.equal(m.bMaxHealth, BOT_STATS.medium.hp);

    // Jump & land
    assert.equal(triggerJump(m), true);
    assert.equal(triggerJump(m), false); // airborne
    for (let i = 0; i < 40; i++) stepMatch(m, p, () => 0.99);
    assert.equal(m.py, 0);

    // Move left & dash with cooldown
    m.moveInput = -1;
    stepMatch(m, p, () => 0.99);
    assert.equal(m.facing, -1);
    assert.equal(triggerDash(m), true);
    assert.equal(m.dashCD, DASH_COOLDOWN);
    assert.equal(triggerDash(m), false);
    for (let i = 0; i < DASH_COOLDOWN; i++) stepMatch(m, p, () => 0.99);
    assert.equal(m.dashCD, 0);

    // Resize clamps fighters
    m.px = 999;
    m.bx = -50;
    resizeMatch(m, 320);
    const bounds = getPlatformBounds(320);
    assert.equal(m.px, bounds.maxX);
    assert.equal(m.bx, bounds.minX);
  });

  it('handles weapon attacks, knockback, and victory coin rewards', () => {
    const p = createDefaultProgress();
    p.ownsSword = true;
    p.ownsAxe = true;

    // Out-of-range punch misses
    p.loadoutWeapon = 'none';
    const m = createMatch(500, 'easy', p);
    startMatch(m, 500, 'easy', p);
    m.px = 50;
    m.bx = 350;
    const miss = triggerAttack(m, p);
    assert.equal(miss.attacked, true);
    assert.equal(miss.hit, false);
    assert.equal(miss.anim, 'punch');

    // Sword slash hits at range < 150
    p.loadoutWeapon = 'sword';
    startMatch(m, 500, 'easy', p);
    m.px = 100;
    m.bx = 230;
    const slash = triggerAttack(m, p);
    assert.equal(slash.hit, true);
    assert.equal(slash.anim, 'swordSlash');
    assert.equal(slash.fx, '💨');
    assert.equal(m.bHealth, BOT_STATS.easy.hp - WEAPONS.sword.dmg);
    assert.equal(m.bx, 255);

    // Axe chop at exact overlap (dist === 0) uses facing and finishes low-HP bot
    p.loadoutWeapon = 'axe';
    startMatch(m, 500, 'boss', p);
    m.px = 200;
    m.bx = 200;
    m.bHealth = 20;
    const ko = triggerAttack(m, p);
    assert.equal(ko.hit, true);
    assert.equal(ko.anim, 'axeChop');
    assert.equal(m.playing, false);
    assert.deepEqual(ko.ended, { won: true, reward: BOT_STATS.boss.reward });
    assert.equal(p.coins, BOT_STATS.boss.reward);

    // Calling finishMatch again is idempotent
    assert.deepEqual(finishMatch(m, true, p), { won: true, reward: BOT_STATS.boss.reward });
    assert.equal(p.coins, BOT_STATS.boss.reward);
  });

  it('handles shield blocking (3/4 reduction), unblocked KO, and timer expiry', () => {
    const p = createDefaultProgress();
    p.ownsShield = true;
    p.loadoutShield = true;

    const m = createMatch(400, 'boss', p);
    startMatch(m, 400, 'boss', p);
    m.px = 150;
    m.bx = 180; // within 75px attack range

    assert.equal(triggerBlock(m), true);
    assert.equal(m.blockTimer, BLOCK_DURATION);

    // Bot attacks while blocking: 15 dmg -> ceil(15/4) = 4
    const blockedStep = stepMatch(m, p, () => 0.001);
    assert.equal(blockedStep.blocked, true);
    assert.equal(m.pHealth, 96);

    // Run out block timer
    for (let i = 0; i < BLOCK_DURATION; i++) {
      stepMatch(m, p, () => 0.99);
    }
    assert.equal(m.isBlocking, false);

    // Unblocked hit defeats low-HP player
    m.pHealth = 10;
    const koStep = stepMatch(m, p, () => 0.001);
    assert.equal(koStep.playerHit, true);
    assert.equal(m.playing, false);
    assert.deepEqual(koStep.ended, { won: false, reward: 0 });

    // Move right and mid-round timer tick
    startMatch(m, 400, 'easy', p);
    m.moveInput = 1;
    stepMatch(m, p, () => 0.99);
    assert.equal(m.facing, 1);
    assert.equal(tickTimer(m, p), null);
    assert.equal(m.time, 179);

    // stepMatch finishes match if bHealth reaches 0
    m.bHealth = 0;
    const botDown = stepMatch(m, p, () => 0.99);
    assert.equal(botDown.ended.won, true);

    // Timer expiry awards win when player has higher HP
    const prevCoins = p.coins;
    startMatch(m, 400, 'easy', p);
    m.time = 1;
    m.pHealth = 90;
    m.bHealth = 40;
    const timeWin = tickTimer(m, p);
    assert.deepEqual(timeWin, { won: true, reward: BOT_STATS.easy.reward });
    assert.equal(p.coins, prevCoins + BOT_STATS.easy.reward);
  });
});
