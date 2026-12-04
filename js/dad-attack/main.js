import {
  clamp,
  getPlayerRadius,
  loadBest,
  createGame,
  resetActors,
  clampActors,
  startGame,
  togglePause,
  finishGame,
  updateGame,
} from './engine.js';
import { renderGame } from './renderer.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const elTime = document.getElementById('hTime');
const elScore = document.getElementById('hScore');
const elBest = document.getElementById('hBest');
const startPanel = document.getElementById('startPanel');
const overPanel = document.getElementById('overPanel');
const pausePanel = document.getElementById('pausePanel');
const pauseBtn = document.getElementById('pauseBtn');

let DPR = 1;
let last = 0;
const game = createGame(360, 520, loadBest());

function resize() {
  const r = cv.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  game.W = Math.max(120, r.width);
  game.H = Math.max(120, r.height);
  cv.width = Math.round(game.W * DPR);
  cv.height = Math.round(game.H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (game.state.mode === 'menu') {
    resetActors(game);
  } else if (game.state.mode === 'play' || game.state.mode === 'paused') {
    clampActors(game);
  }
}

function showPanel(p) {
  [startPanel, overPanel, pausePanel].forEach((x) => x.classList.toggle('show', x === p));
  pauseBtn.disabled = !(game.state.mode === 'play' || game.state.mode === 'paused');
}

function updateHud() {
  elTime.textContent = game.state.t.toFixed(1) + 's';
  elScore.textContent = Math.floor(game.state.score);
  elBest.textContent = game.state.best;
}

function handleStart() {
  startGame(game);
  showPanel(null);
  updateHud();
}

function handleGameOver() {
  const res = finishGame(game);
  document.getElementById('overTitle').textContent = res.isNewBest ? '🏆 NEW BEST!' : '😡 GOTCHA!';
  document.getElementById('overScore').textContent = res.finalScore;
  document.getElementById('overTime').textContent = res.time.toFixed(1) + 's';
  document.getElementById('overBest').textContent = res.best;
  updateHud();
  showPanel(overPanel);
}

function handleTogglePause() {
  const mode = togglePause(game);
  if (mode === 'paused') {
    showPanel(pausePanel);
  } else if (mode === 'play') {
    showPanel(null);
    last = performance.now();
  }
}

document.getElementById('startBtn').onclick = handleStart;
document.getElementById('againBtn').onclick = handleStart;
document.getElementById('resumeBtn').onclick = handleTogglePause;
pauseBtn.onclick = handleTogglePause;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state.mode === 'play') handleTogglePause();
});

/* ---------- input ---------- */
function toArena(e) {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function setPointer(e) {
  const p = toArena(e);
  const pr = getPlayerRadius(game.W, game.H);
  game.pointer.x = clamp(p.x, pr, game.W - pr);
  game.pointer.y = clamp(p.y, pr, game.H - pr);
  game.pointer.active = true;
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    // ignore pointer capture failure
  }
  setPointer(e);
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    setPointer(e);
    return;
  }
  if (game.pointer.active) setPointer(e);
});
cv.addEventListener('pointerup', () => {
  game.pointer.active = false;
});
cv.addEventListener('pointercancel', () => {
  game.pointer.active = false;
});

/* ---------- loop ---------- */
function loop(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000);
  last = now;
  if (game.state.mode === 'play') {
    const res = updateGame(game, dt);
    if (res.caught) {
      handleGameOver();
    } else {
      updateHud();
    }
  } else if (game.state.mode === 'menu') {
    game.P.flap += dt * 5;
    game.P.y = game.P.baseY + Math.sin(now / 420) * 3;
  }
  renderGame(ctx, game, now);
  requestAnimationFrame(loop);
}

/* ---------- boot ---------- */
resize();
resetActors(game);
updateHud();
showPanel(startPanel);
new ResizeObserver(() => resize()).observe(cv);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
last = performance.now();
requestAnimationFrame(loop);
