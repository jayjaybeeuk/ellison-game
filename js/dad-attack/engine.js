export const BEST_KEY = 'dadAttackBest';

export const BONUS_TYPES = [
  { k: 'star', color: '#ffd93b' },
  { k: 'bolt', color: '#8fe3ff' },
  { k: 'shield', color: '#7ea8ff' },
  { k: 'freeze', color: '#dff6ff' },
];

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

export function getUnit(W, H) {
  return Math.min(W, H);
}

export function getPlayerRadius(W, H) {
  return clamp(getUnit(W, H) * 0.038, 9, 15);
}

export function getDadRadius(W, H) {
  return getPlayerRadius(W, H) * 1.55;
}

export function getPlayerMaxSpeed(W, H) {
  return getUnit(W, H) * 1.45;
}

export function getDadSpeed(W, H, t) {
  return getUnit(W, H) * (0.2 + t * 0.013);
}

export function loadBest(storage = globalThis.localStorage) {
  try {
    return parseInt(storage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(v, storage = globalThis.localStorage) {
  try {
    storage.setItem(BEST_KEY, String(v));
  } catch {
    // ignore storage errors
  }
}

export function createGame(W = 360, H = 520, best = 0) {
  const game = {
    W,
    H,
    P: { x: 0, y: 0, vx: 0, vy: 0, flap: 0, baseY: 0 },
    D: { x: 0, y: 0, stun: 0, frozen: 0 },
    state: {
      mode: 'menu',
      t: 0,
      score: 0,
      best,
      spawnIn: 1.4,
      boost: 0,
      shield: 0,
      shake: 0,
    },
    bonuses: [],
    parts: [],
    pointer: { x: 0, y: 0, active: false },
  };
  resetActors(game);
  return game;
}

export function resetActors(game) {
  const { W, H } = game;
  game.P = { x: W * 0.5, y: H * 0.72, vx: 0, vy: 0, flap: 0, baseY: H * 0.72 };
  game.D = { x: W * 0.5, y: H * 0.2, stun: 0, frozen: 0 };
  game.pointer = { x: game.P.x, y: game.P.y, active: false };
  game.bonuses = [];
  game.parts = [];
}

export function clampActors(game) {
  const { W, H, P, D, pointer } = game;
  const pr = getPlayerRadius(W, H);
  const dr = getDadRadius(W, H);
  P.x = clamp(P.x, pr, W - pr);
  P.y = clamp(P.y, pr, H - pr);
  D.x = clamp(D.x, dr, W - dr);
  D.y = clamp(D.y, dr, H - dr);
  pointer.x = clamp(pointer.x, pr, W - pr);
  pointer.y = clamp(pointer.y, pr, H - pr);
}

export function startGame(game) {
  game.state = {
    mode: 'play',
    t: 0,
    score: 0,
    best: game.state.best,
    spawnIn: 0.9,
    boost: 0,
    shield: 0,
    shake: 0,
  };
  resetActors(game);
}

export function togglePause(game) {
  if (game.state.mode === 'play') {
    game.state.mode = 'paused';
  } else if (game.state.mode === 'paused') {
    game.state.mode = 'play';
  }
  return game.state.mode;
}

export function burst(game, x, y, color, rng = Math.random) {
  game.parts.push({
    x,
    y,
    vx: (rng() - 0.5) * 220,
    vy: (rng() - 0.5) * 220,
    life: 0.5 + rng() * 0.3,
    max: 0.8,
    color,
    r: 1.6 + rng() * 2.4,
  });
}

export function spawnBonus(game, rng = Math.random) {
  const { W, H, P, D, bonuses } = game;
  const pr = getPlayerRadius(W, H);
  const dr = getDadRadius(W, H);
  const r = pr * 1.1;
  for (let tries = 0; tries < 18; tries++) {
    const x = r + 8 + rng() * (W - 2 * r - 16);
    const y = r + 8 + rng() * (H - 2 * r - 16);
    if (Math.hypot(x - D.x, y - D.y) < dr * 2.2) continue;
    if (Math.hypot(x - P.x, y - P.y) < pr * 2) continue;
    if (bonuses.some((b) => Math.hypot(b.x - x, b.y - y) < b.r * 2.4)) continue;
    const b = BONUS_TYPES[Math.floor(rng() * BONUS_TYPES.length)];
    bonuses.push({ x, y, r, type: b.k, color: b.color, life: 9, spin: rng() * 6.28 });
    return bonuses[bonuses.length - 1];
  }
  return null;
}

export function finishGame(game, storage = globalThis.localStorage, rng = Math.random) {
  const { state, P } = game;
  state.mode = 'over';
  const finalScore = Math.floor(state.score);
  const isNewBest = finalScore > state.best;
  if (isNewBest) {
    state.best = finalScore;
    saveBest(finalScore, storage);
  }
  for (let i = 0; i < 18; i++) {
    burst(game, P.x, P.y, '#ff5a3c', rng);
  }
  return { finalScore, isNewBest, time: state.t, best: state.best };
}

export function updateGame(game, dt, rng = Math.random) {
  const { W, H, P, D, state, bonuses, parts, pointer } = game;
  const pr = getPlayerRadius(W, H);
  const dr = getDadRadius(W, H);

  state.t += dt;
  state.score += dt * 10;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

  /* player steers toward the pointer */
  const dx = pointer.x - P.x;
  const dy = pointer.y - P.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const maxV = getPlayerMaxSpeed(W, H) * (state.boost > 0 ? 1.55 : 1);
  const want = Math.min(dist * 11, maxV);
  const dvx = (dx / dist) * want;
  const dvy = (dy / dist) * want;
  const k = 1 - Math.exp(-16 * dt);
  P.vx += (dvx - P.vx) * k;
  P.vy += (dvy - P.vy) * k;
  P.x += P.vx * dt;
  P.y += P.vy * dt;
  P.x = clamp(P.x, pr, W - pr);
  P.y = clamp(P.y, pr, H - pr);
  P.flap += dt * (6 + Math.hypot(P.vx, P.vy) * 0.02);
  if (state.boost > 0) state.boost -= dt;

  /* dad chases, slowly faster */
  if (D.frozen > 0) D.frozen -= dt;
  if (D.stun > 0) D.stun -= dt;
  else if (D.frozen <= 0) {
    const ax = P.x - D.x;
    const ay = P.y - D.y;
    const ad = Math.hypot(ax, ay) || 0.001;
    const sp = getDadSpeed(W, H, state.t);
    D.x += (ax / ad) * sp * dt;
    D.y += (ay / ad) * sp * dt;
  }
  D.x = clamp(D.x, dr, W - dr);
  D.y = clamp(D.y, dr, H - dr);

  /* bonuses */
  state.spawnIn -= dt;
  if (state.spawnIn <= 0 && bonuses.length < 4) {
    spawnBonus(game, rng);
    state.spawnIn = 1.6 + rng() * 1.5;
  }
  for (let i = bonuses.length - 1; i >= 0; i--) {
    const b = bonuses[i];
    b.life -= dt;
    b.spin += dt * 1.6;
    if (b.life <= 0) {
      bonuses.splice(i, 1);
      continue;
    }
    if (Math.hypot(b.x - P.x, b.y - P.y) < pr + b.r) {
      bonuses.splice(i, 1);
      if (b.type === 'star') {
        state.score += 25;
        burst(game, b.x, b.y, b.color, rng);
      } else if (b.type === 'bolt') {
        state.boost = 1.4;
        burst(game, b.x, b.y, b.color, rng);
      } else if (b.type === 'shield') {
        state.shield = 1;
        burst(game, b.x, b.y, b.color, rng);
      } else {
        D.frozen = 1.6;
        burst(game, b.x, b.y, b.color, rng);
      }
    }
  }

  /* particles */
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    if (p.life <= 0) parts.splice(i, 1);
  }

  /* catch — a frozen or stunned dad cannot grab you */
  if (D.stun <= 0 && D.frozen <= 0 && Math.hypot(D.x - P.x, D.y - P.y) < pr + dr * 0.82) {
    if (state.shield > 0) {
      state.shield = 0;
      D.stun = 1.2;
      state.shake = 1;
      const ax = D.x - P.x;
      const ay = D.y - P.y;
      const ad = Math.hypot(ax, ay) || 1;
      D.x = clamp(D.x + (ax / ad) * dr * 3, dr, W - dr);
      D.y = clamp(D.y + (ay / ad) * dr * 3, dr, H - dr);
      for (let i = 0; i < 12; i++) burst(game, D.x, D.y, '#7ea8ff', rng);
      return { caught: false, shieldBroken: true };
    }
    return { caught: true, shieldBroken: false };
  }

  return { caught: false, shieldBroken: false };
}
