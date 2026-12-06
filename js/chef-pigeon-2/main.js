import { PLAYTIME_REWARDS } from './data.js';
import { createDefaultSave, loadSave, saveGameData, formatPlaytime, formatPlaytimeShort } from './storage.js';
import {
  getUnlockedCount,
  getOriginalCount,
  isStage2Unlocked,
  unlockCollectionItem,
  claimDailyReward,
  claimPlaytimeReward,
  rollSpawnItem,
  applyMagnetStep,
  checkBossTrigger,
  resolveItemCatch,
} from './logic.js';
import {
  initSound,
  playCatch,
  playShield,
  playMagnet,
  playRainbow,
  playElemental,
  playFlavoured,
  playKing,
  playBossHit,
  playWin,
  playGameOver,
  playEvilLaugh,
  playPage,
  playUnlock,
  SOUND_EFFECTS,
} from './audio.js';
import {
  updateStage2UI,
  updateBestDisplay,
  renderRewards,
  renderIndex,
  renderLorePages,
  updateHud,
  gameScale,
  updateFsUi,
  fitStage,
} from './ui.js';

let save = loadSave();
let sessionPlaySeconds = 0;
let lastUnlockedId = null;

const run = {
  x: 140,
  score: 0,
  health: 100,
  level: 1,
  playing: false,
  bossHP: 0,
  shieldUntil: 0,
  magnetUntil: 0,
  isStage2: false,
};

let shieldTimer = null;
let magnetTimer = null;
let bossWarnTimer = null;
let holdDir = 0;
let holdTimer = null;
let isDragging = false;

const game = document.getElementById('game');
const player = document.getElementById('player');
const boss = document.getElementById('boss');

function persist() {
  saveGameData(save);
}

function refreshAllViews() {
  renderIndex(save, lastUnlockedId);
  renderLorePages(save);
  updateBestDisplay(save, sessionPlaySeconds);
  renderRewards(save);
}

function checkBest(newScore) {
  if (newScore > save.best) {
    save.best = newScore;
    persist();
    updateBestDisplay(save, sessionPlaySeconds);
    return true;
  }
  return false;
}

function hasShield() {
  return Date.now() < run.shieldUntil;
}

function hasMagnet() {
  return Date.now() < run.magnetUntil;
}

function updatePlayerLook() {
  if (run.isStage2) {
    if (hasShield() && hasMagnet()) player.textContent = '🔥🛡️🧲🐦‍⬛';
    else if (hasShield()) player.textContent = '🔥🛡️🐦‍⬛';
    else if (hasMagnet()) player.textContent = '🔥🧲🐦‍⬛';
    else player.textContent = '🔥🐦‍⬛';
  } else {
    if (hasShield() && hasMagnet()) player.textContent = '🛡️🧲🐦‍⬛';
    else if (hasShield()) player.textContent = '🛡️🐦‍⬛';
    else if (hasMagnet()) player.textContent = '🧲🐦‍⬛';
    else player.textContent = '🐦‍⬛';
  }
  player.style.filter = hasMagnet()
    ? 'drop-shadow(0 0 12px #ff4081)'
    : hasShield()
      ? 'drop-shadow(0 0 10px cyan)'
      : '';
}

function unlock(id) {
  const { isNew, item, kingUnlocked } = unlockCollectionItem(save, id);
  persist();
  updateBestDisplay(save, sessionPlaySeconds);
  if (isNew && item) {
    lastUnlockedId = id;
    if (item.elemental) playElemental();
    else if (item.flavoured) playFlavoured();
    else playUnlock();
    const box = document.getElementById('newUnlock');
    document.getElementById('newUnlockText').textContent =
      item.emoji + ' ' + item.name + ' UNLOCKED! ' + getUnlockedCount(save.collection) + '/47 - SAVED! 💾';
    box.style.display = 'block';
    setTimeout(() => {
      box.style.display = 'none';
    }, 2500);
    if (id === 'rainbow') {
      document.getElementById('msg').textContent = '🌈 SECRET PAGE UNLOCKED IN LORE BOOK!!!';
    }
  }
  if (kingUnlocked) {
    playKing();
    playUnlock();
    alert(
      '👑🔥 ELEMENTAL KING PIGEON UNLOCKED!!!\n\nYou caught ALL 16 Elementals!\nElemental Gary + Elemental Kevin + ALL elements FUSED!\nCheck Lore Book for Secret Page 5!\n+2000 Bonus!',
    );
    persist();
    updateStage2UI(save);
  }
  renderIndex(save, lastUnlockedId);
  renderLorePages(save);
}

