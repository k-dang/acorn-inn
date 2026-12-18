// The only world transform is translation in viewport pixels, then paper scale.
function enableCanvas(view, paper, onChange = () => {}) {
  const { min, max, abs, hypot } = Math;
  const clamp = (n, a, b) => min(b, max(a, n));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0, height = 0, pw = 0, ph = 0;
  let x = 0, y = 0, scale = 1, fitScale = 1;
  let animation = 0, fitting = false;
  const getState = () => ({ x, y, scale, fit: fitScale });
  const limit = s => clamp(s, min(.35, fitScale * .8), max(2, fitScale * 1.4));

  function bound(offset, size, extent) {
    const visible = min(144, size * .3, extent * .5);
    return clamp(offset, visible - extent, size - visible);
  }
  function draw(tx, ty, s) {
    scale = s;
    x = bound(tx, width, pw * s);
    y = bound(ty, height, ph * s);
    paper.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    onChange(getState());
  }
  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    fitting = false;
  }
  function fly(tx, ty, s, toFit = false) {
    stop();
    if (reduced.matches) return draw(tx, ty, s);
    const start = getState(), began = performance.now();
    fitting = toFit;
    function frame(now) {
      const t = clamp((now - began) / 260, 0, 1);
      const ease = 1 - (1 - t) ** 3;
      draw(start.x + (tx - start.x) * ease, start.y + (ty - start.y) * ease,
        start.scale + (s - start.scale) * ease);
      if (t < 1) animation = requestAnimationFrame(frame);
      else stop();
    }
    animation = requestAnimationFrame(frame);
  }

  function centerAt(cx, cy) {
    stop();
    draw(width / 2 - cx * scale, height / 2 - cy * scale, scale);
  }
  function fit() {
    fly((width - pw * fitScale) / 2, (height - ph * fitScale) / 2, fitScale, true);
  }
  function focus(element) {
    const rect = element.getBoundingClientRect();
    const sheet = paper.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const cx = (rect.left + rect.width / 2 - sheet.left) / scale;
    const cy = (rect.top + rect.height / 2 - sheet.top) / scale;
    const s = limit(min(max(1.5, fitScale),
      (width - 72) * scale / rect.width, (height - 72) * scale / rect.height));
    fly(width / 2 - cx * s, height / 2 - cy * s, s);
  }
  function zoom(factor) {
    const s = limit(scale * factor);
    fly(width / 2 - (width / 2 - x) * s / scale,
        height / 2 - (height / 2 - y) * s / scale, s);
  }
  function resize() {
    const w = view.clientWidth, h = view.clientHeight;
    const a = paper.offsetWidth, b = paper.offsetHeight;
    if (!w || !h || !a || !b || (w === width && h === height && a === pw && b === ph)) return;
    const cx = (width / 2 - x) / scale, cy = (height / 2 - y) / scale;
    // The portrait board moves the groups. Coordinates on the old paper no longer line up.
    const keepFit = !width || a !== pw || b !== ph || fitting || (abs(scale - fitScale) < 1e-6 &&
      abs(cx - pw / 2) < .5 && abs(cy - ph / 2) < .5);
    stop();
    width = w; height = h; pw = a; ph = b;
    fitScale = min(1.3, max(1, w - 40) / a, max(1, h - 40) / b);
    const s = keepFit ? fitScale : limit(scale);
    draw(w / 2 - (keepFit ? a / 2 : cx) * s, h / 2 - (keepFit ? b / 2 : cy) * s, s);
  }

  function local(e) {
    const r = view.getBoundingClientRect();
    return { x: e.clientX - r.left - view.clientLeft, y: e.clientY - r.top - view.clientTop };
  }
  // Preserve the paper coordinate under the original cursor or pinch midpoint.
  function anchor(from, to, ratio) {
    const s = limit(scale * ratio);
    draw(to.x - (from.x - x) * s / scale, to.y - (from.y - y) * s / scale, s);
  }

  let trackpadUntil = -1;
  view.addEventListener('wheel', e => {
    e.preventDefault();
    stop();
    const { deltaX: dx, deltaY: dy, deltaMode } = e;
    // Browsers expose no wheel device ID. Group fine pixel deltas into a swipe.
    if (!e.ctrlKey && !deltaMode && (dx || abs(dy) < 40 || !Number.isInteger(dy))) {
      trackpadUntil = e.timeStamp + 140;
    }
    if (!e.ctrlKey && !deltaMode && e.timeStamp < trackpadUntil) {
      draw(x - dx, y - dy, scale);
    } else {
      const p = local(e);
      const pixels = dy * (deltaMode === 1 ? 24 : deltaMode === 2 ? 240 : 1);
      const speed = e.ctrlKey && abs(pixels) < 40 ? .012 : .002;
      anchor(p, p, Math.exp(clamp(-pixels * speed, -.5, .5)));
    }
  }, { passive: false });

  const points = new Map();
  let last, dragging = false, blockClick = false;
  function sample() {
    const [a, b] = points.values();
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: max(1, hypot(a.x - b.x, a.y - b.y)) } : a;
  }
  function startDrag() {
    dragging = blockClick = true;
    view.classList.add('panning');
  }
  function move(e) {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, local(e));
    const p = sample();
    if (!dragging) {
      if (hypot(p.x - last.x, p.y - last.y) < 5) return;
      startDrag();
    }
    anchor(last, p, p.d ? p.d / last.d : 1);
    last = p;
  }
  function end(e) {
    if (!points.has(e.pointerId)) return;
    if (e.type === 'pointerup') move(e);
    points.delete(e.pointerId);
    if (points.size) last = sample();
    else {
      dragging = false;
      view.classList.remove('panning');
    }
  }
  view.style.userSelect = view.style.webkitUserSelect = 'none';
  view.addEventListener('dragstart', e => e.preventDefault());
  view.addEventListener('pointerdown', e => {
    if (e.button > 1 || points.size >= 2) return;
    stop();
    if (!points.size) blockClick = false;
    if (e.button === 1) e.preventDefault();
    // Capturing on the pressed element preserves native link and button taps.
    if (e.isTrusted) e.target.setPointerCapture(e.pointerId);
    points.set(e.pointerId, local(e));
    last = sample();
    if (points.size > 1) startDrag();
  });
  view.addEventListener('pointermove', move);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    view.addEventListener(type, end);
  }
  for (const type of ['click', 'auxclick']) {
    view.addEventListener(type, e => {
      if (!blockClick || !e.detail) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(view);
  observer.observe(paper);
  resize();
  return { fit, focus, zoom, centerAt, getState };
}
