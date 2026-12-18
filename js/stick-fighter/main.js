import {
  BOT_STATS,
  MAPS,
  SHOP_PRICES,
  WEAPONS,
  clamp,
  formatTimer,
  getPlatformBounds,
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
  triggerThrow,
  tickTimer,
  stepMatch,
  finishMatch,
} from './engine.js';

const progress = loadProgress();
let botType = 'easy';
let selectedMap = 'city';
let mode = 'bot';
const match = createMatch(window.innerWidth || 390, botType, progress, mode, selectedMap);

/* ---------- DOM elements ---------- */
const loadingEl = document.getElementById('loading');
const loadBarEl = document.getElementById('loadBar');
const loadTextEl = document.getElementById('loadText');
const menuEl = document.getElementById('menu');
const mapsEl = document.getElementById('maps');
const lobbyEl = document.getElementById('lobby');
const shopEl = document.getElementById('shop');
const loadoutEl = document.getElementById('loadout');
const gameEl = document.getElementById('game');
const stageEl = document.getElementById('stage');
const playerEl = document.getElementById('player');
const playerSpriteEl = document.getElementById('playerSprite');
const botEl = document.getElementById('bot');
const botSpriteEl = document.getElementById('botSprite');
const botNormalSvg = document.getElementById('botNormalSVG');
const botOpSvg = document.getElementById('botOpSVG');
const playerBarEl = document.getElementById('playerBar');
const botBarEl = document.getElementById('botBar');
const timerEl = document.getElementById('timer');
const msgEl = document.getElementById('msg');
const weaponInfoEl = document.getElementById('weaponInfo');
const weaponIconEl = document.getElementById('weaponIcon');
const shieldIconEl = document.getElementById('shieldIcon');
const blockBtn = document.getElementById('blockBtn');
const throwBtn = document.getElementById('throwBtn');
const joyEl = document.getElementById('joy');
const joyKnobEl = document.getElementById('joyKnob');
const menuCoinsEl = document.getElementById('menuCoins');
const shopCoinsEl = document.getElementById('shopCoins');
const gameCoinsEl = document.getElementById('gameCoins');
const menuLoadoutEl = document.getElementById('menuLoadout');
const deathOverlayEl = document.getElementById('deathOverlay');
const deathTextEl = document.getElementById('deathText');
const roomCodeEl = document.getElementById('roomCode');
const hostWaitEl = document.getElementById('hostWait');
const hostStatusEl = document.getElementById('hostStatus');
const start1v1Btn = document.getElementById('start1v1Btn');
const joinCodeEl = document.getElementById('joinCode');
const joinMsgEl = document.getElementById('joinMsg');

/* ---------- State ---------- */
let timerInterval = null;
let endTimeout = null;
let msgTimeout = null;
let matchEnded = false;
let joyInput = 0;
let keyLeft = false;
let keyRight = false;
let netTick = 0;

/* ---------- Online 1v1 state ---------- */
let peer = null;
let conn = null;
let roomCode = '';

function getStageWidth() {
  const rect = stageEl.getBoundingClientRect();
  return rect.width > 0 ? rect.width : window.innerWidth || 390;
}

function persistAndRefresh() {
  saveProgress(progress);
  updateProgressUI();
}

function setShopStatus(id, owned, price, coins) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = owned
    ? 'Owned!'
    : coins >= price
      ? 'Ready to buy!'
      : `Need ${price - coins} more`;
}

