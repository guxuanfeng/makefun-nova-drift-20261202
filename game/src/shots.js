// Deterministic screenshot scenes. Each scene builds a fixed world state
// from the world's seeded RNG, so the same seed renders the same frame.
import { CONFIG } from './config.js';
import { makeEnemy, makeBullet, makePowerup, makeParticles } from './entities.js';
import { startWave } from './world.js';

const F = CONFIG.field;

// Place an enemy at a deterministic spot inside the field.
function place(w, kind, fx, fy) {
  const e = makeEnemy(kind, F.w * fx, F.h * fy, w.rng);
  e.vx = w.rng.range(-40, 40);
  e.vy = w.rng.range(-40, 40);
  w.enemies.push(e);
  return e;
}

export function setupShot(w, scene) {
  const p = w.player;
  if (scene === 'start') {
    w.mode = 'title';
    // A few drifters behind the title for life.
    place(w, 'darter', 0.2, 0.3);
    place(w, 'weaver', 0.8, 0.25);
    place(w, 'splitter', 0.75, 0.7);
    place(w, 'darter', 0.15, 0.75);
    return;
  }

  if (scene === 'play') {
    w.mode = 'playing';
    w.wave = 3;
    w.score = 1250;
    w.combo = 4; w.mult = 4; w.comboTimer = 1.8;
    p.x = F.w * 0.46; p.y = F.h * 0.55;
    p.angle = -0.4;
    p.lives = 3;
    place(w, 'darter', 0.62, 0.38);
    place(w, 'darter', 0.7, 0.62);
    place(w, 'weaver', 0.78, 0.3);
    place(w, 'splitter', 0.3, 0.28);
    place(w, 'darter', 0.24, 0.66);
    place(w, 'weaver', 0.58, 0.78);
    // Bullets already in flight toward the pack.
    w.bullets.push(makeBullet(p.x + 30, p.y - 8, -0.4, CONFIG.player.bulletSpeed));
    w.bullets.push(makeBullet(p.x + 44, p.y + 2, -0.28, CONFIG.player.bulletSpeed));
    w.bullets.push(makeBullet(p.x + 18, p.y + 14, -0.55, CONFIG.player.bulletSpeed));
    w.powerups.push(makePowerup('spread', F.w * 0.36, F.h * 0.32));
    w.particles.push(...makeParticles(F.w * 0.66, F.h * 0.45, '#ff4d6d', 10, w.rng));
    startWave(w, 3);
    // Keep the spawned queue from adding more during the shot.
    w.spawnQueue = [];
    return;
  }

  if (scene === 'wave') {
    w.mode = 'playing';
    w.wave = 5;
    w.score = 2400;
    w.combo = 2; w.mult = 2; w.comboTimer = 1.2;
    p.x = F.w * 0.4; p.y = F.h * 0.6;
    p.angle = -0.9;
    p.lives = 2;
    const boss = makeEnemy('bulwark', F.w * 0.68, F.h * 0.38, w.rng);
    boss.hp = 8;
    w.enemies.push(boss);
    place(w, 'darter', 0.8, 0.6);
    place(w, 'weaver', 0.56, 0.24);
    place(w, 'splitter', 0.24, 0.34);
    w.bullets.push(makeBullet(p.x + 30, p.y - 10, -0.9, CONFIG.player.bulletSpeed));
    w.bullets.push(makeBullet(p.x + 40, p.y + 4, -0.75, CONFIG.player.bulletSpeed));
    w.particles.push(...makeParticles(F.w * 0.6, F.h * 0.42, '#35c8ff', 12, w.rng));
    w.waveBanner = 1.6;
    w.spawnQueue = [];
    return;
  }

  if (scene === 'end') {
    w.mode = 'gameover';
    w.wave = 6;
    w.score = 3870;
    w.stats.kills = 87;
    p.lives = 0;
    p.x = F.w * 0.5; p.y = F.h * 0.55;
    place(w, 'darter', 0.24, 0.3);
    place(w, 'weaver', 0.76, 0.32);
    place(w, 'splitter', 0.7, 0.72);
    w.particles.push(...makeParticles(F.w * 0.5, F.h * 0.55, '#5ef2ff', 26, w.rng));
    return;
  }

  w.mode = 'title';
}
