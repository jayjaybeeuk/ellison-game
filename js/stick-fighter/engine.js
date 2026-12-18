export const STORAGE_KEYS = {
  coins: 'bf_coins',
  sword: 'bf_sword',
  axe: 'bf_axe',
  spear: 'bf_spear',
  shield: 'bf_shield',
  loadWeapon: 'bf_load_weapon',
  loadShield: 'bf_load_shield',
};

export const BOT_STATS = {
  easy: { hp: 100, speed: 1.4, dmg: 6, name: 'EASY', reward: 10 },
  medium: { hp: 140, speed: 2.2, dmg: 10, name: 'MEDIUM', reward: 25 },
  boss: { hp: 220, speed: 2.8, dmg: 15, name: 'BOSS', reward: 50 },
  op: { hp: 400, speed: 4.0, dmg: 25, name: 'OP', reward: 100 },
};

export const WEAPONS = {
  none: { range: 100, dmg: 12, icon: '', label: '👊 Fists', cooldown: 1000 },
  sword: { range: 150, dmg: 22, icon: '🗡️', label: '🗡️ Sword', cooldown: 1000 },
  axe: { range: 110, dmg: 35, icon: '🪓', label: '🪓 Axe', cooldown: 1500 },
  spear: { range: 180, dmg: 18, icon: '🦯', label: '🦯 Spear', cooldown: 800 },
};

export const SHOP_PRICES = {
  sword: 100,
  axe: 100,
  spear: 400,
  shield: 120,
};

export const MAPS = ['city', 'desert', 'neon', 'forest'];

export const CHAR_WIDTH = 110;
export const ROUND_TIME = 180;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MOVE_SPEED = 4.6;
export const JUMP_VELOCITY = 18;
export const GRAVITY = 1.2;
export const DASH_DISTANCE = 110;
export const DASH_COOLDOWN = 30;
export const BLOCK_DURATION = 50;
export const KNOCKBACK_DISTANCE = 25;
export const SPEAR_THROW_DMG = 30;
export const SPEAR_THROW_RANGE = 250;
export const SPEAR_THROW_COOLDOWN = 3000;

const OWNED_FLAG = {
  sword: 'ownsSword',
  axe: 'ownsAxe',
  spear: 'ownsSpear',
  shield: 'ownsShield',
};

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function getPlatformBounds(stageWidth, charWidth = CHAR_WIDTH) {
  const w = Math.max(200, stageWidth);
  const left = Math.round(w * 0.06);
  const right = Math.max(left, Math.round(w * 0.94 - charWidth));
  return { minX: left, maxX: right };
}

export function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function createDefaultProgress() {
  return {
    coins: 0,
    ownsSword: false,
    ownsAxe: false,
    ownsSpear: false,
    ownsShield: false,
    loadoutWeapon: 'none',
    loadoutShield: false,
  };
}

export function loadProgress(storage = globalThis.localStorage) {
  const def = createDefaultProgress();
  if (!storage) return def;
  try {
    const rawCoins = parseInt(storage.getItem(STORAGE_KEYS.coins) || '0', 10);
    const coins = Number.isFinite(rawCoins) && rawCoins > 0 ? rawCoins : 0;
    const ownsSword = storage.getItem(STORAGE_KEYS.sword) === 'yes';
    const ownsAxe = storage.getItem(STORAGE_KEYS.axe) === 'yes';
    const ownsSpear = storage.getItem(STORAGE_KEYS.spear) === 'yes';
    const ownsShield = storage.getItem(STORAGE_KEYS.shield) === 'yes';
    const owned = { sword: ownsSword, axe: ownsAxe, spear: ownsSpear };
    const rawWeapon = storage.getItem(STORAGE_KEYS.loadWeapon) || 'none';
    const validWeapon =
      rawWeapon === 'none' || (WEAPONS[rawWeapon] && owned[rawWeapon]) ? rawWeapon : 'none';
    const loadoutShield = storage.getItem(STORAGE_KEYS.loadShield) === 'yes' && ownsShield;
    return {
      coins,
      ownsSword,
      ownsAxe,
      ownsSpear,
      ownsShield,
      loadoutWeapon: validWeapon,
      loadoutShield,
    };
  } catch {
    return def;
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.coins, String(Math.max(0, Math.floor(progress.coins))));
    storage.setItem(STORAGE_KEYS.sword, progress.ownsSword ? 'yes' : 'no');
    storage.setItem(STORAGE_KEYS.axe, progress.ownsAxe ? 'yes' : 'no');
    storage.setItem(STORAGE_KEYS.spear, progress.ownsSpear ? 'yes' : 'no');
    storage.setItem(STORAGE_KEYS.shield, progress.ownsShield ? 'yes' : 'no');
    storage.setItem(STORAGE_KEYS.loadWeapon, progress.loadoutWeapon);
    storage.setItem(STORAGE_KEYS.loadShield, progress.loadoutShield ? 'yes' : 'no');
  } catch {
    // ignore storage errors
  }
}

