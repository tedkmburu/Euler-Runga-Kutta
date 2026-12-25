const Flight = (() => {
  const dt = 1 / 30, gravity = 840, impulse = -264;
  const slope = state => ({y: state.v, v: gravity});
  const advance = (state, k, h) => ({y: state.y + h*k.y, v: state.v + h*k.v});

  function euler(state, h = dt) {
    return advance(state, slope(state), h);
  }

  function rk4(state, h = dt) {
    const a = slope(state);
    const b = slope(advance(state, a, h/2));
    const c = slope(advance(state, b, h/2));
    const d = slope(advance(state, c, h));
    const average = key => (a[key] + 2*b[key] + 2*c[key] + d[key])/6;
    return advance(state, {y: average('y'), v: average('v')}, h);
  }

  // Each gate has a 72 px shaft and two wider, 30 px tall rims.
  function collision(x, y, gate, radius = 16) {
    const dx = Math.abs(x - gate.x);
    const clearance = gate.gap/2 - Math.abs(y - gate.y);
    const rimDistance = Math.max(clearance, -clearance-30, 0);
    return Math.hypot(Math.max(dx-44, 0), rimDistance) <= radius ||
      Math.hypot(Math.max(dx-36, 0), Math.max(clearance+30, 0)) <= radius;
  }
  return {dt, impulse, euler, rk4, collision};
})();
if (typeof module !== 'undefined') module.exports = Flight;
