// Canvas drawing: background, entities, HUD and screens. Neon glow via
// shadowBlur; every shape is drawn in code, nothing is an image.
import { CONFIG } from './config.js';

const F = CONFIG.field;
const C = CONFIG.colors;

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function poly(ctx, x, y, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawBackground(ctx, w) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, F.w, F.h);
  // Nebula blobs.
  const blobs = [
    [220, 160, 260, 'rgba(70, 60, 200, 0.10)'],
    [1050, 540, 300, 'rgba(180, 40, 120, 0.08)'],
    [700, 120, 200, 'rgba(20, 140, 180, 0.08)'],
  ];
  for (const [x, y, r, col] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Stars (twinkle with time).
  for (const s of w.stars) {
    const a = 0.35 + 0.45 * Math.abs(Math.sin(w.time * 1.4 + s.tw));
    ctx.fillStyle = `rgba(200, 220, 255, ${a.toFixed(3)})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // Grid.
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= F.w; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, F.h); }
  for (let y = 0; y <= F.h; y += 64) { ctx.moveTo(0, y); ctx.lineTo(F.w, y); }
  ctx.stroke();
}

function drawPlayer(ctx, w) {
  const p = w.player;
  if (p.invuln > 0 && Math.floor(w.time * 14) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  glow(ctx, C.playerGlow, 18);
  ctx.fillStyle = C.player;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062a33';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, 5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Shield ring.
  if (p.shieldSecs > 0) {
    ctx.save();
    glow(ctx, '#9fd8ff', 14);
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Dash cooldown arc under the ship.
  if (p.dashCooldown > 0) {
    const frac = 1 - p.dashCooldown / CONFIG.player.dashCooldown;
    ctx.save();
    ctx.strokeStyle = 'rgba(94, 242, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.hitFlash > 0;
  const col = flash ? '#ffffff' : e.color;
  glow(ctx, e.color, 16);
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  if (e.kind === 'darter') {
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-11, 10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, -10);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.rotate(e.t * 1.6);
    poly(ctx, 0, 0, e.radius, 4, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a1200';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.rotate(e.t * 0.9);
    poly(ctx, 0, 0, e.radius, 6, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0d2605';
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.5, 0);
    ctx.lineTo(e.radius * 0.5, 0);
    ctx.moveTo(0, -e.radius * 0.5);
    ctx.lineTo(0, e.radius * 0.5);
    ctx.stroke();
  } else if (e.kind === 'bulwark') {
    ctx.rotate(Math.sin(e.t * 0.7) * 0.12);
    ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#04121c';
    ctx.lineWidth = 3;
    ctx.strokeRect(-e.radius + 6, -e.radius + 6, (e.radius - 6) * 2, (e.radius - 6) * 2);
    ctx.fillStyle = '#04121c';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Boss HP bar.
  if (e.kind === 'bulwark') {
    const frac = Math.max(0, e.hp / CONFIG.enemies.bulwark.hp);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - 46, e.y - e.radius - 18, 92, 8);
    ctx.fillStyle = '#35c8ff';
    ctx.fillRect(e.x - 46, e.y - e.radius - 18, 92 * frac, 8);
    ctx.restore();
  }
}

function drawBullets(ctx, w) {
  for (const b of w.bullets) {
    ctx.save();
    glow(ctx, C.bulletGlow, 10);
    ctx.fillStyle = C.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of w.ebullets) {
    ctx.save();
    glow(ctx, C.ebulletGlow, 10);
    ctx.fillStyle = C.ebullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const POWERUP_STYLE = {
  spread: { label: 'S', color: '#ffe45e' },
  rapid: { label: 'R', color: '#ff9d5e' },
  shield: { label: 'H', color: '#9fd8ff' },
  life: { label: '+', color: '#ff7d9c' },
};

function drawPowerups(ctx, w) {
  for (const pu of w.powerups) {
    const s = POWERUP_STYLE[pu.type];
    const bob = Math.sin(pu.t * 4) * 3;
    ctx.save();
    glow(ctx, s.color, 14);
    ctx.fillStyle = 'rgba(5, 8, 24, 0.9)';
    ctx.beginPath();
    ctx.arc(pu.x, pu.y + bob, pu.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = s.color;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.label, pu.x, pu.y + bob + 0.5);
    ctx.restore();
  }
}

function drawParticles(ctx, w) {
  for (const p of w.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.restore();
  }
}

function drawHUD(ctx, w) {
  const p = w.player;
  ctx.save();
  ctx.textBaseline = 'middle';
  // Score, top centre.
  ctx.fillStyle = C.text;
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(w.score).padStart(6, '0'), F.w / 2, 34);
  // Combo bar under the score.
  if (w.combo > 1 && w.comboTimer > 0) {
    const frac = w.comboTimer / CONFIG.combo.window;
    ctx.fillStyle = 'rgba(255, 228, 94, 0.9)';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`COMBO x${w.mult}`, F.w / 2, 66);
    ctx.fillStyle = 'rgba(255, 228, 94, 0.35)';
    ctx.fillRect(F.w / 2 - 60, 80, 120, 5);
    ctx.fillStyle = '#ffe45e';
    ctx.fillRect(F.w / 2 - 60, 80, 120 * frac, 5);
  }
  // Lives, top left (ship icons).
  ctx.textAlign = 'left';
  for (let i = 0; i < p.lives; i++) {
    const x = 28 + i * 30, y = 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    glow(ctx, C.playerGlow, 8);
    ctx.fillStyle = C.player;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, 6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = C.text;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`WAVE ${Math.max(1, w.wave)}`, F.w - 28, 30);
  // Active power-up timers, bottom left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px monospace';
  let ty = F.h - 28;
  const timers = [];
  if (p.spreadSecs > 0) timers.push(`SPREAD ${Math.ceil(p.spreadSecs)}s`);
  if (p.rapidSecs > 0) timers.push(`RAPID ${Math.ceil(p.rapidSecs)}s`);
  if (p.shieldSecs > 0) timers.push(`SHIELD ${Math.ceil(p.shieldSecs)}s`);
  for (const t of timers) {
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(t, 28, ty);
    ty -= 22;
  }
  ctx.restore();
}

function centreText(ctx, lines) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = 0;
  for (const l of lines) {
    ctx.font = l.font;
    ctx.fillStyle = l.color;
    if (l.glow) { ctx.shadowColor = l.glow; ctx.shadowBlur = l.blur || 18; }
    else ctx.shadowBlur = 0;
    ctx.fillText(l.text, F.w / 2, l.y);
    y = l.y;
  }
  ctx.restore();
  return y;
}

export function drawTitle(ctx, w) {
  centreText(ctx, [
    { text: 'NOVA DRIFT', y: 250, font: 'bold 84px monospace', color: '#5ef2ff', glow: '#5ef2ff', blur: 26 },
    { text: 'a neon twin-stick arena shooter', y: 310, font: '20px monospace', color: C.dim },
    { text: 'WASD / arrows — fly      mouse — aim      click / Space — fire', y: 400, font: '18px monospace', color: C.text },
    { text: 'Shift / right-click — dash      P — pause      M — mute      R — restart', y: 432, font: '18px monospace', color: C.text },
    { text: 'Chain kills for combo x8. Grab power-ups. Survive the waves.', y: 464, font: '18px monospace', color: C.dim },
    { text: 'CLICK TO START', y: 540, font: 'bold 26px monospace', color: '#ffe45e', glow: '#ffe45e', blur: 14 },
  ]);
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 16, 0.62)';
  ctx.fillRect(0, 0, F.w, F.h);
  centreText(ctx, [
    { text: 'PAUSED', y: 330, font: 'bold 64px monospace', color: C.text, glow: '#5ef2ff', blur: 20 },
    { text: 'P to resume — R to restart', y: 400, font: '18px monospace', color: C.dim },
  ]);
  ctx.restore();
}

export function drawGameOver(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 16, 0.66)';
  ctx.fillRect(0, 0, F.w, F.h);
  centreText(ctx, [
    { text: 'GAME OVER', y: 280, font: 'bold 72px monospace', color: '#ff5e6e', glow: '#ff5e6e', blur: 24 },
    { text: `FINAL SCORE  ${w.score}`, y: 360, font: 'bold 30px monospace', color: C.text },
    { text: `WAVE ${Math.max(1, w.wave)}  —  ${w.stats.kills} KILLS`, y: 402, font: '18px monospace', color: C.dim },
    { text: 'PRESS R TO FLY AGAIN', y: 480, font: 'bold 22px monospace', color: '#ffe45e', glow: '#ffe45e', blur: 12 },
  ]);
  ctx.restore();
}

export function drawWorld(ctx, w) {
  ctx.save();
  if (w.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  drawBackground(ctx, w);
  drawPowerups(ctx, w);
  for (const e of w.enemies) drawEnemy(ctx, e);
  drawBullets(ctx, w);
  if (w.mode !== 'title' && w.mode !== 'gameover') drawPlayer(ctx, w);
  drawParticles(ctx, w);
  ctx.restore();

  if (w.mode === 'playing' || w.mode === 'paused') drawHUD(ctx, w);
  if (w.waveBanner > 0 && w.mode === 'playing') {
    const a = Math.min(1, w.waveBanner);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px monospace';
    ctx.fillStyle = '#ffe45e';
    ctx.shadowColor = '#ffe45e';
    ctx.shadowBlur = 18;
    ctx.fillText(`WAVE ${w.wave}`, F.w / 2, 190);
    ctx.restore();
  }
  if (w.mode === 'title') drawTitle(ctx, w);
  if (w.mode === 'paused') drawPaused(ctx);
  if (w.mode === 'gameover') drawGameOver(ctx, w);
}
