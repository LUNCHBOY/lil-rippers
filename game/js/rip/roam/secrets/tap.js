// Tap the actual play surface. Test against the camera that drew it, so this
// works while the shot is blending and with any aspect ratio. Stick, keys and
// a captured mouse still go through Hands. Ignore taps on the ordinary UI.
// A numeric height gives (x, z) on a horizontal surface. Use { x } for
// (z, y) or { z } for (x, y) on an upright face such as the goal mouth.
export function tapPlane(api, height, accept) {
  const cam = api.kit?.app?.cam, hands = api.screen?.parts?.hands;
  if (!cam || !hands || typeof window === 'undefined') return () => {};
  const ray = cam.position.clone(),
    axis = typeof height === 'number' ? 'y' : 'x' in height ? 'x' : 'z',
    plane = axis === 'y' ? height : height[axis],
    u = axis === 'x' ? 'z' : 'x', v = axis === 'y' ? 'z' : 'y';
  function tap(e) {
    if (api.over || !hands.live || e.button !== 0 || document.pointerLockElement ||
        e.target.closest?.('button,input,.tap,.round,.menu')) return;
    ray.set(2 * e.clientX / innerWidth - 1, 1 - 2 * e.clientY / innerHeight, 0.5).unproject(cam).sub(cam.position);
    const t = (plane - cam.position[axis]) / ray[axis];
    if (!Number.isFinite(t) || t <= 0 || !accept(cam.position[u] + ray[u] * t, cam.position[v] + ray[v] * t)) return;
    hands.device = e.pointerType === 'mouse' ? 'mouse' : 'touch';
    e.preventDefault();
    e.stopPropagation();
  }
  const capture = { capture: true };
  window.addEventListener('pointerdown', tap, capture);
  return () => window.removeEventListener('pointerdown', tap, capture);
}

// Play an instrument key or tend a skewer without moving a cursor first.
export function numberKeys(api, count, hit) {
  const hands = api.screen?.parts?.hands;
  if (!hands || typeof window === 'undefined') return () => {};
  function down(e) {
    if (api.over || !hands.live || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target?.tagName === 'INPUT') return;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (!n || +n[1] > count) return;
    hands.device = 'keys';
    hit(+n[1] - 1);
  }
  window.addEventListener('keydown', down);
  return () => window.removeEventListener('keydown', down);
}
