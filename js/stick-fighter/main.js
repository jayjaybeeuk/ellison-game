import {
  SHOP_PRICES,
  WEAPONS,
  clamp,
  formatTimer,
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
  triggerAttack,
  tickTimer,
  stepMatch,
} from './engine.js';

const progress = loadProgress();
let botType = 'easy';
const match = createMatch(390, botType, progress);

const menuEl = document.getElementById('menu');
const shopEl = document.getElementById('shop');
const loadoutEl = document.getElementById('loadout');
const gameEl = document.getElementById('game');
const stageEl = document.getElementById('stage');
const playerEl = document.getElementById('player');
const playerSpriteEl = document.getElementById('playerSprite');
const botEl = document.getElementById('bot');
const botSpriteEl = document.getElementById('botSprite');
const playerBarEl = document.getElementById('playerBar');
const botBarEl = document.getElementById('botBar');
const timerEl = document.getElementById('timer');
const msgEl = document.getElementById('msg');
const weaponInfoEl = document.getElementById('weaponInfo');
const weaponIconEl = document.getElementById('weaponIcon');
const shieldIconEl = document.getElementById('shieldIcon');
const slashFxEl = document.getElementById('slashFX');
const blockBtn = document.getElementById('blockBtn');
const joyEl = document.getElementById('joy');
const joyKnobEl = document.getElementById('joyKnob');

let timerInterval = null;
let endTimeout = null;
let msgTimeout = null;
let animTimeout = null;
let joyInput = 0;
let keyLeft = false;
let keyRight = false;

function getStageWidth() {
  const rect = stageEl.getBoundingClientRect();
  return rect.width > 0 ? rect.width : window.innerWidth || 390;
}

function persistAndRefresh() {
  saveProgress(progress);
  updateProgressUI();
}

function updateProgressUI() {
  const { coins, ownsSword, ownsAxe, ownsShield, loadoutWeapon, loadoutShield } = progress;
  document.getElementById('menuCoins').textContent = coins;
  document.getElementById('shopCoins').textContent = coins;
  document.getElementById('gameCoins').textContent = coins;

  const sb = document.getElementById('buySwordBtn');
  const ab = document.getElementById('buyAxeBtn');
  const sh = document.getElementById('buyShieldBtn');

  sb.textContent = ownsSword ? '✅ OWNED' : `BUY - ${SHOP_PRICES.sword}`;
  sb.disabled = ownsSword || coins < SHOP_PRICES.sword;

  ab.textContent = ownsAxe ? '✅ OWNED' : `BUY - ${SHOP_PRICES.axe}`;
  ab.disabled = ownsAxe || coins < SHOP_PRICES.axe;

  sh.textContent = ownsShield ? '✅ OWNED' : `BUY - ${SHOP_PRICES.shield}`;
  sh.disabled = ownsShield || coins < SHOP_PRICES.shield;

  document.getElementById('swordStatus').textContent = ownsSword
    ? 'Owned!'
    : coins >= SHOP_PRICES.sword
      ? 'Ready to buy!'
      : `Need ${SHOP_PRICES.sword - coins} more`;
  document.getElementById('axeStatus').textContent = ownsAxe
    ? 'Owned!'
    : coins >= SHOP_PRICES.axe
      ? 'Ready to buy!'
      : `Need ${SHOP_PRICES.axe - coins} more`;
  document.getElementById('shieldStatus').textContent = ownsShield
    ? 'Owned!'
    : coins >= SHOP_PRICES.shield
      ? 'Ready to buy!'
      : `Need ${SHOP_PRICES.shield - coins} more`;

  document.getElementById('loadNone').classList.toggle('on', loadoutWeapon === 'none');
  document.getElementById('loadSword').classList.toggle('on', loadoutWeapon === 'sword');
  document.getElementById('loadAxe').classList.toggle('on', loadoutWeapon === 'axe');
  document.getElementById('loadShieldBtn').classList.toggle('on', loadoutShield);

  document.getElementById('loadWeaponNote').textContent = `Equipped: ${loadoutWeapon}`;
  document.getElementById('loadShieldNote').textContent = loadoutShield
    ? 'Shield ON - BLOCK blocks 3/4'
    : 'Shield OFF';
  document.getElementById('menuLoadout').textContent =
    `Loadout: ${loadoutWeapon}${loadoutShield ? ' + Shield' : ''}`;
}

