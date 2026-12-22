// Pan and zoom the generated PCB or schematic without modifying the design.
export function installDiagramNavigation(stage, image) {
  if (!stage || !image) return null;
  let x = 0, y = 0, scale = 1;
  const points = new Map();
  image.draggable = false;
  stage.style.touchAction = 'none';
  function draw() { image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')'; }
  function reset() { x = y = 0; scale = 1; draw(); }
  function zoom(factor, clientX, clientY) {
    const r = stage.getBoundingClientRect(), ax = clientX - r.left - r.width / 2, ay = clientY - r.top - r.height / 2;
    const next = Math.max(.25, Math.min(20, scale * factor)), ratio = next / scale;
    x = ax - (ax - x) * ratio; y = ay - (ay - y) * ratio; scale = next; draw();
  }
  stage.addEventListener('pointerdown', e => {
    e.preventDefault(); stage.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
  });
  stage.addEventListener('pointermove', e => {
    const old = points.get(e.pointerId); if (!old) return;
    const now = [e.clientX, e.clientY], other = [...points].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(old[0] - other[0], old[1] - other[1]), after = Math.hypot(now[0] - other[0], now[1] - other[1]);
      x += (now[0] - old[0]) / 2; y += (now[1] - old[1]) / 2;
      if (before > 3 && after > 3) zoom(after / before, (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
    } else { x += now[0] - old[0]; y += now[1] - old[1]; }
    points.set(e.pointerId, now); draw();
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) stage.addEventListener(event, e => points.delete(e.pointerId));
  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1;
    if (e.ctrlKey || stage.dataset.navigation === 'mouse') zoom(Math.exp(Math.max(-2, Math.min(2, -e.deltaY * unit * .001))), e.clientX, e.clientY);
    else { x -= e.deltaX * unit; y -= e.deltaY * unit; draw(); }
  }, { passive:false });
  let previousScale = 1;
  stage.addEventListener('gesturestart', e => { e.preventDefault(); previousScale = e.scale || 1; }, { passive:false });
  stage.addEventListener('gesturechange', e => {
    e.preventDefault(); const next = e.scale || 1, r = stage.getBoundingClientRect();
    zoom(next / previousScale, e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2); previousScale = next;
  }, { passive:false });
  stage.addEventListener('gestureend', e => { e.preventDefault(); previousScale = 1; }, { passive:false });
  return { reset };
}
