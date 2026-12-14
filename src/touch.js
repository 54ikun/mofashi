// Touch uses the same frame input as the keyboard and controller. Each finger owns its control
// until it lifts, so moving the camera cannot release the casting finger or steal the stick.
export function createTouchControls(root, { forced = false, disabled = false } = {}) {
  const device = document.documentElement;
  const stick = root?.querySelector('[data-touch="move"]');
  const pointers = new Map(), held = new Set(), hits = new Set();
  let enabled = !disabled && (forced || matchMedia('(pointer: coarse)').matches), active = false;
  let stickMode = 'static';
  if (root) root.dataset.stickMode = stickMode;
  let x = 0, y = 0, dx = 0, dy = 0, interrupted = false;
  const paint = (sx, sy) => {
    stick?.style.setProperty('--stick-x', `${sx}px`);
    stick?.style.setProperty('--stick-y', `${sy}px`);
  };
  const resetStick = () => {
    x = y = 0;
    paint(0, 0);
    stick?.style.removeProperty('--stick-origin-x');
    stick?.style.removeProperty('--stick-origin-y');
  };
  const activate = () => device.classList.toggle('touch-mode', enabled);
  activate();
  // A touch-capable laptop with a mouse starts in desktop mode, until the first actual touch.
  addEventListener('pointerdown', (event) => {
    if (!enabled && !disabled && event.pointerType === 'touch') { enabled = true; activate(); api.onEnable?.(); }
  }, true);

  function nudge(event, finger) {
    if (finger.action === 'move') {
      const sx = event.clientX - finger.cx, sy = event.clientY - finger.cy;
      const length = Math.hypot(sx, sy), edge = Math.min(length / finger.radius, 1);
      const strength = Math.max(0, (edge - 0.12) / 0.88);
      x = length ? sx / length * strength : 0;
      y = length ? -sy / length * strength : 0;
      paint(length ? sx / length * edge * finger.radius : 0, length ? sy / length * edge * finger.radius : 0);
      return;
    }
    if (finger.action === 'look' || (finger.action === 'cast' && !held.has('look'))) {
      dx += event.clientX - finger.lastX;
      dy += event.clientY - finger.lastY;
    }
    finger.lastX = event.clientX; finger.lastY = event.clientY;
  }

  root?.addEventListener('pointerdown', (event) => {
    if (!active || (event.pointerType !== 'touch' && !forced)) return;
    const target = event.target.closest?.('[data-touch]');
    if (!target || target.disabled || target.hidden || event.button !== 0) return;
    let action = target.dataset.touch;
    let rect;
    const floating = stickMode === 'dynamic' && action === 'look' && stick;
    if (floating && !held.has('move')) {
      // Reserve only the lower-left part of the aim surface. Other controls keep their own hit targets.
      rect = stick.getBoundingClientRect();
      const area = root.getBoundingClientRect();
      if (event.clientX >= rect.left - 10 && event.clientX < area.left + area.width / 2 &&
          event.clientY >= Math.max(area.top + area.height / 2, rect.top - rect.height * .7) &&
          event.clientY <= rect.bottom) action = 'move';
    }
    // No compatibility mouse events here; native clicks still work in the menus and book.
    event.preventDefault();
    if (held.has(action)) return;
    api.onUse?.();
    const pressed = action === 'move' ? stick : action === 'look' ? null : target;
    const finger = { action, target, pressed, lastX: event.clientX, lastY: event.clientY };
    if (action === 'move') {
      rect ??= stick.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      Object.assign(finger, { cx: floating ? event.clientX : cx, cy: floating ? event.clientY : cy,
        radius: Math.max(1, Math.min(rect.width, rect.height) * 0.34) });
      if (floating) {
        // The input stays centred on the finger; clamp the artwork so it stays in the left half, above the spell bar.
        const area = root.getBoundingClientRect();
        const right = Math.max(cx, area.left + area.width / 2 - rect.width / 2);
        stick.style.setProperty('--stick-origin-x', `${Math.min(right, Math.max(cx, finger.cx)) - cx}px`);
        stick.style.setProperty('--stick-origin-y', `${Math.min(cy, finger.cy) - cy}px`);
      }
      nudge(event, finger);
    }
    pointers.set(event.pointerId, finger); held.add(action); hits.add(action);
    if (pressed) pressed.dataset.pressed = '';
    target.setPointerCapture?.(event.pointerId);
  }, { passive: false });

  root?.addEventListener('pointermove', (event) => {
    const finger = pointers.get(event.pointerId);
    if (finger) nudge(event, finger);
  });

  function end(event) {
    const finger = pointers.get(event.pointerId);
    if (!finger) return;
    if (event.type === 'pointerup' && finger.action !== 'move') nudge(event, finger);
    else if (event.type !== 'pointerup') {
      hits.delete(finger.action);
      if (finger.action === 'cast') interrupted = true;
    }
    pointers.delete(event.pointerId); held.delete(finger.action);
    if (finger.pressed) delete finger.pressed.dataset.pressed;
    if (finger.action === 'move') resetStick();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) root?.addEventListener(event, end);
  // Native keyboard/assistive activation of the HUD's button elements.
  root?.addEventListener('click', (event) => {
    const action = event.target.closest?.('button[data-touch]')?.dataset.touch;
    if (active && action && event.detail === 0) hits.add(action);
  });

  function clear() {
    const fingers = [...pointers];
    held.clear(); hits.clear(); pointers.clear();
    dx = dy = 0; interrupted = false; resetStick();
    for (const [id, finger] of fingers) {
      if (finger.pressed) delete finger.pressed.dataset.pressed;
      if (finger.target.hasPointerCapture?.(id)) finger.target.releasePointerCapture(id);
    }
  }
  const cancel = () => { const wasCasting = held.has('cast') || hits.has('cast'); clear(); interrupted = wasCasting; };
  addEventListener('blur', cancel);
  screen.orientation?.addEventListener?.('change', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });

  const api = {
    get enabled() { return enabled; },
    setStickMode(mode) {
      const next = mode === 'dynamic' ? 'dynamic' : 'static';
      if (!root || next === stickMode) return;
      cancel();
      stickMode = root.dataset.stickMode = next;
    },
    setActive(on) {
      const next = Boolean(root && enabled && on);
      if (next === active) return;
      active = next; root.hidden = !active;
      if (!active) clear();
    },
    reset: clear,
    read() {
      if (!active) return null;
      const frame = { x, y, dx, dy, interrupted, held: new Set(held), hits: new Set(hits) };
      dx = dy = 0; interrupted = false; hits.clear();
      return frame;
    },
  };
  return api;
}