function resetSave() {
  if (
    confirm(
      'Are you sure? This will delete Collection + Best + Daily + Playtime + King + Stage 2 + Flavoured!',
    )
  ) {
    save = createDefaultSave();
    sessionPlaySeconds = 0;
    lastUnlockedId = null;
    persist();
    refreshAllViews();
    updateStage2UI(save);
    document.getElementById('msg').textContent = 'Save reset! Start fresh!';
    alert('Save reset!');
  }
}

function claimDaily() {
  const today = new Date().toDateString();
  const res = claimDailyReward(save, today);
  if (res.alreadyClaimed) {
    alert('Already claimed today! Come back tomorrow!');
    return;
  }
  if (res.completed) {
    alert('🌈 You have already finished all 30 daily rewards! Rainbow Gary is yours forever!');
    return;
  }
  if (res.unlockedRainbowGary) {
    playRainbow();
    playUnlock();
    alert(
      '🌈🍞 RAINBOW GARY UNLOCKED!!!\n\nYou did 30 DAYS! LEGEND!\nCheck the Lore Book for his SECRET PAGE!\n+1000 Bonus!',
    );
    if (res.unlockedDoubleRainbow) {
      alert('🌈🌈 DOUBLE RAINBOW UNLOCKED!!! You have BOTH Rainbow Gary + Rainbow Kevin! Check Lore Book!');
    }
  } else {
    playUnlock();
    alert('🎁 Day ' + res.nextDay + ' Claimed!\n' + res.reward.emoji + ' ' + res.reward.title + '\n' + res.reward.desc);
  }
  persist();
  refreshAllViews();
}

function claimPlaytime(mins) {
  const res = claimPlaytimeReward(save, mins);
  if (!res.claimed) {
    alert('Not ready yet! Keep playing!');
    return;
  }
  if (res.unlockedRainbowKevin) {
    playRainbow();
    playUnlock();
    alert(
      '🌈🥖 RAINBOW KEVIN UNLOCKED!!!\n\nYou played for 1 HOUR TOTAL! LEGEND!\nCheck the Lore Book for his SECRET PAGE!\n+1000 Bonus!',
    );
    if (res.unlockedDoubleRainbow) {
      alert('🌈🌈 DOUBLE RAINBOW UNLOCKED!!! You have BOTH! Check Lore Book!');
    }
  } else {
    playUnlock();
    alert('⏰ Playtime Reward Claimed!\n' + res.reward.emoji + ' ' + res.reward.title + '\n' + res.reward.desc);
  }
  persist();
  refreshAllViews();
}

function checkPlaytimeAuto() {
  PLAYTIME_REWARDS.forEach((r) => {
    if (save.totalPlaySeconds >= r.mins * 60 && !save.claimedPlaytime.includes(r.mins)) {
      if (r.mins === 60 && !save.rainbowKevin) {
        document.getElementById('msg').textContent = '🌈🥖 RAINBOW KEVIN READY! Go to Rewards to claim!';
      }
    }
  });
}

/* ===== TOUCH & KEYBOARD CONTROLS ===== */
function moveHold() {
  if (holdDir !== 0) {
    run.x = Math.max(0, Math.min(295, run.x + holdDir * 18));
    player.style.left = run.x + 'px';
  }
}

