// Stellar Drift — keyboard and mouse: WASD or arrows to thrust, hold Space
// (or hold the mouse button) to mine, E to dock, M for the star chart, 1-6
// to buy an upgrade while docked, Tab to switch station tabs, R to restart.
export const ACTION_CONFIRM = 1;
export const ACTION_DOCK = 2;
export const ACTION_MAP = 4;

export function createInput(canvas) {
  const keys = new Set();
  const actions = { value: 0 };
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;
  let buyIndex = -1;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'Enter') actions.value |= ACTION_CONFIRM;
    if (key === 'e') actions.value |= ACTION_DOCK;
    if (key === 'm') actions.value |= ACTION_MAP;
    if (key >= '1' && key <= '6') buyIndex = Number(key) - 1;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (event) => {
    mouseDown = true;
    mouseX = event.clientX; mouseY = event.clientY;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  window.addEventListener('mousemove', (event) => { mouseX = event.clientX; mouseY = event.clientY; });

  // Thrust from keys, or toward the mouse while it is held (click-to-fly).
  function thrust() {
    let ax = 0;
    let ay = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) ax -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) ax += 1;
    if (keys.has('w') || keys.has('ArrowUp')) ay -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) ay += 1;
    if (ax === 0 && ay === 0 && mouseDown) {
      const rect = canvas.getBoundingClientRect();
      const dx = mouseX - rect.left - rect.width / 2;
      const dy = mouseY - rect.top - rect.height / 2;
      const len = Math.hypot(dx, dy);
      if (len > 30) { ax = dx / len; ay = dy / len; }
    }
    return { ax, ay };
  }

  return {
    thrust,
    mining() { return keys.has(' ') || mouseDown; },
    takeActions() {
      const value = actions.value;
      actions.value = 0;
      return value;
    },
    takeBuyIndex() {
      const value = buyIndex;
      buyIndex = -1;
      return value;
    },
    tabPressed() { return keys.has('Tab'); },
    restartPressed() { return keys.has('r'); },
    clearKeys() { keys.clear(); },
  };
}
