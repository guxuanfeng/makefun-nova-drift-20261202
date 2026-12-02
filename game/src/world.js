// Game state: the world, its waves, collisions, scoring and combo.
// The world owns every list; render only reads it.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import {
  makePlayer, makeEnemy, makeBullet, makeEBullet, makePowerup, makeParticles,
  updateEnemy, updateBullet, updatePowerup, updateParticle,
} from './entities.js';

const F = CONFIG.field;

export function waveComp(n) {
  const list = [];
  const darters = 4 + 2 * n;
  const weavers = Math.max(0, n - 1);
  const splitters = Math.max(0, Math.floor((n - 1) / 2));
  for (let i = 0; i < darters; i++) list.push('darter');
  for (let i = 0; i < weavers; i++) list.push('weaver');
  for (let i = 0; i < splitters; i++) list.push('splitter');
  if (n % 5 === 0) list.push('bulwark');
  return list;
}

export function createWorld(seed, audio) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng.range(0, F.w), y: rng.range(0, F.h), r: rng.range(0.5, 1.8), tw: rng.range(0, Math.PI * 2) });
  }
  const w = {
    seed, rng, audio: audio || null,
    mode: 'title',
    time: 0,
    player: makePlayer(F.w / 2, F.h / 2),
    enemies: [], bullets: [], ebullets: [], powerups: [], particles: [],
    score: 0,
    combo: 0, comboTimer: 0, mult: 1,
    wave: 0,
    spawnQueue: [], spawnTimer: 0,
    breather: 0, waveBanner: 0,
    slowmoTimer: 0, shake: 0,
    stars,
    stats: { kills: 0, shots: 0 },
  };
  return w;
}

function edgePoint(w) {
  const side = w.rng.int(0, 3);
  const m = 30;
  if (side === 0) return { x: w.rng.range(0, F.w), y: -m };
  if (side === 1) return { x: F.w + m, y: w.rng.range(0, F.h) };
  if (side === 2) return { x: w.rng.range(0, F.w), y: F.h + m };
  return { x: -m, y: w.rng.range(0, F.h) };
}