function startHold(dir) {
  initSound();
  holdDir = dir;
  if (holdTimer) clearInterval(holdTimer);
  moveHold();
  holdTimer = setInterval(moveHold, 80);
}

function stopHold() {
  holdDir = 0;
  if (holdTimer) {
    clearInterval(holdTimer);
    holdTimer = null;
  }
}

function hitBoss() {
  initSound();
  if (run.bossHP > 0) {
    run.bossHP--;
    playBossHit();
    checkBoss();
  }
}

/* ===== FULL SCREEN ===== */
function toggleFullscreen(ev) {
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  initSound();
  const on = document.body.classList.toggle('fs');
  document.documentElement.style.overflow = on ? 'hidden' : '';
  updateFsUi();
  fitStage();
  updateHud(run);
  try {
    if (on) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      else if (document.documentElement.webkitRequestFullscreen) document.documentElement.webkitRequestFullscreen();
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  } catch {
    // ignore fullscreen errors
  }
}

function syncFsFromBrowser() {
  const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (!active && document.body.classList.contains('fs')) {
    document.body.classList.remove('fs');
    document.documentElement.style.overflow = '';
    updateFsUi();
    fitStage();
  }
}

document.addEventListener('fullscreenchange', syncFsFromBrowser);
document.addEventListener('webkitfullscreenchange', syncFsFromBrowser);
window.addEventListener('resize', () => {
  if (document.body.classList.contains('fs')) fitStage();
});
window.addEventListener('orientationchange', () =>
  setTimeout(() => {
    if (document.body.classList.contains('fs')) fitStage();
  }, 200),
);

game.addEventListener(
  'touchstart',
  (e) => {
    initSound();
    isDragging = true;
    const r = game.getBoundingClientRect();
    const t = e.touches[0];
    run.x = Math.max(0, Math.min(295, (t.clientX - r.left) / gameScale(game) - 25));
    player.style.left = run.x + 'px';
    if (run.bossHP > 0) {
      run.bossHP--;
      playBossHit();
      checkBoss();
    }
    if (e.target.closest('.overlay') || e.target.closest('#fsBtn')) {
      isDragging = false;
      return;
    }
    e.preventDefault();
  },
  { passive: false },
);

game.addEventListener(
  'touchmove',
  (e) => {
    if (!isDragging) return;
    const r = game.getBoundingClientRect();
    const t = e.touches[0];
    run.x = Math.max(0, Math.min(295, (t.clientX - r.left) / gameScale(game) - 25));
    player.style.left = run.x + 'px';
    e.preventDefault();
  },
  { passive: false },
);

game.addEventListener('touchend', () => {
  isDragging = false;
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') run.x = Math.max(0, run.x - 25);
  if (e.key === 'ArrowRight') run.x = Math.min(295, run.x + 25);
  player.style.left = run.x + 'px';
  if (run.bossHP > 0 && e.key === ' ') {
    run.bossHP--;
    playBossHit();
    checkBoss();
  }
});

game.addEventListener('click', (e) => {
  if (e.target.closest('.overlay') || e.target.closest('#fsBtn')) return;
  const r = game.getBoundingClientRect();
  run.x = (e.clientX - r.left) / gameScale(game) - 25;
  player.style.left = run.x + 'px';
  if (run.bossHP > 0) {
    run.bossHP--;
    playBossHit();
    checkBoss();
  }
});

