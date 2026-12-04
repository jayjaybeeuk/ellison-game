import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BEST_KEY,
  clamp,
  getUnit,
  getPlayerRadius,
  getDadRadius,
  getPlayerMaxSpeed,
  getDadSpeed,
  loadBest,
  saveBest,
  createGame,
  resetActors,
  clampActors,
  startGame,
  togglePause,
  spawnBonus,
  finishGame,
  updateGame,
} from '../js/dad-attack/engine.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('Dad Attack — math & sizing', () => {
  it('clamps values to [a, b]', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-3, 0, 10), 0);
    assert.equal(clamp(15, 0, 10), 10);
  });

  it('computes radii and speeds from arena dimensions', () => {
    assert.equal(getUnit(360, 520), 360);
    assert.equal(getPlayerRadius(100, 100), 9); // clamped min
    assert.equal(getPlayerRadius(1000, 1000), 15); // clamped max
    assert.equal(getDadRadius(360, 520), getPlayerRadius(360, 520) * 1.55);
    assert.equal(getPlayerMaxSpeed(360, 520), 360 * 1.45);
  });

  it('increases dad speed over time', () => {
    const s0 = getDadSpeed(360, 520, 0);
    const s10 = getDadSpeed(360, 520, 10);
    assert.ok(s10 > s0);
    assert.equal(s0, 360 * 0.2);
    assert.equal(s10, 360 * (0.2 + 0.13));
  });
});

describe('Dad Attack — persistence', () => {
  it('loads and saves best score safely', () => {
    const storage = createMemoryStorage();
    assert.equal(loadBest(storage), 0);
    saveBest(245, storage);
    assert.equal(storage.getItem(BEST_KEY), '245');
    assert.equal(loadBest(storage), 245);
  });

  it('handles broken storage gracefully', () => {
    const broken = {
      getItem() {
        throw new Error('denied');
      },
      setItem() {
        throw new Error('denied');
      },
    };
    assert.equal(loadBest(broken), 0);
    assert.doesNotThrow(() => saveBest(100, broken));
  });
});

describe('Dad Attack — lifecycle & movement', () => {
  it('initializes actors and starts/pauses cleanly', () => {
    const game = createGame(360, 520, 42);
    assert.equal(game.state.mode, 'menu');
    assert.equal(game.state.best, 42);
    assert.equal(game.P.x, 180);
    assert.equal(game.D.y, 520 * 0.2);

    startGame(game);
    assert.equal(game.state.mode, 'play');
    assert.equal(game.state.best, 42);
    assert.equal(game.state.score, 0);

    assert.equal(togglePause(game), 'paused');
    assert.equal(togglePause(game), 'play');
  });

  it('clamps actors inside resized arena', () => {
    const game = createGame(400, 600);
    game.P.x = 999;
    game.P.y = -50;
    game.D.x = -10;
    game.D.y = 999;
    game.W = 200;
    game.H = 300;
    clampActors(game);
    const pr = getPlayerRadius(200, 300);
    const dr = getDadRadius(200, 300);
    assert.equal(game.P.x, 200 - pr);
    assert.equal(game.P.y, pr);
    assert.equal(game.D.x, dr);
    assert.equal(game.D.y, 300 - dr);
  });

  it('moves player toward pointer and dad toward player while accruing score', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.pointer.x = 300;
    game.pointer.y = 400;
    const startPx = game.P.x;
    const startDy = game.D.y;

    const res = updateGame(game, 0.05, () => 0.5);
    assert.equal(res.caught, false);
    assert.ok(game.P.x > startPx);
    assert.ok(game.D.y > startDy);
    assert.ok(game.state.t > 0);
    assert.ok(game.state.score > 0);
  });
});

describe('Dad Attack — bonuses & collisions', () => {
  it('spawns bonuses away from player and dad', () => {
    const game = createGame(360, 520);
    startGame(game);
    const b = spawnBonus(game, () => 0.1);
    assert.ok(b);
    assert.equal(game.bonuses.length, 1);
    assert.equal(b.type, 'star');
  });

  it('applies star, bolt, shield, and freeze bonus effects on pickup', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.bonuses = [
      { x: game.P.x, y: game.P.y, r: 15, type: 'star', color: '#ffd93b', life: 5, spin: 0 },
      { x: game.P.x, y: game.P.y, r: 15, type: 'bolt', color: '#8fe3ff', life: 5, spin: 0 },
      { x: game.P.x, y: game.P.y, r: 15, type: 'shield', color: '#7ea8ff', life: 5, spin: 0 },
      { x: game.P.x, y: game.P.y, r: 15, type: 'freeze', color: '#dff6ff', life: 5, spin: 0 },
    ];
    game.state.spawnIn = 99;

    updateGame(game, 0.01, () => 0.5);
    assert.equal(game.bonuses.length, 0);
    assert.ok(game.state.score >= 25);
    assert.ok(game.state.boost > 1.3);
    assert.equal(game.state.shield, 1);
    assert.ok(game.D.frozen > 1.5);
  });

  it('frozen dad does not move or catch the player', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.D.x = game.P.x;
    game.D.y = game.P.y;
    game.D.frozen = 1.0;

    const res = updateGame(game, 0.05, () => 0.5);
    assert.equal(res.caught, false);
    assert.equal(game.D.x, game.P.x);
  });

  it('shield absorbs a catch, stuns dad, and knocks dad back', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.state.shield = 1;
    game.D.x = game.P.x + 1;
    game.D.y = game.P.y;
    const prevDx = game.D.x;

    const res = updateGame(game, 0.01, () => 0.5);
    assert.equal(res.caught, false);
    assert.equal(res.shieldBroken, true);
    assert.equal(game.state.shield, 0);
    assert.equal(game.D.stun, 1.2);
    assert.equal(game.state.shake, 1);
    assert.ok(game.D.x > prevDx);
  });

  it('reports caught when dad touches unshielded player and updates best on finishGame', () => {
    const storage = createMemoryStorage();
    const game = createGame(360, 520, 10);
    startGame(game);
    game.state.score = 55.9;
    game.D.x = game.P.x;
    game.D.y = game.P.y;

    const res = updateGame(game, 0.01, () => 0.5);
    assert.equal(res.caught, true);

    const summary = finishGame(game, storage, () => 0.5);
    assert.equal(game.state.mode, 'over');
    assert.equal(summary.finalScore, 56);
    assert.equal(summary.isNewBest, true);
    assert.equal(summary.best, 56);
    assert.equal(loadBest(storage), 56);
    assert.equal(game.parts.length, 18);
  });

  it('resetActors clears bonuses and particles', () => {
    const game = createGame(360, 520);
    game.bonuses.push({ x: 10, y: 10, r: 10, type: 'star', color: '#fff', life: 5, spin: 0 });
    game.parts.push({ x: 10, y: 10, vx: 0, vy: 0, life: 1, max: 1, color: '#fff', r: 2 });
    resetActors(game);
    assert.equal(game.bonuses.length, 0);
    assert.equal(game.parts.length, 0);
  });
});
