// TUMBLEWORKS — mouse and keyboard input.
// One clear job: turn browser events into game-space coordinates and a small
// set of intents (pointer down/move/up, key presses, wheel) the main loop reads.
// No game logic lives here: the loop decides what each intent does.

export function createInputState(canvas) {
  const state = {
    pointerX: 0,
    pointerY: 0,
    pointerDown: false,
    dragStartX: 0,
    dragStartY: 0,
    dragging: false,
    keys: new Set(),
    spaceHeld: false,
    wheelDelta: 0,
    clicked: null, // {x, y} set once per pointerdown, cleared by the loop
    released: null, // {x, y} set once per pointerup, cleared by the loop
  };

  function toGameSpace(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameSpace(event);
    state.pointerX = p.x;
    state.pointerY = p.y;
    state.pointerDown = true;
    state.dragStartX = p.x;
    state.dragStartY = p.y;
    state.dragging = false;
    state.clicked = { x: p.x, y: p.y };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameSpace(event);
    state.pointerX = p.x;
    state.pointerY = p.y;
    if (state.pointerDown) {
      const moved = Math.hypot(p.x - state.dragStartX, p.y - state.dragStartY);
      if (moved > 8) state.dragging = true;
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const p = toGameSpace(event);
    state.pointerX = p.x;
    state.pointerY = p.y;
    state.pointerDown = false;
    state.released = { x: p.x, y: p.y };
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    state.wheelDelta += event.deltaY;
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    state.keys.add(event.key.toLowerCase());
    if (event.key === ' ') {
      state.spaceHeld = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.key.toLowerCase());
    if (event.key === ' ') state.spaceHeld = false;
  });

  window.addEventListener('blur', () => {
    state.keys.clear();
    state.spaceHeld = false;
    state.pointerDown = false;
  });

  return state;
}

/** True once for the frame the key was pressed; the loop clears it. */
export function consumeKey(state, key) {
  if (state.keys.has(key.toLowerCase())) {
    state.keys.delete(key.toLowerCase());
    return true;
  }
  return false;
}
