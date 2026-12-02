// NOVA DRIFT — tuning constants. One place for every number the game uses.
export const CONFIG = {
  field: { w: 1280, h: 720 },

  player: {
    radius: 14,
    accel: 2600,
    maxSpeed: 430,
    drag: 0.86,
    fireRate: 8,
    bulletSpeed: 760,
    bulletRadius: 4,
    bulletLife: 1.1,
    dashSpeed: 980,
    dashTime: 0.13,
    dashCooldown: 1.1,
    dashInvuln: 0.28,
    hitInvuln: 1.6,
    lives: 3,
    maxLives: 5,
  },

  enemies: {
    darter:   { radius: 13, hp: 1,  speed: 175, score: 10,  color: '#ff4d6d', glow: '#ff4d6d' },
    weaver:   { radius: 15, hp: 2,  speed: 115, score: 20,  color: '#ffb020', glow: '#ffb020' },
    splitter: { radius: 18, hp: 3,  speed: 82,  score: 30,  color: '#7dff5e', glow: '#7dff5e' },
    bulwark:  { radius: 44, hp: 12, speed: 56,  score: 100, color: '#35c8ff', glow: '#35c8ff' },
  },

  weaver: { shootEvery: 2.2, bulletSpeed: 265, bulletRadius: 5 },
  bulwark: { shootEvery: 1.8, bulletSpeed: 240, bulletRadius: 6, spread: 0.42 },

  combo: { window: 2.5, maxMult: 8 },
  powerup: { dropChance: 0.08, spreadSecs: 10, rapidSecs: 10, shieldSecs: 15, fallSpeed: 70, radius: 13, magnet: 130 },

  wave: { spawnEvery: 0.7, clearBonus: 50, breather: 2.0 },

  fx: { shake: 14, slowmo: 0.3, slowmoSecs: 0.45, particleLife: 0.7 },

  colors: {
    bg: '#05050f',
    grid: 'rgba(90, 120, 255, 0.10)',
    star: 'rgba(200, 220, 255, 0.8)',
    player: '#5ef2ff',
    playerGlow: '#5ef2ff',
    bullet: '#ffe45e',
    bulletGlow: '#ffe45e',
    ebullet: '#ff7ad9',
    ebulletGlow: '#ff7ad9',
    text: '#eaf6ff',
    dim: '#8fa8c8',
    danger: '#ff5e6e',
  },
};