export function buyShopItem(progress, item) {
  const price = SHOP_PRICES[item];
  const flag = OWNED_FLAG[item];
  if (!price || !flag) return { ok: false, reason: 'unknown_item' };
  if (progress[flag]) return { ok: false, reason: 'already_owned' };
  if (progress.coins < price) return { ok: false, reason: 'not_enough_coins' };

  progress.coins -= price;
  progress[flag] = true;
  return { ok: true, item, price };
}

export function equipWeapon(progress, weapon) {
  if (!WEAPONS[weapon]) return { ok: false, reason: 'unknown_weapon' };
  const flag = OWNED_FLAG[weapon];
  if (flag && !progress[flag]) {
    const name = weapon.charAt(0).toUpperCase() + weapon.slice(1);
    const suffix = weapon === 'spear' ? ` ${SHOP_PRICES.spear}` : '';
    return { ok: false, reason: 'not_owned', message: `Buy ${name}${suffix} first!` };
  }
  progress.loadoutWeapon = weapon;
  return { ok: true, weapon };
}

export function toggleShieldLoadout(progress) {
  if (!progress.ownsShield) {
    return { ok: false, reason: 'not_owned', message: 'Buy Shield 120 first!' };
  }
  progress.loadoutShield = !progress.loadoutShield;
  return { ok: true, shield: progress.loadoutShield };
}

export function createMatch(
  stageWidth = 390,
  botType = 'easy',
  progress = createDefaultProgress(),
  mode = 'bot',
  map = 'city',
) {
  const chosenBot = BOT_STATS[botType] ? botType : 'easy';
  const stats = BOT_STATS[chosenBot];
  const chosenMode = mode === '1v1' ? '1v1' : 'bot';
  const chosenMap = MAPS.includes(map) ? map : 'city';
  const { minX, maxX } = getPlatformBounds(stageWidth);
  const span = maxX - minX;
  const maxHealth = chosenMode === '1v1' ? PLAYER_MAX_HP : stats.hp;
  return {
    stageWidth,
    botType: chosenBot,
    mode: chosenMode,
    map: chosenMap,
    equipped: WEAPONS[progress.loadoutWeapon] ? progress.loadoutWeapon : 'none',
    shieldOn: Boolean(progress.loadoutShield),
    isBlocking: false,
    blockTimer: 0,
    lastAttack: -Infinity,
    lastThrow: -Infinity,
    px: clamp(Math.round(minX + span * 0.2), minX, maxX),
    py: 0,
    vy: 0,
    bx: clamp(Math.round(minX + span * 0.76), minX, maxX),
    pHealth: PLAYER_MAX_HP,
    bHealth: maxHealth,
    bMaxHealth: maxHealth,
    time: ROUND_TIME,
    playing: false,
    facing: 1,
    dashCD: 0,
    moveInput: 0,
    result: null,
  };
}

export function resizeMatch(match, stageWidth) {
  match.stageWidth = Math.max(200, stageWidth);
  const { minX, maxX } = getPlatformBounds(match.stageWidth);
  match.px = clamp(match.px, minX, maxX);
  match.bx = clamp(match.bx, minX, maxX);
}

export function startMatch(match, stageWidth, botType, progress, mode = 'bot', map = 'city') {
  const next = createMatch(stageWidth, botType, progress, mode, map);
  Object.assign(match, next, { playing: true });
  return match;
}

export function triggerJump(match) {
  if (!match.playing || match.py !== 0 || match.vy > 0) return false;
  match.vy = JUMP_VELOCITY;
  return true;
}

export function triggerDash(match) {
  if (!match.playing || match.dashCD > 0) return false;
  const { minX, maxX } = getPlatformBounds(match.stageWidth);
  match.dashCD = DASH_COOLDOWN;
  match.px = clamp(match.px + match.facing * DASH_DISTANCE, minX, maxX);
  return true;
}

export function triggerBlock(match) {
  if (!match.playing || !match.shieldOn) return false;
  match.isBlocking = true;
  match.blockTimer = BLOCK_DURATION;
  return true;
}