function updateWeaponUI() {
  const w = WEAPONS[match.equipped];
  weaponIconEl.textContent = w.icon;
  shieldIconEl.style.display = match.shieldOn ? 'block' : 'none';
  blockBtn.classList.toggle('show', match.shieldOn);
  blockBtn.classList.toggle('active', match.isBlocking);
  weaponInfoEl.textContent = `${w.label}${match.shieldOn ? ' + 🛡️ Shield' : ''}`;
}

function showMsg(text, duration = 1500) {
  clearTimeout(msgTimeout);
  msgEl.textContent = text;
  if (duration > 0) {
    msgTimeout = setTimeout(() => {
      if (match.playing) msgEl.textContent = '';
    }, duration);
  }
}

function doHitAnim(el) {
  el.classList.remove('hit');
  void el.offsetWidth;
  el.classList.add('hit');
  setTimeout(() => el.classList.remove('hit'), 260);
}

function renderArena() {
  playerEl.style.left = `${match.px}px`;
  playerEl.style.top = `calc(55% - ${match.py}px)`;
  playerSpriteEl.classList.toggle('flip', match.facing < 0);

  botEl.style.left = `${match.bx}px`;
  botSpriteEl.classList.toggle('flip', match.px > match.bx);

  playerBarEl.style.width = `${match.pHealth}%`;
  botBarEl.style.width = `${(match.bHealth / match.bMaxHealth) * 100}%`;
  blockBtn.classList.toggle('active', match.isBlocking);
}

function stopMatchTimers() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  clearTimeout(endTimeout);
  clearTimeout(msgTimeout);
}

function returnToMenu() {
  match.playing = false;
  stopMatchTimers();
  resetJoystick();
  keyLeft = false;
  keyRight = false;
  gameEl.style.display = 'none';
  menuEl.style.display = 'flex';
  updateProgressUI();
}

function handleMatchEnded(ended) {
  if (!ended) return;
  stopMatchTimers();
  if (ended.won) {
    persistAndRefresh();
    msgEl.textContent = `YOU WIN! +${ended.reward} coins!`;
  } else {
    msgEl.textContent = 'BOT WINS!';
  }
  renderArena();
  endTimeout = setTimeout(returnToMenu, 2600);
}

function handleStartGame() {
  stopMatchTimers();
  menuEl.style.display = 'none';
  gameEl.style.display = 'block';
  msgEl.textContent = '';
  slashFxEl.style.display = 'none';

  const width = getStageWidth();
  startMatch(match, width, botType, progress);
  timerEl.textContent = formatTimer(match.time);
  updateProgressUI();
  updateWeaponUI();
  renderArena();

  timerInterval = setInterval(() => {
    if (!match.playing) return;
    const ended = tickTimer(match, progress);
    timerEl.textContent = formatTimer(match.time);
    if (ended) handleMatchEnded(ended);
  }, 1000);

  requestAnimationFrame(loop);
}

function syncMoveInput() {
  if (Math.abs(joyInput) > 0.05) {
    match.moveInput = joyInput;
  } else {
    match.moveInput = (keyRight ? 1 : 0) - (keyLeft ? 1 : 0);
  }
}

function loop() {
  if (!match.playing) return;
  syncMoveInput();
  const step = stepMatch(match, progress);
  if (step.blocked && step.message) {
    showMsg(step.message);
  } else if (step.playerHit) {
    doHitAnim(playerEl);
  }
  renderArena();
  if (step.ended) {
    handleMatchEnded(step.ended);
    return;
  }
  requestAnimationFrame(loop);
}

function handleJump() {
  triggerJump(match);
}

function handleDash() {
  if (triggerDash(match)) renderArena();
}

function handleBlock() {
  if (triggerBlock(match)) {
    blockBtn.classList.add('active');
    showMsg('🛡️ BLOCKING...');
  }
}

function handleAttack() {
  const res = triggerAttack(match, progress);
  if (!res.attacked) return;
  clearTimeout(animTimeout);
  playerEl.classList.remove('punch', 'swordSlash', 'axeChop');
  void playerEl.offsetWidth;
  playerEl.classList.add(res.anim);
  slashFxEl.textContent = res.fx;
  slashFxEl.style.display = 'block';
  animTimeout = setTimeout(() => {
    slashFxEl.style.display = 'none';
    playerEl.classList.remove('punch', 'swordSlash', 'axeChop');
  }, 300);

  if (res.hit) {
    doHitAnim(botEl);
    renderArena();
  }
  if (res.ended) {
    handleMatchEnded(res.ended);
  }
}

