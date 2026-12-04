let audioCtx = null;

export function initSound() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
}

export function beep(freq, dur, type = 'square', vol = 0.2) {
  if (!audioCtx) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start();
  o.stop(audioCtx.currentTime + dur);
}

export function playCatch() {
  beep(880, 0.1, 'sine');
  setTimeout(() => beep(1320, 0.15, 'sine'), 80);
}

export function playSugar() {
  beep(1100, 0.08, 'sine');
  setTimeout(() => beep(1400, 0.12, 'sine'), 70);
}

export function playButter() {
  beep(500, 0.12, 'triangle');
  setTimeout(() => beep(750, 0.15, 'triangle'), 100);
}

export function playMilk() {
  beep(700, 0.1, 'sine');
  setTimeout(() => beep(950, 0.1, 'sine'), 90);
  setTimeout(() => beep(1200, 0.15, 'sine'), 180);
}

export function playChocolate() {
  beep(400, 0.1, 'triangle');
  setTimeout(() => beep(600, 0.1, 'triangle'), 90);
  setTimeout(() => beep(800, 0.2, 'triangle'), 180);
}

export function playGary() {
  beep(600, 0.1);
  setTimeout(() => beep(900, 0.15), 90);
}

export function playKevin() {
  beep(1000, 0.08);
  setTimeout(() => beep(1200, 0.08), 70);
  setTimeout(() => beep(1500, 0.15), 140);
}

export function playSplat() {
  beep(150, 0.3, 'sawtooth', 0.3);
}

export function playDark() {
  beep(200, 0.2, 'sawtooth', 0.3);
  setTimeout(() => beep(100, 0.3, 'sawtooth', 0.3), 100);
}

export function playShield() {
  [800, 1000, 1200].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'sine', 0.25), i * 100));
}

export function playMagnet() {
  [300, 500, 700, 900].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'sine', 0.25), i * 80));
}

export function playHeart() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'sine', 0.25), i * 100));
}

export function playDarkHeart() {
  beep(150, 0.4, 'sawtooth', 0.3);
  setTimeout(() => beep(500, 0.2, 'sine', 0.2), 300);
}

export function playGolden() {
  [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'sine', 0.3), i * 120));
}

export function playRainbow() {
  [523, 587, 659, 784, 880, 1046, 1174, 1318, 1568, 2093].forEach((f, i) =>
    setTimeout(() => beep(f, 0.3, 'sine', 0.3), i * 120),
  );
}

export function playElemental() {
  [200, 400, 600, 800, 1000, 1200].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'sawtooth', 0.25), i * 80));
}

export function playFlavoured() {
  [700, 900, 1100, 1300].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'sine', 0.25), i * 80));
}

export function playKing() {
  [523, 659, 784, 1046, 1318, 1568, 2093, 2616].forEach((f, i) =>
    setTimeout(() => beep(f, 0.3, 'sine', 0.3), i * 120),
  );
}

export function playBlocked() {
  beep(1200, 0.1, 'square', 0.2);
}

export function playBossHit() {
  beep(300, 0.1, 'square');
}

export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'sine', 0.25), i * 150));
}

export function playGameOver() {
  [400, 300, 200, 100, 80].forEach((f, i) => setTimeout(() => beep(f, 0.4, 'sawtooth', 0.25), i * 250));
  setTimeout(() => beep(100, 0.8, 'sawtooth', 0.3), 1300);
}

export function playEvilLaugh() {
  [300, 250, 300, 250, 200].forEach((f, i) => setTimeout(() => beep(f, 0.15, 'sawtooth', 0.2), i * 150));
}

export function playPage() {
  beep(600, 0.1, 'sine', 0.2);
  setTimeout(() => beep(800, 0.1, 'sine', 0.2), 100);
}

export function playUnlock() {
  [880, 1100, 1320, 1760].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'sine', 0.3), i * 100));
}

export const SOUND_EFFECTS = {
  catch: playCatch,
  sugar: playSugar,
  butter: playButter,
  milk: playMilk,
  chocolate: playChocolate,
  gary: playGary,
  kevin: playKevin,
  splat: playSplat,
  dark: playDark,
  shield: playShield,
  magnet: playMagnet,
  heart: playHeart,
  darkheart: playDarkHeart,
  golden: playGolden,
  rainbow: playRainbow,
  elemental: playElemental,
  flavoured: playFlavoured,
  king: playKing,
  blocked: playBlocked,
  bossHit: playBossHit,
  win: playWin,
  gameOver: playGameOver,
  evilLaugh: playEvilLaugh,
  page: playPage,
  unlock: playUnlock,
};