function updateProgressUI() {
  const { coins, ownsSword, ownsAxe, ownsSpear, ownsShield, loadoutWeapon, loadoutShield } = progress;
  menuCoinsEl.textContent = coins;
  shopCoinsEl.textContent = coins;
  gameCoinsEl.textContent = coins;

  const sb = document.getElementById('buySwordBtn');
  const ab = document.getElementById('buyAxeBtn');
  const spb = document.getElementById('buySpearBtn');
  const sh = document.getElementById('buyShieldBtn');

  sb.textContent = ownsSword ? '✅ OWNED' : `BUY - ${SHOP_PRICES.sword}`;
  sb.disabled = ownsSword || coins < SHOP_PRICES.sword;

  ab.textContent = ownsAxe ? '✅ OWNED' : `BUY - ${SHOP_PRICES.axe}`;
  ab.disabled = ownsAxe || coins < SHOP_PRICES.axe;

  spb.textContent = ownsSpear ? '✅ OWNED' : `BUY - ${SHOP_PRICES.spear}`;
  spb.disabled = ownsSpear || coins < SHOP_PRICES.spear;

  sh.textContent = ownsShield ? '✅ OWNED' : `BUY - ${SHOP_PRICES.shield}`;
  sh.disabled = ownsShield || coins < SHOP_PRICES.shield;

  setShopStatus('swordStatus', ownsSword, SHOP_PRICES.sword, coins);
  setShopStatus('axeStatus', ownsAxe, SHOP_PRICES.axe, coins);
  setShopStatus('spearStatus', ownsSpear, SHOP_PRICES.spear, coins);
  setShopStatus('shieldStatus', ownsShield, SHOP_PRICES.shield, coins);

  document.getElementById('loadNone').classList.toggle('on', loadoutWeapon === 'none');
  document.getElementById('loadSword').classList.toggle('on', loadoutWeapon === 'sword');
  document.getElementById('loadAxe').classList.toggle('on', loadoutWeapon === 'axe');
  document.getElementById('loadSpear').classList.toggle('on', loadoutWeapon === 'spear');
  document.getElementById('loadShieldBtn').classList.toggle('on', loadoutShield);

  const weaponLabel = (WEAPONS[loadoutWeapon] || WEAPONS.none).label;
  menuLoadoutEl.textContent = `Loadout: ${weaponLabel}${loadoutShield ? ' + 🛡️ Shield' : ''} | Map: ${selectedMap.toUpperCase()}`;
}