/* ---------- Menu, Shop & Loadout Wiring ---------- */
document.querySelectorAll('.botBtn').forEach((btn) => {
  btn.addEventListener('click', () => {
    botType = btn.dataset.bot;
    document.querySelectorAll('.botBtn').forEach((b) => b.classList.toggle('selected', b === btn));
  });
});

document.getElementById('playBtn').addEventListener('click', handleStartGame);
document.getElementById('openShopBtn').addEventListener('click', () => {
  shopEl.style.display = 'flex';
  updateProgressUI();
});
document.getElementById('closeShopBtn').addEventListener('click', () => {
  shopEl.style.display = 'none';
});
document.getElementById('loadoutBtn').addEventListener('click', () => {
  loadoutEl.style.display = 'flex';
  updateProgressUI();
});
document.getElementById('closeLoadoutBtn').addEventListener('click', () => {
  loadoutEl.style.display = 'none';
  persistAndRefresh();
});
document.getElementById('exitMatchBtn').addEventListener('click', returnToMenu);

function handleBuy(item) {
  const res = buyShopItem(progress, item);
  if (res.ok) {
    persistAndRefresh();
  }
}
document.getElementById('buySwordBtn').addEventListener('click', () => handleBuy('sword'));
document.getElementById('buyAxeBtn').addEventListener('click', () => handleBuy('axe'));
document.getElementById('buyShieldBtn').addEventListener('click', () => handleBuy('shield'));

function handleEquip(weapon) {
  const res = equipWeapon(progress, weapon);
  if (!res.ok && res.message) {
    alert(res.message);
    return;
  }
  persistAndRefresh();
}
document.getElementById('loadNone').addEventListener('click', () => handleEquip('none'));
document.getElementById('loadSword').addEventListener('click', () => handleEquip('sword'));
document.getElementById('loadAxe').addEventListener('click', () => handleEquip('axe'));
document.getElementById('loadShieldBtn').addEventListener('click', () => {
  const res = toggleShieldLoadout(progress);
  if (!res.ok && res.message) {
    alert(res.message);
    return;
  }
  persistAndRefresh();
});

/* ---------- Action Buttons (Touch + Mouse) ---------- */
function bindActionButton(el, fn) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
}
bindActionButton(document.getElementById('jumpBtn'), handleJump);
bindActionButton(document.getElementById('dashBtn'), handleDash);
bindActionButton(document.getElementById('attackBtn'), handleAttack);
bindActionButton(blockBtn, handleBlock);

/* ---------- Virtual Joystick (Touch + Mouse) ---------- */
let joyPointerId = null;
const JOY_MAX_RADIUS = 38;

function updateJoystickFromPoint(clientX, clientY) {
  const r = joyEl.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > JOY_MAX_RADIUS) {
    dx = (dx / dist) * JOY_MAX_RADIUS;
    dy = (dy / dist) * JOY_MAX_RADIUS;
  }
  joyKnobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  const normX = clamp(dx / JOY_MAX_RADIUS, -1, 1);
  joyInput = Math.abs(normX) < 0.12 ? 0 : normX;
}

function resetJoystick() {
  joyPointerId = null;
  joyInput = 0;
  joyKnobEl.style.transform = 'translate(0px, 0px)';
}

joyEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joyPointerId = e.pointerId;
  try {
    joyEl.setPointerCapture(e.pointerId);
  } catch {
    // ignore pointer capture failure
  }
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  updateJoystickFromPoint(e.clientX, e.clientY);
});

joyEl.addEventListener('pointerup', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});

joyEl.addEventListener('pointercancel', (e) => {
  if (e.pointerId === joyPointerId) resetJoystick();
});

/* ---------- Keyboard Support ---------- */
window.addEventListener('keydown', (e) => {
  if (!match.playing) return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyLeft = true;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keyRight = true;
  else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    handleJump();
  } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    e.preventDefault();
    handleDash();
  } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') {
    e.preventDefault();
    handleAttack();
  } else if (e.code === 'KeyB' || e.code === 'KeyK') {
    e.preventDefault();
    handleBlock();
  } else if (e.code === 'Escape') {
    returnToMenu();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyLeft = false;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keyRight = false;
});

window.addEventListener('resize', () => {
  if (gameEl.style.display === 'block') {
    resizeMatch(match, getStageWidth());
    renderArena();
  }
});

updateProgressUI();
