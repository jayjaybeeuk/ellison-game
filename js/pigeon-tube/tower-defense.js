import { TD_TOWERS } from './data.js';

export function tdWaveClearBonus(w) {
  return Math.min(100 * w + Math.floor(50 * Math.sqrt(w) * 100), 50000);
}

export function tdKillBonus(w, isBoss) {
  let x = 20 + w * 2;
  if (isBoss) x += 2000;
  return x;
}

export function tdEnemyHP(w) {
  const m = w > 500 ? 1.01 : w > 200 ? 1.02 : 1.08;
  return Math.floor((20 + w * 15) * Math.pow(m, w));
}

export function placeOrUpgradeTower(TD, S, tileIndex) {
  if (TD.towers[tileIndex]) {
    const tw = TD.towers[tileIndex];
    if (!tw || !TD_TOWERS[tw.type]) return { ok: false, message: null };
    if (tw.level >= 5) return { ok: false, message: 'MAX LEVEL!' };
    const cost = TD_TOWERS[tw.type].cost * (tw.level + 1);
    if (S.coins < cost) return { ok: false, message: 'Need ' + cost.toLocaleString() + '!' };
    S.coins -= cost;
    tw.level++;
    return { ok: true, action: 'upgrade', message: 'Lv.' + tw.level + '!' };
  }
  if (!TD.selected) return { ok: false, message: 'Pick a tower first!' };
  if (TD.path.includes(tileIndex)) return { ok: false, message: 'Cannot build on path!' };
  const t = TD_TOWERS[TD.selected];
  if (!t) return { ok: false, message: null };
  if (S.coins < t.cost) return { ok: false, message: 'Need ' + t.cost.toLocaleString() + ' coins!' };
  S.coins -= t.cost;
  TD.towers[tileIndex] = { type: TD.selected, level: 1 };
  return { ok: true, action: 'place', message: t.name + ' placed!' };
}

export function createWaveEnemies(wave, path) {
  const isBoss = wave % 10 === 0;
  const isPigeon = wave === 750 || wave % 750 === 0;
  const count = 3 + wave * 2;
  const hp = tdEnemyHP(wave);
  const enemies = [];
  for (let k = 0; k < count; k++) {
    const b = wave % 10 === 0;
    const pg = isPigeon && k === 0;
    const enemyHp = pg ? hp * 500 : b ? hp * 10 : hp;
    enemies.push({
      step: -k,
      pos: path[0],
      hp: enemyHp,
      max: enemyHp,
      isBoss: b || pg,
      isPigeon: pg,
    });
  }
  return { enemies, isBoss, isPigeon };
}

export function stepTowerDefense(TD, S, coinMult = 1) {
  const result = {
    waveCleared: false,
    clearedWave: 0,
    bonus: 0,
    gameOver: false,
    gameOverWave: 0,
    bossChests: [],
    pigeonDefeated: false,
    achievements: [],
  };

  if (!TD.playing) return result;

  if (!TD.enemies.length) {
    TD.playing = false;
    const cleared = TD.wave;
    let bonus = tdWaveClearBonus(TD.wave);
    if (S.prestigeItems?.doubleCoins) bonus *= 2;
    bonus *= coinMult;
    S.coins += bonus;
    TD.wave++;
    if (TD.wave === 100) result.achievements.push('Wave 100!');
    if (TD.wave === 500) result.achievements.push('Wave 500!');
    result.waveCleared = true;
    result.clearedWave = cleared;
    result.bonus = bonus;
    return result;
  }

  TD.enemies.forEach((e) => {
    e.step++;
    if (e.step >= 0 && e.step < TD.path.length) e.pos = TD.path[e.step];
    if (e.step >= TD.path.length) e.pos = 999;
  });

  Object.keys(TD.towers).forEach((k) => {
    const tw = TD.towers[k];
    const info = TD_TOWERS[tw.type];
    if (!info) return;
    const idx = parseInt(k, 10);
    const r = Math.floor(idx / 7);
    const c = idx % 7;
    const tgt = TD.enemies.find((e) => {
      if (e.step < 0 || e.step >= TD.path.length) return false;
      const tile = TD.path[e.step];
      const er = Math.floor(tile / 7);
      const ec = tile % 7;
      return Math.abs(er - r) + Math.abs(ec - c) <= info.range;
    });
    if (tgt) {
      let dmg = info.dmg * tw.level;
      if (info.fire) dmg *= 2;
      if (TD.raining) dmg *= 1.5;
      tgt.hp -= dmg;
    }
  });

  const dead = TD.enemies.filter((e) => e.hp <= 0);
  dead.forEach((t) => {
    TD.kills++;
    S.coins += tdKillBonus(TD.wave, t.isBoss) * coinMult;
    if (t.isBoss) result.bossChests.push(t.isPigeon);
    if (t.isPigeon) {
      TD.gems += 10;
      result.pigeonDefeated = true;
      result.achievements.push('Pigeon Slayer!');
    }
  });
  TD.enemies = TD.enemies.filter((e) => e.hp > 0);

  const reached = TD.enemies.filter((e) => e.step >= TD.path.length);
  if (reached.length) {
    reached.forEach((r) => {
      TD.lives -= r.isPigeon ? 5 : 1;
    });
    TD.enemies = TD.enemies.filter((e) => !reached.includes(e));
    if (TD.lives <= 0) {
      TD.playing = false;
      result.gameOver = true;
      result.gameOverWave = TD.wave;
      TD.lives = 10;
      TD.wave = 1;
      return result;
    }
  }

  if (TD.enemies.length === 0) {
    TD.playing = false;
    TD.raining = false;
    const cleared = TD.wave;
    let bonus = tdWaveClearBonus(TD.wave);
    if (S.prestigeItems?.doubleCoins) bonus *= 2;
    bonus *= coinMult;
    S.coins += bonus;
    TD.wave++;
    if (TD.wave === 100) result.achievements.push('Wave 100!');
    if (TD.wave === 500) result.achievements.push('Wave 500!');
    result.waveCleared = true;
    result.clearedWave = cleared;
    result.bonus = bonus;
  }

  return result;
}