function updateWeaponUI() {
  const w = WEAPONS[match.equipped] || WEAPONS.none;
  weaponIconEl.textContent = w.icon;
  shieldIconEl.style.display = match.shieldOn ? 'block' : 'none';
  blockBtn.classList.toggle('show', match.shieldOn);
  blockBtn.classList.toggle('active', match.isBlocking);
  throwBtn.classList.toggle('show', match.equipped === 'spear');
  const extra = mode === '1v1' ? ' | 🌍 1V1' : mode === 'bot' && botType === 'op' ? ' | 🔥 OP BOT!' : '';
  weaponInfoEl.textContent = `${w.label}${match.shieldOn ? ' + 🛡️ Shield' : ''}${extra}`;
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
  playerEl.style.top = `calc(58% - ${match.py}px)`;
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

function resetJoystick() {
  joyPointerId = null;
  joyInput = 0;
  joyKnobEl.style.transform = 'translate(0px, 0px)';
}

function closeConnection() {
  if (conn) {
    try {
      conn.close();
    } catch {
      // ignore close errors
    }
  }
  if (peer) {
    try {
      peer.destroy();
    } catch {
      // ignore destroy errors
    }
  }
  conn = null;
  peer = null;
  hostWaitEl.style.display = 'none';
  hostStatusEl.textContent = '';
  roomCodeEl.textContent = '----';
  start1v1Btn.disabled = true;
  joinMsgEl.textContent = '';
}

function returnToMenu() {
  match.playing = false;
  matchEnded = false;
  stopMatchTimers();
  resetJoystick();
  keyLeft = false;
  keyRight = false;
  deathOverlayEl.style.display = 'none';
  deathTextEl.style.display = 'none';
  gameEl.style.display = 'none';
  lobbyEl.style.display = 'none';
  mapsEl.style.display = 'none';
  shopEl.style.display = 'none';
  loadoutEl.style.display = 'none';
  menuEl.style.display = 'flex';
  msgEl.textContent = '';
  if (mode === '1v1') {
    closeConnection();
  }
  mode = 'bot';
  updateProgressUI();
}

function handleMatchEnded(ended) {
  if (!ended || matchEnded) return;
  matchEnded = true;
  stopMatchTimers();
  if (ended.won) {
    persistAndRefresh();
    if (mode === '1v1') {
      msgEl.textContent = '🏆 YOU WIN THE 1V1!';
    } else if (botType === 'op') {
      msgEl.textContent = `🔥 OP DESTROYED! +${ended.reward} coins!`;
    } else {
      msgEl.textContent = `💥 BOT DESTROYED! +${ended.reward} coins!`;
    }
  } else {
    msgEl.textContent = mode === '1v1' ? '💀 YOU LOST THE 1V1!' : '💀 BOT WINS!';
    deathOverlayEl.style.display = 'block';
    deathTextEl.style.display = 'block';
  }
  renderArena();
  endTimeout = setTimeout(returnToMenu, 3000);
}

function handleStartGame() {
  stopMatchTimers();
  matchEnded = false;
  netTick = 0;
  deathOverlayEl.style.display = 'none';
  deathTextEl.style.display = 'none';
  menuEl.style.display = 'none';
  mapsEl.style.display = 'none';
  lobbyEl.style.display = 'none';
  gameEl.style.display = 'block';
  msgEl.textContent = '';
  playerEl.classList.remove('hit');
  botEl.classList.remove('hit');

  const width = getStageWidth();
  startMatch(match, width, botType, progress, mode, selectedMap);
  stageEl.dataset.map = match.map;

  const isOp = mode === 'bot' && botType === 'op';
  botNormalSvg.style.display = isOp ? 'none' : 'block';
  botOpSvg.style.display = isOp ? 'block' : 'none';
  botEl.style.filter = isOp ? 'drop-shadow(0 0 12px #ef4444)' : 'none';
  if (isOp) showMsg('🔥 OP BOT - YOUR DESIGN!', 0);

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
  if (mode === '1v1' && ++netTick % 2 === 0) {
    sendNet({ type: 'pos', x: match.px });
  }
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
  if (res.hit) {
    doHitAnim(botEl);
    if (mode === '1v1') {
      sendNet({ type: 'hit', dmg: (WEAPONS[match.equipped] || WEAPONS.none).dmg });
    }
    renderArena();
  }
  if (res.ended) handleMatchEnded(res.ended);
}

function handleThrow() {
  const res = triggerThrow(match, progress);
  if (!res.thrown) return;
  if (res.hit) {
    doHitAnim(botEl);
    showMsg(`🦯 CHUCK! ${res.dmg} dmg!`, 1200);
    if (mode === '1v1') sendNet({ type: 'hit', dmg: res.dmg });
    renderArena();
  } else {
    showMsg('🦯 CHUCK!', 900);
  }
  if (res.ended) handleMatchEnded(res.ended);
}

/* ---------- Online 1v1 ---------- */
function sendNet(payload) {
  if (conn && conn.open) conn.send(payload);
}

function handleNet(data) {
  if (!data || typeof data !== 'object') return;
  if (data.type === 'start') {
    if (MAPS.includes(data.map)) selectedMap = data.map;
    mode = '1v1';
    lobbyEl.style.display = 'none';
    handleStartGame();
  } else if (data.type === 'pos') {
    if (typeof data.x === 'number') {
      const { minX, maxX } = getPlatformBounds(match.stageWidth);
      match.bx = clamp(minX + maxX - data.x, minX, maxX);
    }
  } else if (data.type === 'hit') {
    if (!match.playing) return;
    const dmg = Number(data.dmg) || 0;
    match.pHealth = Math.max(0, match.pHealth - dmg);
    doHitAnim(playerEl);
    if (match.pHealth <= 0) {
      const ended = finishMatch(match, false, progress);
      renderArena();
      handleMatchEnded(ended);
    } else {
      renderArena();
    }
  }
}

function handleOpponentLeft() {
  if (mode === '1v1' && match.playing) {
    match.playing = false;
    stopMatchTimers();
    msgEl.textContent = 'Opponent disconnected';
    endTimeout = setTimeout(returnToMenu, 1500);
  }
}

function hostGame() {
  if (!window.Peer) {
    hostStatusEl.textContent = 'Online play needs internet (PeerJS did not load).';
    return;
  }
  closeConnection();
  isHost = true;
  roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();
  roomCodeEl.textContent = roomCode;
  hostWaitEl.style.display = 'block';
  hostStatusEl.textContent = 'Waiting for player...';
  start1v1Btn.disabled = true;

  try {
    peer = new window.Peer(`stick-${roomCode}`);
  } catch {
    hostStatusEl.textContent = 'Could not start host.';
    return;
  }
  peer.on('open', () => {
    if (roomCodeEl.textContent === '----') roomCodeEl.textContent = roomCode;
    hostStatusEl.textContent = `Code ${roomCode} ready. Share it!`;
  });
  peer.on('connection', (c) => {
    conn = c;
    const ready = () => {
      hostStatusEl.textContent = '✅ Joined! Press START';
      start1v1Btn.disabled = false;
    };
    if (c.open) ready();
    else c.on('open', ready);
    c.on('data', handleNet);
    c.on('close', () => {
      start1v1Btn.disabled = true;
      hostStatusEl.textContent = 'Opponent left.';
      handleOpponentLeft();
    });
  });
  peer.on('error', (err) => {
    hostStatusEl.textContent = `Connection error: ${err.type}`;
    start1v1Btn.disabled = true;
  });
}

function joinGame() {
  const code = joinCodeEl.value.toUpperCase().trim();
  if (code.length !== 4) {
    joinMsgEl.textContent = 'Enter the 4-letter room code.';
    return;
  }
  if (!window.Peer) {
    joinMsgEl.textContent = 'Online play needs internet (PeerJS did not load).';
    return;
  }
  closeConnection();
  isHost = false;
  roomCode = code;
  peer = new window.Peer();
  peer.on('open', () => {
    conn = peer.connect(`stick-${code}`);
    conn.on('open', () => {
      joinMsgEl.textContent = '✅ Connected! Waiting for host to start...';
    });
    conn.on('data', handleNet);
    conn.on('close', handleOpponentLeft);
  });
  peer.on('error', (err) => {
    joinMsgEl.textContent =
      err.type === 'peer-unavailable' ? '❌ Room not found. Check the code.' : `❌ ${err.type}`;
  });
}

function hostStart1v1() {
  if (!conn || !conn.open) {
    hostStatusEl.textContent = 'Waiting for a player to join...';
    return;
  }
  sendNet({ type: 'start', map: selectedMap });
  lobbyEl.style.display = 'none';
  handleStartGame();
}

/* ---------- Menu, Maps, Shop & Loadout Wiring ---------- */
document.querySelectorAll('.botBtn').forEach((btn) => {
  btn.addEventListener('click', () => {
    botType = BOT_STATS[btn.dataset.bot] ? btn.dataset.bot : 'easy';
    document.querySelectorAll('.botBtn').forEach((b) => b.classList.toggle('selected', b === btn));
  });
});

document.querySelectorAll('.mapCard').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedMap = MAPS.includes(btn.dataset.map) ? btn.dataset.map : 'city';
    document.querySelectorAll('.mapCard').forEach((c) => c.classList.toggle('selected', c === btn));
    updateProgressUI();
  });
});

