// Keyboard + mouse state. The world reads this each tick; the game loop
// owns the one-shot actions (pause, mute, restart, dash) via edge events.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    // Edge-triggered actions, consumed by the loop (set true on press).
    dashPressed: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    anyPressed: false,
  };

  const toGame = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / Math.max(1, r.width);
    const sy = canvas.height / Math.max(1, r.height);
    return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy };
  };

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    state.anyPressed = true;
    if (k === 'Shift') state.dashPressed = true;
    if (k === 'p' || k === 'Escape') state.pausePressed = true;
    if (k === 'm') state.mutePressed = true;
    if (k === 'r') state.restartPressed = true;
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.delete(k);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) state.mouseDown = true;
    if (e.button === 2) state.dashPressed = true;
    state.anyPressed = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Movement vector from WASD / arrows, normalised.
  state.moveVec = () => {
    let x = 0, y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  };

  state.firing = () => state.mouseDown || keys.has(' ');

  state.consumeEdges = () => {
    const e = {
      dash: state.dashPressed,
      pause: state.pausePressed,
      mute: state.mutePressed,
      restart: state.restartPressed,
      any: state.anyPressed,
    };
    state.dashPressed = false;
    state.pausePressed = false;
    state.mutePressed = false;
    state.restartPressed = false;
    state.anyPressed = false;
    return e;
  };

  return state;
}
