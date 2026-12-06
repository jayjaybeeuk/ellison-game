import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BEST_KEY,
  loadBest,
  createGame,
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
  };
}

describe('Dad Attack — spawn and update edges', () => {
  it('gives up spawning when every attempt lands on dad', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.D.x = 180;
    game.D.y = 260;

    assert.equal(spawnBonus(game, () => 0.5), null);
    assert.equal(game.bonuses.length, 0);
  });

  it('does not overwrite a better saved score', () => {
    const storage = createMemoryStorage();
    const game = createGame(360, 520, 1000);
    startGame(game);
    game.state.score = 50.9;

    const summary = finishGame(game, storage, () => 0.5);
    assert.equal(summary.finalScore, 50);
    assert.equal(summary.isNewBest, false);
    assert.equal(summary.best, 1000);
    assert.equal(game.parts.length, 18);
    assert.equal(storage.getItem(BEST_KEY), null);
    assert.equal(loadBest(storage), 0);
  });

  it('spawns a bonus when the timer elapses and expires stale bonuses and particles', () => {
    const game = createGame(360, 520);
    startGame(game);
    game.state.spawnIn = 0;
    game.state.boost = 0.01;
    game.bonuses = [{ x: 5, y: 5, r: 5, type: 'star', color: '#fff', life: 0.01, spin: 0 }];
    game.parts = [{ x: 1, y: 1, vx: 0, vy: 0, life: 0.01, max: 1, color: '#fff', r: 1 }];

    updateGame(game, 0.05, () => 0.5);

    assert.equal(game.bonuses.length, 1);
    assert.notEqual(game.bonuses[0].x, 5);
    assert.equal(game.parts.length, 0);
    assert.ok(game.state.spawnIn > 0);
    assert.ok(game.state.boost <= 0);
  });

  it('leaves the game mode alone when paused from the menu', () => {
    const game = createGame(360, 520);
    assert.equal(togglePause(game), 'menu');
  });
});
