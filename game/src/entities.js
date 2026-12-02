// Entity factories and per-type movement. Entities are plain objects;
// the world owns the lists and the collisions.
import { CONFIG } from './config.js';

const E = CONFIG.enemies;

export function makePlayer(x, y) {
  return {
    kind: 'player',
    x, y, vx: 0, vy: 0,
    angle: 0,
    radius: CONFIG.player.radius,
    lives: CONFIG.player.lives,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    fireCooldown: 0,
    spreadSecs: 0,
    rapidSecs: 0,
    shieldSecs: 0,
  };
}

export function makeEnemy(kind, x, y, rng) {
  const s = E[kind];
  return {
    kind,
    x, y, vx: 0, vy: 0,
    hp: s.hp,
    radius: s.radius,
    score: s.score,
    color: s.color,
    speed: s.speed,
    t: rng ? rng.range(0, 10) : 0,
    shootTimer: rng ? rng.range(1, 2.4) : 2,
    wobble: rng ? rng.range(0, Math.PI * 2) : 0,
    hitFlash: 0,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    kind: 'bullet',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: CONFIG.player.bulletRadius,
    life: CONFIG.player.bulletLife,
  };
}

export function makeEBullet(x, y, angle, speed) {
  return {
    kind: 'ebullet',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 5,
    life: 4,
  };
}

export function makePowerup(type, x, y) {
  return { kind: 'powerup', type, x, y, vy: CONFIG.powerup.fallSpeed, radius: CONFIG.powerup.radius, t: 0 };
}

export function makeParticles(x, y, color, n, rng) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rng.angle();
    const sp = rng.range(40, 320);
    out.push({
      kind: 'particle', x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: rng.range(0.3, CONFIG.fx.particleLife),
      maxLife: CONFIG.fx.particleLife,
      color,
      size: rng.range(1.5, 4),
    });
  }
  return out;
}

// Steer an enemy toward the player and apply its movement pattern.
// Returns enemy bullets it fires (empty array usually).
export function updateEnemy(e, player, dt, rng) {
  const fired = [];
  e.t += dt;
  if (e.hitFlash > 0) e.hitFlash -= dt;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = dx / d, ny = dy / d;

  if (e.kind === 'darter') {
    e.vx += nx * e.speed * 3.2 * dt;
    e.vy += ny * e.speed * 3.2 * dt;
  } else if (e.kind === 'weaver') {
    // Sine wobble across the approach direction.
    const wob = Math.sin(e.t * 3.1 + e.wobble) * 0.9;
    const px = -ny, py = nx;
    e.vx += (nx * e.speed + px * wob * e.speed) * 2.4 * dt;
    e.vy += (ny * e.speed + py * wob * e.speed) * 2.4 * dt;
    e.shootTimer -= dt;
    if (e.shootTimer <= 0 && d < 560) {
      e.shootTimer = CONFIG.weaver.shootEvery * rng.range(0.85, 1.2);
      fired.push(makeEBullet(e.x, e.y, Math.atan2(dy, dx), CONFIG.weaver.bulletSpeed));
    }
  } else if (e.kind === 'splitter') {
    e.vx += nx * e.speed * 2.0 * dt;
    e.vy += ny * e.speed * 2.0 * dt;
  } else if (e.kind === 'bulwark') {
    // Slow advance; pauses to fire a 3-way spread.
    e.vx += nx * e.speed * 1.6 * dt;
    e.vy += ny * e.speed * 1.6 * dt;
    e.shootTimer -= dt;
    if (e.shootTimer <= 0 && d < 640) {
      e.shootTimer = CONFIG.bulwark.shootEvery;
      const base = Math.atan2(dy, dx);
      for (const off of [-CONFIG.bulwark.spread, 0, CONFIG.bulwark.spread]) {
        fired.push(makeEBullet(e.x, e.y, base + off, CONFIG.bulwark.bulletSpeed));
      }
    }
  }

  // Soft speed cap + integrate.
  const sp = Math.hypot(e.vx, e.vy);
  const cap = e.speed * 1.6;
  if (sp > cap) { e.vx = (e.vx / sp) * cap; e.vy = (e.vy / sp) * cap; }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  return fired;
}

export function updateBullet(b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.life -= dt;
  return b.life > 0;
}

export function updatePowerup(p, dt, player) {
  p.t += dt;
  // Drift down, then magnet toward the player when close.
  const dx = player.x - p.x, dy = player.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < CONFIG.powerup.magnet) {
    p.x += (dx / d) * 260 * dt;
    p.y += (dy / d) * 260 * dt;
  } else {
    p.y += p.vy * dt;
  }
  return p.y < CONFIG.field.h + 30;
}

export function updateParticle(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.vx *= 0.96;
  p.vy *= 0.96;
  p.life -= dt;
  return p.life > 0;
}