function openMaps(nextMode) {
  mode = nextMode === '1v1' ? '1v1' : 'bot';
  mapsEl.style.display = 'flex';
}

function closeMaps() {
  mapsEl.style.display = 'none';
}

function confirmMap() {
  closeMaps();
  if (mode === '1v1') {
    lobbyEl.style.display = 'flex';
  } else {
    handleStartGame();
  }
}

function openShop() {
  shopEl.style.display = 'flex';
  updateProgressUI();
}

function closeShop() {
  shopEl.style.display = 'none';
}

function openLoadout() {
  loadoutEl.style.display = 'flex';
  updateProgressUI();
}

function closeLoadout() {
  loadoutEl.style.display = 'none';
  persistAndRefresh();
}

function closeLobby() {
  lobbyEl.style.display = 'none';
  closeConnection();
  mode = 'bot';
  updateProgressUI();
}

function handleBuy(item) {
  const res = buyShopItem(progress, item);
  if (res.ok) {
    persistAndRefresh();
  }
}

function handleEquip(weapon) {
  const res = equipWeapon(progress, weapon);
  if (!res.ok && res.message) {
    alert(res.message);
    return;
  }
  persistAndRefresh();
}

function handleShieldToggle() {
  const res = toggleShieldLoadout(progress);
  if (!res.ok && res.message) {
    alert(res.message);
    return;
  }
  persistAndRefresh();
}

