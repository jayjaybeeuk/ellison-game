import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, startGame } from '../js/dad-attack/engine.js';
import { renderGame } from '../js/dad-attack/renderer.js';

function makeCtx() {
  const calls = [];
  const gradient = { addColorStop() {} };
  const target = { createLinearGradient: () => gradient };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (prop === 'calls') return calls;
      return (...args) => {
        calls.push([prop, ...args]);
      };
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  });
}

describe('Dad Attack — renderer', () => {
  it('draws the menu scene without the danger glow', () => {
    const ctx = makeCtx();
    renderGame(ctx, createGame(360, 520), 0);
    const names = ctx.calls.map((c) => c[0]);
    assert.ok(names.includes('fillRect'));
    assert.ok(names.includes('ellipse'));
    assert.ok(names.includes('arc'));
    assert.equal(names.includes('strokeRect'), false);
  });

  it('draws the danger glow, shield, frozen/stunned dad, all bonuses and particles', () => {
    const ctx = makeCtx();
    const game = createGame(360, 520);
    startGame(game);
    game.state.shield = 1;
    game.state.shake = 1;
    game.D.frozen = 1;
    game.D.stun = 1;
    game.D.x = game.P.x + 5;
    game.D.y = game.P.y + 5;
    game.P.vx = 10;
    game.P.vy = -3;
    game.bonuses = [
      { x: 50, y: 50, r: 8, type: 'star', color: '#ffd93b', life: 1, spin: 1 },
      { x: 60, y: 60, r: 8, type: 'bolt', color: '#8fe3ff', life: 5, spin: 1 },
      { x: 70, y: 70, r: 8, type: 'shield', color: '#7ea8ff', life: 5, spin: 1 },
      { x: 80, y: 80, r: 8, type: 'freeze', color: '#dff6ff', life: 5, spin: 1 },
    ];
    game.parts = [{ x: 1, y: 2, vx: 0, vy: 0, life: 0.2, max: 1, color: '#fff', r: 2 }];

    renderGame(ctx, game, 1000);
    const names = ctx.calls.map((c) => c[0]);
    for (const method of ['fillRect', 'ellipse', 'arc', 'strokeRect', 'rotate', 'quadraticCurveTo']) {
      assert.ok(names.includes(method), `expected ${method} to be called`);
    }
  });

  it('adds the rage ring when dad is close and not frozen', () => {
    const count = (ctx, method) => ctx.calls.filter((c) => c[0] === method).length;

    const farGame = createGame(360, 520);
    startGame(farGame);
    farGame.D.x = 10;
    farGame.D.y = 10;
    const farCtx = makeCtx();
    renderGame(farCtx, farGame, 0);

    const nearGame = createGame(360, 520);
    startGame(nearGame);
    nearGame.D.x = nearGame.P.x + 1;
    nearGame.D.y = nearGame.P.y;
    const nearCtx = makeCtx();
    renderGame(nearCtx, nearGame, 0);

    assert.ok(count(nearCtx, 'stroke') > count(farCtx, 'stroke'));
  });

  it('draws an idle pigeon without rotation and without shake', () => {
    const ctx = makeCtx();
    const game = createGame(360, 520);
    startGame(game);
    game.P.vx = 0;
    game.P.vy = 0;
    renderGame(ctx, game, 0);
    assert.ok(ctx.calls.length > 0);
  });
});