export function finishMatch(match, won, progress) {
  if (!match.playing && match.result) return match.result;
  match.playing = false;
  const stats = BOT_STATS[match.botType];
  const reward = won && match.mode !== '1v1' ? stats.reward : 0;
  if (won && reward > 0 && progress) {
    progress.coins += reward;
  }
  match.result = { won, reward };
  return match.result;
}

export function triggerAttack(match, progress, now = Date.now()) {
  if (!match.playing) return { attacked: false, hit: false };
  const weapon = WEAPONS[match.equipped] || WEAPONS.none;
  if (now - match.lastAttack < weapon.cooldown) return { attacked: false, hit: false };
  match.lastAttack = now;

  const anim =
    match.equipped === 'sword'
      ? 'swordSlash'
      : match.equipped === 'axe'
        ? 'axeChop'
        : match.equipped === 'spear'
          ? 'spearThrust'
          : 'punch';
  const fx = match.equipped === 'sword' ? '💨' : '💥';

  const dist = match.bx - match.px;
  let hit = false;
  if (Math.abs(dist) < weapon.range) {
    hit = true;
    const pushDir = dist === 0 ? match.facing : Math.sign(dist);
    match.facing = pushDir;
    match.bHealth = Math.max(0, match.bHealth - weapon.dmg);
    const { minX, maxX } = getPlatformBounds(match.stageWidth);
    match.bx = clamp(match.bx + pushDir * KNOCKBACK_DISTANCE, minX, maxX);
    if (match.bHealth <= 0) {
      finishMatch(match, true, progress);
    }
  }
  return { attacked: true, hit, anim, fx, ended: match.result };
}

export function triggerThrow(match, progress, now = Date.now()) {
  if (!match.playing || match.equipped !== 'spear') return { thrown: false, hit: false };
  if (now - match.lastThrow < SPEAR_THROW_COOLDOWN) return { thrown: false, hit: false };
  match.lastThrow = now;

  const dist = match.bx - match.px;
  let hit = false;
  if (Math.abs(dist) <= SPEAR_THROW_RANGE) {
    hit = true;
    match.facing = dist === 0 ? match.facing : Math.sign(dist);
    match.bHealth = Math.max(0, match.bHealth - SPEAR_THROW_DMG);
    if (match.bHealth <= 0) {
      finishMatch(match, true, progress);
    }
  }
  return { thrown: true, hit, dmg: SPEAR_THROW_DMG, ended: match.result };
}

export function tickTimer(match, progress) {
  if (!match.playing) return null;
  match.time = Math.max(0, match.time - 1);
  if (match.time <= 0) {
    return finishMatch(match, match.pHealth > match.bHealth, progress);
  }
  return null;
}

export function stepMatch(match, progress, rng = Math.random) {
  if (!match.playing) return { playerHit: false, blocked: false, ended: match.result };

  const stats = BOT_STATS[match.botType];
  const { minX, maxX } = getPlatformBounds(match.stageWidth);

  if (match.moveInput !== 0) {
    const dir = clamp(match.moveInput, -1, 1);
    match.px = clamp(match.px + dir * PLAYER_MOVE_SPEED, minX, maxX);
    match.facing = dir > 0 ? 1 : -1;
  }

  match.vy -= GRAVITY;
  match.py += match.vy;
  if (match.py <= 0) {
    match.py = 0;
    match.vy = 0;
  }

  if (match.isBlocking) {
    match.blockTimer--;
    if (match.blockTimer <= 0) {
      match.isBlocking = false;
      match.blockTimer = 0;
    }
  }

  let playerHit = false;
  let blocked = false;
  let message = '';

  if (match.mode !== '1v1') {
    const dist = match.bx - match.px;
    if (Math.abs(dist) > 75) {
      match.bx = clamp(match.bx - Math.sign(dist) * stats.speed, minX, maxX);
    } else if (rng() < 0.015) {
      if (match.isBlocking && match.shieldOn) {
        const raw = stats.dmg;
        const taken = Math.ceil(raw / 4);
        match.pHealth = Math.max(0, match.pHealth - taken);
        blocked = true;
        message = `🛡️ BLOCKED! ${raw} → ${taken} - Blocked 3/4!`;
      } else {
        match.pHealth = Math.max(0, match.pHealth - stats.dmg);
        playerHit = true;
      }
    }
  }

  if (match.dashCD > 0) match.dashCD--;

  if (match.pHealth <= 0) {
    finishMatch(match, false, progress);
  } else if (match.bHealth <= 0) {
    finishMatch(match, true, progress);
  }

  return { playerHit, blocked, message, ended: match.result };
}