document.getElementById('playBtn').addEventListener('click', () => openMaps('bot'));
document.getElementById('onlineBtn').addEventListener('click', () => openMaps('1v1'));
document.getElementById('openLoadoutBtn').addEventListener('click', openLoadout);
document.getElementById('openShopBtn').addEventListener('click', openShop);
document.getElementById('confirmMapBtn').addEventListener('click', confirmMap);
document.getElementById('closeMapsBtn').addEventListener('click', closeMaps);
document.getElementById('closeShopBtn').addEventListener('click', closeShop);
document.getElementById('closeLoadoutBtn').addEventListener('click', closeLoadout);
document.getElementById('closeLobbyBtn').addEventListener('click', closeLobby);
document.getElementById('hostBtn').addEventListener('click', hostGame);
document.getElementById('joinBtn').addEventListener('click', joinGame);
start1v1Btn.addEventListener('click', hostStart1v1);
document.getElementById('exitMatchBtn').addEventListener('click', returnToMenu);

document.getElementById('buySwordBtn').addEventListener('click', () => handleBuy('sword'));
document.getElementById('buyAxeBtn').addEventListener('click', () => handleBuy('axe'));
document.getElementById('buySpearBtn').addEventListener('click', () => handleBuy('spear'));
document.getElementById('buyShieldBtn').addEventListener('click', () => handleBuy('shield'));

document.getElementById('loadNone').addEventListener('click', () => handleEquip('none'));
document.getElementById('loadSword').addEventListener('click', () => handleEquip('sword'));
document.getElementById('loadAxe').addEventListener('click', () => handleEquip('axe'));
document.getElementById('loadSpear').addEventListener('click', () => handleEquip('spear'));
document.getElementById('loadShieldBtn').addEventListener('click', handleShieldToggle);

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
bindActionButton(throwBtn, handleThrow);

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
  if (e.code === 'Escape') {
    if (gameEl.style.display === 'block') returnToMenu();
    return;
  }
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
  } else if (e.code === 'KeyT' || e.code === 'KeyC') {
    e.preventDefault();
    handleThrow();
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

/* ---------- Loading Screen ---------- */
updateProgressUI();
let loadP = 0;
const loadTimer = setInterval(() => {
  loadP += Math.random() * 18;
  if (loadP >= 100) {
    loadP = 100;
    clearInterval(loadTimer);
    setTimeout(() => {
      loadingEl.style.display = 'none';
      menuEl.style.display = 'flex';
    }, 400);
  }
  loadBarEl.style.width = `${loadP}%`;
  loadTextEl.textContent = `LOADING... ${Math.floor(loadP)}%`;
}, 180);