/* ===== OVERLAYS & NAVIGATION ===== */
function hideAllOverlays() {
  ['story', 'rules', 'lorebook', 'index', 'rewards', 'stage2Intro', 'gameover', 'win', 'win2'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function showStage2Intro() {
  playPage();
  hideAllOverlays();
  document.getElementById('stage2Intro').style.display = 'block';
}
function hideStage2Intro() {
  playPage();
  document.getElementById('stage2Intro').style.display = 'none';
  document.getElementById('story').style.display = 'block';
}
function showRewards() {
  playPage();
  renderRewards(save);
  hideAllOverlays();
  document.getElementById('rewards').style.display = 'block';
}
function showRewardsPlaytime() {
  showRewards();
  document.getElementById('rewards').scrollTop = 400;
}
function hideRewards() {
  playPage();
  document.getElementById('rewards').style.display = 'none';
  document.getElementById('story').style.display = 'block';
}
function showRules() {
  playPage();
  hideAllOverlays();
  document.getElementById('rules').style.display = 'block';
}
function hideRules() {
  playPage();
  document.getElementById('rules').style.display = 'none';
  document.getElementById('story').style.display = 'block';
}
function showLore() {
  playPage();
  renderLorePages(save);
  hideAllOverlays();
  document.getElementById('lorebook').style.display = 'block';
}
function hideLore() {
  playPage();
  document.getElementById('lorebook').style.display = 'none';
  document.getElementById('story').style.display = 'block';
}
function showIndex() {
  playPage();
  renderIndex(save, lastUnlockedId);
  hideAllOverlays();
  document.getElementById('index').style.display = 'block';
}
function hideIndex() {
  playPage();
  document.getElementById('index').style.display = 'none';
  document.getElementById('story').style.display = 'block';
}

/* ===== POWER-UPS ===== */
function activateShield() {
  run.shieldUntil = Date.now() + 5000;
  playShield();
  updatePlayerLook();
  document.getElementById('msg').textContent = '🛡️ SHIELD ON! Safe for 5 seconds!';
  clearInterval(shieldTimer);
  let left = 5;
  document.getElementById('shieldBar').textContent = '🛡️ SHIELD: ' + left + 's';
  shieldTimer = setInterval(() => {
    left--;
    if (left <= 0 || !hasShield()) {
      clearInterval(shieldTimer);
      document.getElementById('shieldBar').textContent = '';
      updatePlayerLook();
      if (run.playing) document.getElementById('msg').textContent = 'Shield off! Watch out!';
    } else {
      document.getElementById('shieldBar').textContent = '🛡️ SHIELD: ' + left + 's';
    }
  }, 1000);
}

function activateMagnet() {
  run.magnetUntil = Date.now() + 5000;
  playMagnet();
  updatePlayerLook();
  document.getElementById('msg').textContent = '🧲 MAGNET ON! Food flies to you for 5 seconds!';
  clearInterval(magnetTimer);
  let left = 5;
  document.getElementById('magnetBar').textContent = '🧲 MAGNET: ' + left + 's';
  magnetTimer = setInterval(() => {
    left--;
    if (left <= 0 || !hasMagnet()) {
      clearInterval(magnetTimer);
      document.getElementById('magnetBar').textContent = '';
      updatePlayerLook();
      if (run.playing) document.getElementById('msg').textContent = 'Magnet off!';
    } else {
      document.getElementById('magnetBar').textContent = '🧲 MAGNET: ' + left + 's';
    }
  }, 1000);
}

/* ===== BOSS & GAME LOOP ===== */
function cancelBossWarn() {
  if (bossWarnTimer) {
    clearTimeout(bossWarnTimer);
    bossWarnTimer = null;
  }
  const w = document.getElementById('bossWarn');
  if (w) w.style.display = 'none';
}

function bossIncoming(hp, icon, text) {
  cancelBossWarn();
  const w = document.getElementById('bossWarn');
  if (w) w.style.display = 'block';
  document.getElementById('msg').textContent = '⚠️ BOSS INCOMING! Get ready!';
  bossWarnTimer = setTimeout(() => {
    bossWarnTimer = null;
    const w2 = document.getElementById('bossWarn');
    if (w2) w2.style.display = 'none';
    if (!run.playing) return;
    run.bossHP = hp;
    boss.textContent = icon;
    boss.style.display = 'block';
    document.getElementById('msg').textContent = text;
  }, 2000);
}

function showGameOver(reason) {
  run.playing = false;
  playGameOver();
  playEvilLaugh();
  cancelBossWarn();
  boss.style.display = 'none';
  game.classList.remove('stage2');
  const isNewBest = checkBest(run.score);
  document.getElementById('gameoverReason').textContent = (run.isStage2 ? 'STAGE 2 - ' : 'STAGE 1 - ') + reason;
  document.getElementById('gameoverScore').textContent = run.score;
  document.getElementById('gameoverHealth').textContent = Math.max(0, run.health);
  document.getElementById('gameoverBest').textContent = save.best;
  document.getElementById('gameoverPlaytime').textContent = formatPlaytime(save.totalPlaySeconds);
  document.getElementById('newBestOver').textContent = isNewBest ? '🎉 NEW BEST!' : '';
  document.getElementById('gameover').style.display = 'block';
  document.getElementById('msg').textContent = '💀 GAME OVER! Evil Pigeon is dancing!';
}

function checkBoss() {
  if (run.bossHP <= 0) {
    if (run.isStage2) {
      run.score += 5000;
      updateHud(run);
      run.playing = false;
      playWin();
      playKing();
      save.stage2Beaten = true;
      save.stage2Champion = true;
      const isNewBest = checkBest(run.score);
      document.getElementById('finalScore2').textContent = run.score;
      document.getElementById('win2Best').textContent = save.best;
      document.getElementById('newBestWin2').textContent = isNewBest ? '🎉 NEW BEST! +5000!' : '';
      boss.style.display = 'none';
      game.classList.remove('stage2');
      document.getElementById('win2').style.display = 'block';
      document.getElementById('msg').textContent = '🏆 STAGE 2 CHAMPION!!!';
      persist();
      renderLorePages(save);
      updateBestDisplay(save, sessionPlaySeconds);
    } else {
      run.score += 100;
      updateHud(run);
      run.playing = false;
      playWin();
      const isNewBest = checkBest(run.score);
      document.getElementById('finalScore').textContent = run.score;
      document.getElementById('winBest').textContent = save.best;
      document.getElementById('winPlaytime').textContent = formatPlaytime(sessionPlaySeconds);
      document.getElementById('newBestWin').textContent = isNewBest ? '🎉 NEW BEST!' : '';
      boss.style.display = 'none';
      document.getElementById('win').style.display = 'block';
      document.getElementById('msg').textContent = 'YOU WIN! 🏆';
    }
  } else {
    document.getElementById('msg').textContent =
      (run.isStage2 ? '😈👑 DARK KING HP: ' : 'Boss HP: ') + run.bossHP + ' - Keep tapping!';
  }
}

function start() {
  run.score = 0;
  run.health = 100;
  run.level = 1;
  run.playing = true;
  run.bossHP = 0;
  run.shieldUntil = 0;
  run.magnetUntil = 0;
  sessionPlaySeconds = 0;
  run.isStage2 = false;
  game.classList.remove('stage2');
  cancelBossWarn();
  if (save.pendingBonus > 0) {
    run.score += save.pendingBonus;
    document.getElementById('msg').textContent = '🎁 Daily + Playtime Bonus! +' + save.pendingBonus + ' Points!';
    save.pendingBonus = 0;
    persist();
  } else {
    document.getElementById('msg').textContent = 'Stage 1! Get to 500! GO!';
  }
  updateHud(run);
  updatePlayerLook();
  spawn();
}

function startStage2Game() {
  run.isStage2 = true;
  game.classList.add('stage2');
  run.score = 0;
  run.health = 80;
  run.level = 2;
  run.playing = true;
  run.bossHP = 0;
  run.shieldUntil = 0;
  run.magnetUntil = 0;
  sessionPlaySeconds = 0;
  cancelBossWarn();
  if (save.pendingBonus > 0) {
    run.score += save.pendingBonus;
    document.getElementById('msg').textContent = '🎁 Bonus! +' + save.pendingBonus + ' Points!';
    save.pendingBonus = 0;
    persist();
  } else {
    document.getElementById('msg').textContent =
      '🔥 STAGE 2! ELEMENTAL STORM! Get to 1000! GO! Flavoured Breads help!';
  }
  updateHud(run);
  updatePlayerLook();
  spawn();
}

function startGame() {
  initSound();
  playCatch();
  hideAllOverlays();
  run.isStage2 = false;
  game.classList.remove('stage2');
  start();
}

function startStage2() {
  if (!isStage2Unlocked(save.collection)) {
    alert('Stage 2 locked! Catch ALL 41 original first! You have ' + getOriginalCount(save.collection) + '/41');
    return;
  }
  initSound();
  playKing();
  hideAllOverlays();
  startStage2Game();
}

function retryGame() {
  hideAllOverlays();
  if (run.isStage2) startStage2Game();
  else start();
}

function backToMenu() {
  hideAllOverlays();
  document.getElementById('story').style.display = 'block';
  run.playing = false;
  cancelBossWarn();
  boss.style.display = 'none';
  run.isStage2 = false;
  game.classList.remove('stage2');
  run.score = 0;
  run.health = 100;
  run.level = 1;
  updateHud(run);
  updateBestDisplay(save, sessionPlaySeconds);
  document.getElementById('msg').textContent = 'Gary: "Let\'s bake!" Kevin: "Wheee!"';
}

function spawn() {
  if (!run.playing) return;
  const trigger = checkBossTrigger(run);
  if (trigger) {
    run.level = trigger.nextLevel;
    updateHud(run);
    bossIncoming(trigger.hp, trigger.icon, trigger.text);
  }

  const item = rollSpawnItem(run.isStage2);
  const el = document.createElement('div');
  el.className = item.cssClasses.join(' ');
  el.textContent = item.emoji;

  let ix = Math.random() * 300;
  el.style.left = ix + 'px';
  el.style.top = '0px';
  game.appendChild(el);

  let y = 0;
  const speed = run.isStage2 ? 8 + run.level * 1.5 : 4 + run.level * 1.5;
  const fall = setInterval(() => {
    y += speed;
    if (hasMagnet()) {
      ix = applyMagnetStep(ix, run.x, item.type);
    }
    el.style.left = ix + 'px';
    el.style.top = y + 'px';

    if (y > 430 && Math.abs(ix - run.x) < 45) {
      const outcome = resolveItemCatch(run, item, hasShield());
      if (outcome.sound && SOUND_EFFECTS[outcome.sound]) SOUND_EFFECTS[outcome.sound]();
      if (outcome.activateShield) activateShield();
      if (outcome.activateMagnet) activateMagnet();
      if (outcome.message) document.getElementById('msg').textContent = outcome.message;
      if (outcome.unlockId) unlock(outcome.unlockId);
      updateHud(run);
      clearInterval(fall);
      el.remove();
      if (outcome.gameOverReason) {
        showGameOver(outcome.gameOverReason);
      }
      return;
    }
    if (y > 480) {
      clearInterval(fall);
      el.remove();
    }
  }, 30);

  setTimeout(spawn, run.isStage2 ? 450 : 650);
}

setInterval(() => {
  if (run.playing) {
    sessionPlaySeconds++;
    save.totalPlaySeconds++;
    if (save.totalPlaySeconds % 10 === 0) persist();
    document.getElementById('playtimeText').textContent = formatPlaytime(sessionPlaySeconds);
    document.getElementById('totalPlaytimeText').textContent = formatPlaytimeShort(save.totalPlaySeconds);
    checkPlaytimeAuto();
  }
}, 1000);

/* Expose handlers for inline HTML event attributes */
Object.assign(window, {
  backToMenu,
  claimDaily,
  claimPlaytime,
  hideIndex,
  hideLore,
  hideRewards,
  hideRules,
  hideStage2Intro,
  hitBoss,
  resetSave,
  retryGame,
  showIndex,
  showLore,
  showRewards,
  showRewardsPlaytime,
  showRules,
  showStage2Intro,
  startGame,
  startHold,
  startStage2,
  stopHold,
  toggleFullscreen,
});

refreshAllViews();
