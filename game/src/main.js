// Boot and game loop. ?shot=<scene>&seed=<n> renders one deterministic
// frame for a screenshot; otherwise this is the interactive game.
import { CONFIG } from './config.js';
import { AudioSys } from './audio.js';
import { createInput } from './input.js';
import { createWorld, startGame, update, timeScale } from './world.js';
import { drawWorld } from './render.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const audio = new AudioSys();
const input = createInput(canvas);
const world = createWorld(seed, audio);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.field.w, window.innerHeight / CONFIG.field.h);
  canvas.style.width = `${Math.floor(CONFIG.field.w * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.field.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// --- deterministic screenshot mode ---
if (shot) {
  setupShot(world, shot);
  // Settle the scene with a fixed number of steps, then render once.
  const steps = shot === 'play' || shot === 'wave' ? 40 : 12;
  const fakeInput = {
    moveVec: () => ({ x: 0, y: 0 }),
    firing: () => false,
    dashPressed: false,
    mouseX: world.player.x + 200,
    mouseY: world.player.y - 80,
  };
  for (let i = 0; i < steps; i++) update(world, 1 / 60, fakeInput);
  drawWorld(ctx, world);
  document.title = `NOVA DRIFT — shot ${shot}`;
  window.__shotReady = true;
} else {
  // --- interactive game ---
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const edges = input.consumeEdges();
    if (edges.mute) audio.setMuted(!audio.muted);

    if (world.mode === 'title') {
      audio.ensure();
      if (edges.any) startGame(world);
      drawWorld(ctx, world);
      return;
    }
    if (edges.restart && (world.mode === 'gameover' || world.mode === 'paused')) {
      startGame(world);
    }
    if (edges.pause && world.mode === 'playing') {
      world.mode = 'paused';
    } else if (edges.pause && world.mode === 'paused') {
      world.mode = 'playing';
    }
    if (world.mode === 'paused') {
      drawWorld(ctx, world);
      return;
    }
    if (world.mode === 'gameover') {
      drawWorld(ctx, world);
      return;
    }

    // Playing: fixed-step updates with slow-mo scaling.
    input.dashPressed = edges.dash;
    acc += dt * timeScale(world);
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      update(world, STEP, input);
      acc -= STEP;
      guard++;
    }
    input.dashPressed = false;
    drawWorld(ctx, world);
  }
  requestAnimationFrame(frame);
}
