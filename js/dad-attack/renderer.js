import { clamp, getUnit, getPlayerRadius, getDadRadius } from './engine.js';

function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

function drawArena(ctx, game) {
  const { W, H, P, D, state } = game;
  const u = getUnit(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#191238');
  g.addColorStop(1, '#0a0718');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#ffffff0d';
  ctx.lineWidth = 1;
  const step = Math.max(34, u / 9);
  for (let x = step; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = step; y < H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  /* danger glow grows as dad closes in */
  if (state.mode === 'play') {
    const d = Math.hypot(D.x - P.x, D.y - P.y);
    const near = clamp(1 - d / (u * 0.75), 0, 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,70,50,' + (0.18 + near * 0.62) + ')';
    ctx.lineWidth = 3 + near * 7;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.restore();
  }
}

function drawPigeon(ctx, game) {
  const { W, H, P, state } = game;
  const r = getPlayerRadius(W, H);
  const x = P.x;
  const y = P.y;
  const ang = P.vx === 0 && P.vy === 0 ? 0 : Math.atan2(P.vy, P.vx);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#00000055';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.9, r * 0.85, r * 0.3, 0, 0, 7);
  ctx.fill();

  const flap = Math.sin(P.flap) * 0.5;
  ctx.save();
  ctx.rotate(ang * 0.15);
  /* tail */
  ctx.fillStyle = '#cfd3e6';
  ctx.strokeStyle = '#2a2350';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.75, -r * 0.2);
  ctx.lineTo(-r * 1.5, -r * 0.5);
  ctx.lineTo(-r * 1.45, r * 0.15);
  ctx.lineTo(-r * 0.7, r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  /* body */
  ctx.fillStyle = '#f7f8fe';
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.9, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  /* wing */
  ctx.fillStyle = '#b9bed6';
  ctx.beginPath();
  ctx.ellipse(-r * 0.12, r * 0.1, r * 0.62, r * 0.42, 0.35 + flap * 0.5, 0, 7);
  ctx.fill();
  ctx.stroke();
  /* head */
  ctx.fillStyle = '#f7f8fe';
  ctx.beginPath();
  ctx.arc(r * 0.62, -r * 0.55, r * 0.55, 0, 7);
  ctx.fill();
  ctx.stroke();
  /* beak */
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.moveTo(r * 1.05, -r * 0.6);
  ctx.lineTo(r * 1.55, -r * 0.38);
  ctx.lineTo(r * 1.03, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  /* eye */
  ctx.fillStyle = '#2a2350';
  ctx.beginPath();
  ctx.arc(r * 0.72, -r * 0.68, r * 0.13, 0, 7);
  ctx.fill();
  /* shield bubble */
  if (state.shield > 0) {
    ctx.strokeStyle = '#7ea8ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#7ea8ff2e';
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawDad(ctx, game, now) {
  const { W, H, P, D } = game;
  const u = getUnit(W, H);
  const r = getDadRadius(W, H);
  const x = D.x;
  const y = D.y;
  const frozen = D.frozen > 0;
  const stunned = D.stun > 0;
  const rage = clamp(1 - Math.hypot(D.x - P.x, D.y - P.y) / (u * 0.8), 0, 1);
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#00000066';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.95, r * 0.32, 0, 0, 7);
  ctx.fill();

  if (rage > 0.35 && !frozen) {
    ctx.strokeStyle = 'rgba(255,60,40,' + (0.2 + rage * 0.5) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35 + Math.sin(now / 140) * 2, 0, 7);
    ctx.stroke();
  }

  /* shoulders */
  ctx.fillStyle = frozen ? '#9fc7d8' : '#2f7a4f';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.55, r * 1.15, r * 0.72, 0, 0, 7);
  ctx.fill();

  /* head */
  ctx.fillStyle = frozen ? '#cfe7f2' : '#f2b48d';
  ctx.strokeStyle = '#5b3a28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -r * 0.12, r, 0, 7);
  ctx.fill();
  ctx.stroke();

  /* ears */
  ctx.fillStyle = frozen ? '#cfe7f2' : '#e9a878';
  ctx.beginPath();
  ctx.arc(-r * 0.98, -r * 0.12, r * 0.22, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.98, -r * 0.12, r * 0.22, 0, 7);
  ctx.fill();

  /* angry brows */
  ctx.strokeStyle = '#40261a';
  ctx.lineWidth = Math.max(2.4, r * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.52);
  ctx.lineTo(-r * 0.16, -r * 0.28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.62, -r * 0.52);
  ctx.lineTo(r * 0.16, -r * 0.28);
  ctx.stroke();

  /* eyes look at the pigeon */
  const ex = clamp((P.x - D.x) / (u * 0.5), -1, 1);
  const ey = clamp((P.y - D.y) / (u * 0.5), -1, 1);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.16, r * 0.2, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.34, -r * 0.16, r * 0.2, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#241309';
  ctx.beginPath();
  ctx.arc(-r * 0.34 + ex * r * 0.06, -r * 0.16 + ey * r * 0.06, r * 0.1, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.34 + ex * r * 0.06, -r * 0.16 + ey * r * 0.06, r * 0.1, 0, 7);
  ctx.fill();

  /* moustache + shouting mouth */
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath();
  ctx.ellipse(-r * 0.2, r * 0.3, r * 0.3, r * 0.13, -0.15, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(r * 0.2, r * 0.3, r * 0.3, r * 0.13, 0.15, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#5a1f14';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.56, r * 0.26, r * 0.2, 0, 0, 7);
  ctx.fill();

  if (frozen) {
    ctx.strokeStyle = '#dff6ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 1.28, 0, 7);
    ctx.stroke();
    ctx.fillStyle = '#dff6ff33';
    ctx.fill();
  }
  if (stunned) {
    starPath(ctx, 0, -r * 1.15, r * 0.3);
    ctx.fillStyle = '#ffd93b';
    ctx.fill();
  }
  ctx.restore();
}

function drawBonuses(ctx, game, now) {
  game.bonuses.forEach((b) => {
    const blink = b.life < 2 ? 0.35 + 0.65 * Math.abs(Math.sin(now / 120)) : 1;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(b.x, b.y);
    ctx.fillStyle = '#00000055';
    ctx.beginPath();
    ctx.arc(0, b.r * 0.7, b.r * 0.9, 0, 7);
    ctx.fill();
    ctx.fillStyle = b.color;
    ctx.strokeStyle = '#12081f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, 7);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(b.type === 'star' ? b.spin * 0.6 : Math.sin(b.spin) * 0.18);
    const s = b.r * 0.62;
    if (b.type === 'star') {
      starPath(ctx, 0, 0, s);
      ctx.fillStyle = '#a06a00';
      ctx.fill();
    } else if (b.type === 'bolt') {
      ctx.fillStyle = '#0b5f86';
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s);
      ctx.lineTo(s * 0.55, -s * 0.15);
      ctx.lineTo(s * 0.12, -s * 0.05);
      ctx.lineTo(s * 0.35, s);
      ctx.lineTo(-s * 0.5, s * 0.05);
      ctx.lineTo(-s * 0.05, -s * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (b.type === 'shield') {
      ctx.fillStyle = '#23409a';
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.85, -s * 0.6);
      ctx.lineTo(s * 0.85, s * 0.15);
      ctx.quadraticCurveTo(s * 0.7, s * 0.85, 0, s * 1.05);
      ctx.quadraticCurveTo(-s * 0.7, s * 0.85, -s * 0.85, s * 0.15);
      ctx.lineTo(-s * 0.85, -s * 0.6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2b7d94';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * s, -Math.sin(a) * s);
        ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
        ctx.lineTo(
          Math.cos(a) * s * 0.55 + Math.cos(a + 0.9) * s * 0.3,
          Math.sin(a) * s * 0.55 + Math.sin(a + 0.9) * s * 0.3,
        );
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();
  });
}

function drawParts(ctx, game) {
  game.parts.forEach((p) => {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.6 + p.life), 0, 7);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, game, now) {
  ctx.save();
  if (game.state.shake > 0) {
    const m = game.state.shake * 6;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawArena(ctx, game);
  drawBonuses(ctx, game, now);
  drawDad(ctx, game, now);
  drawPigeon(ctx, game);
  drawParts(ctx, game);
  ctx.restore();
}