export function startWave(w, n) {
  w.wave = n;
  w.spawnQueue = waveComp(n);
  // Shuffle (seeded), boss last so minions come first.
  const boss = w.spawnQueue.filter((k) => k === 'bulwark');
  const rest = w.spawnQueue.filter((k) => k !== 'bulwark');
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(w.rng.next() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  w.spawnQueue = [...rest, ...boss];
  w.spawnTimer = 0.4;
  w.waveBanner = 2.0;
}

export function startGame(w) {
  w.mode = 'playing';
  w.score = 0;
  w.combo = 0; w.comboTimer = 0; w.mult = 1;
  w.enemies = []; w.bullets = []; w.ebullets = []; w.powerups = []; w.particles = [];
  w.player = makePlayer(F.w / 2, F.h / 2);
  w.slowmoTimer = 0; w.shake = 0;
  startWave(w, 1);
}

function addScore(w, base) {
  const gained = base * w.mult;
  w.score += gained;
  return gained;
}

function dropPowerup(w, x, y, force) {
  if (!force && !w.rng.chance(CONFIG.powerup.dropChance)) return;
  const type = w.rng.pick(['spread', 'rapid', 'shield', 'life']);
  w.powerups.push(makePowerup(type, x, y));
}

function killEnemy(w, e, idx) {
  w.enemies.splice(idx, 1);
  w.stats.kills++;
  // Combo: chain kills inside the window.
  w.combo = w.comboTimer > 0 ? w.combo + 1 : 1;
  w.comboTimer = CONFIG.combo.window;
  w.mult = Math.min(CONFIG.combo.maxMult, Math.max(1, w.combo));
  addScore(w, e.score);
  w.particles.push(...makeParticles(e.x, e.y, e.color, e.kind === 'bulwark' ? 40 : 14, w.rng));
  if (w.audio) w.audio.enemyDie();
  if (e.kind === 'splitter') {
    if (w.audio) w.audio.splitterPop();
    for (let i = 0; i < 3; i++) {
      const d = makeEnemy('darter', e.x + w.rng.range(-16, 16), e.y + w.rng.range(-16, 16), w.rng);
      d.vx = w.rng.range(-140, 140);
      d.vy = w.rng.range(-140, 140);
      w.enemies.push(d);
    }
  }
  if (e.kind === 'bulwark') {
    dropPowerup(w, e.x, e.y, true);
    w.shake = Math.max(w.shake, 10);
  } else {
    dropPowerup(w, e.x, e.y, false);
  }
}

function damagePlayer(w) {
  const p = w.player;
  if (p.invuln > 0 || w.mode !== 'playing') return;
  if (p.shieldSecs > 0) {
    p.shieldSecs = 0;
    p.invuln = 0.9;
    w.particles.push(...makeParticles(p.x, p.y, '#9fd8ff', 22, w.rng));
    if (w.audio) w.audio.bossHit();
    return;
  }
  p.lives -= 1;
  p.invuln = CONFIG.player.hitInvuln;
  w.combo = 0; w.comboTimer = 0; w.mult = 1;
  w.slowmoTimer = CONFIG.fx.slowmoSecs;
  w.shake = CONFIG.fx.shake;
  w.particles.push(...makeParticles(p.x, p.y, CONFIG.colors.player, 30, w.rng));
  if (w.audio) w.audio.playerHit();
  if (p.lives <= 0) {
    w.mode = 'gameover';
    if (w.audio) w.audio.gameOver();
  }
}

function applyPowerup(w, type) {
  const p = w.player;
  if (type === 'spread') p.spreadSecs = CONFIG.powerup.spreadSecs;
  else if (type === 'rapid') p.rapidSecs = CONFIG.powerup.rapidSecs;
  else if (type === 'shield') p.shieldSecs = CONFIG.powerup.shieldSecs;
  else if (type === 'life') p.lives = Math.min(CONFIG.player.maxLives, p.lives + 1);
  if (w.audio) w.audio.powerup();
}

export function timeScale(w) {
  return w.slowmoTimer > 0 ? CONFIG.fx.slowmo : 1;
}

export function update(w, dt, input) {
  if (w.mode !== 'playing') return;
  w.time += dt;
  if (w.slowmoTimer > 0) w.slowmoTimer -= dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);
  if (w.comboTimer > 0) {
    w.comboTimer -= dt;
    if (w.comboTimer <= 0) { w.combo = 0; w.mult = 1; }
  }
  if (w.waveBanner > 0) w.waveBanner -= dt;

  const p = w.player;
  if (p.invuln > 0) p.invuln -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.fireCooldown > 0) p.fireCooldown -= dt;
  if (p.spreadSecs > 0) p.spreadSecs -= dt;
  if (p.rapidSecs > 0) p.rapidSecs -= dt;
  if (p.shieldSecs > 0) p.shieldSecs -= dt;

  // --- aim + dash (dash moves the player in the same frame it triggers) ---
  const mv = input.moveVec();
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
  if (input.dashPressed && p.dashCooldown <= 0 && p.dashTime <= 0) {
    const dx = mv.x !== 0 || mv.y !== 0 ? mv.x : Math.cos(p.angle);
    const dy = mv.x !== 0 || mv.y !== 0 ? mv.y : Math.sin(p.angle);
    const len = Math.hypot(dx, dy) || 1;
    p.vx = (dx / len) * CONFIG.player.dashSpeed;
    p.vy = (dy / len) * CONFIG.player.dashSpeed;
    p.dashTime = CONFIG.player.dashTime;
    p.dashCooldown = CONFIG.player.dashCooldown;
    p.invuln = Math.max(p.invuln, CONFIG.player.dashInvuln);
    if (w.audio) w.audio.dash();
  }

  // --- player movement ---
  const dashing = p.dashTime > 0;
  if (dashing) {
    p.dashTime -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  } else {
    p.vx += mv.x * CONFIG.player.accel * dt;
    p.vy += mv.y * CONFIG.player.accel * dt;
    p.vx *= Math.pow(CONFIG.player.drag, dt * 60);
    p.vy *= Math.pow(CONFIG.player.drag, dt * 60);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > CONFIG.player.maxSpeed) {
      p.vx = (p.vx / sp) * CONFIG.player.maxSpeed;
      p.vy = (p.vy / sp) * CONFIG.player.maxSpeed;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  p.x = Math.max(p.radius, Math.min(F.w - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(F.h - p.radius, p.y));

  // --- player fire ---
  if (input.firing() && p.fireCooldown <= 0) {
    const rate = CONFIG.player.fireRate * (p.rapidSecs > 0 ? 2 : 1);
    p.fireCooldown = 1 / rate;
    const angles = p.spreadSecs > 0 ? [-0.14, 0, 0.14] : [0];
    for (const off of angles) {
      w.bullets.push(makeBullet(
        p.x + Math.cos(p.angle) * (p.radius + 6),
        p.y + Math.sin(p.angle) * (p.radius + 6),
        p.angle + off, CONFIG.player.bulletSpeed));
    }
    w.stats.shots++;
    if (w.audio) w.audio.shoot();
  }

  // --- spawning ---
  if (w.spawnQueue.length > 0) {
    w.spawnTimer -= dt;
    if (w.spawnTimer <= 0) {
      w.spawnTimer = CONFIG.wave.spawnEvery;
      const kind = w.spawnQueue.shift();
      const pt = edgePoint(w);
      w.enemies.push(makeEnemy(kind, pt.x, pt.y, w.rng));
    }
  } else if (w.enemies.length === 0 && w.breather <= 0) {
    // Wave cleared.
    const bonus = CONFIG.wave.clearBonus * w.wave;
    w.score += bonus;
    if (w.audio) w.audio.waveClear();
    w.breather = CONFIG.wave.breather;
  }
  if (w.breather > 0) {
    w.breather -= dt;
    if (w.breather <= 0 && w.mode === 'playing') startWave(w, w.wave + 1);
  }

  // --- enemies ---
  for (const e of w.enemies) {
    const fired = updateEnemy(e, p, dt, w.rng);
    for (const b of fired) w.ebullets.push(b);
    // Keep inside the field (soft bounce at edges).
    if (e.x < e.radius) { e.x = e.radius; e.vx = Math.abs(e.vx); }
    if (e.x > F.w - e.radius) { e.x = F.w - e.radius; e.vx = -Math.abs(e.vx); }
    if (e.y < e.radius) { e.y = e.radius; e.vy = Math.abs(e.vy); }
    if (e.y > F.h - e.radius) { e.y = F.h - e.radius; e.vy = -Math.abs(e.vy); }
  }

  // --- bullets ---
  w.bullets = w.bullets.filter((b) => updateBullet(b, dt) && b.x > -20 && b.x < F.w + 20 && b.y > -20 && b.y < F.h + 20);
  w.ebullets = w.ebullets.filter((b) => updateBullet(b, dt) && b.x > -20 && b.x < F.w + 20 && b.y > -20 && b.y < F.h + 20);

  // --- bullet vs enemy ---
  for (let i = w.bullets.length - 1; i >= 0; i--) {
    const b = w.bullets[i];
    let hit = false;
    for (let j = w.enemies.length - 1; j >= 0; j--) {
      const e = w.enemies[j];
      const dx = e.x - b.x, dy = e.y - b.y;
      const rr = e.radius + b.radius;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp -= 1;
        e.hitFlash = 0.08;
        w.bullets.splice(i, 1);
        hit = true;
        if (e.hp <= 0) killEnemy(w, e, j);
        else if (w.audio) w.audio.bossHit();
        break;
      }
    }
    if (hit) continue;
  }

  // --- enemy bullets vs player ---
  for (let i = w.ebullets.length - 1; i >= 0; i--) {
    const b = w.ebullets[i];
    const dx = p.x - b.x, dy = p.y - b.y;
    const rr = p.radius + b.radius;
    if (dx * dx + dy * dy < rr * rr) {
      w.ebullets.splice(i, 1);
      damagePlayer(w);
      if (w.mode !== 'playing') return;
    }
  }

  // --- enemies vs player (contact) ---
  for (let j = w.enemies.length - 1; j >= 0; j--) {
    const e = w.enemies[j];
    const dx = p.x - e.x, dy = p.y - e.y;
    const rr = p.radius + e.radius - 2;
    if (dx * dx + dy * dy < rr * rr) {
      // Contact hurts the player and destroys the enemy (except the boss).
      if (e.kind === 'bulwark') {
        damagePlayer(w);
        if (w.mode !== 'playing') return;
        // Push the player away from the boss.
        const d = Math.hypot(dx, dy) || 1;
        p.x += (dx / d) * 30;
        p.y += (dy / d) * 30;
      } else {
        killEnemy(w, e, j);
        damagePlayer(w);
        if (w.mode !== 'playing') return;
      }
    }
  }

  // --- powerups ---
  w.powerups = w.powerups.filter((pu) => updatePowerup(pu, dt, p));
  for (let i = w.powerups.length - 1; i >= 0; i--) {
    const pu = w.powerups[i];
    const dx = p.x - pu.x, dy = p.y - pu.y;
    const rr = p.radius + pu.radius + 4;
    if (dx * dx + dy * dy < rr * rr) {
      w.powerups.splice(i, 1);
      applyPowerup(w, pu.type);
    }
  }

  // --- particles ---
  w.particles = w.particles.filter((pt) => updateParticle(pt, dt));
}
