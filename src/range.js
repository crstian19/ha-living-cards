// A touch counts for a slider when it is a tap or a sideways drag, never when it scrolls the page.
export function touchIntent(dx, dy, cancelled) {
  if (cancelled) return false;
  return Math.hypot(dx, dy) < 8 || Math.abs(dx) > Math.abs(dy) * 1.5;
}

export function bindRange(range, { preview, commit, reset }) {
  let g = null, changed = false;
  range.onclick = (e) => e.stopPropagation();
  // Dragging back to the first value fires no "change", so the end of every gesture is checked.
  const settle = () => setTimeout(() => { if (!changed) { g = null; reset(); } }, 150);
  range.onpointerdown = (e) => { changed = false; addEventListener('pointerup', settle, { once: true, capture: true }); g = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, dx: 0, dy: 0, off: false }; };
  // Coordinates of a cancel event are not reliable, so only moves update the distance.
  range.onpointermove = (e) => { if (g) { g.dx = e.clientX - g.x; g.dy = e.clientY - g.y; } };
  range.onpointercancel = () => { removeEventListener('pointerup', settle, { capture: true }); if (g) { g.off = true; const mine = g; setTimeout(() => { if (g === mine) { g = null; reset(); } }, 150); } };
  range.oninput = () => { if (!g || touchIntent(g.dx, g.dy, g.off)) preview(Number(range.value)); };
  // "change" can arrive just before the cancel or the pointer up: decide a moment later.
  range.onchange = () => { changed = true; const value = Number(range.value), mine = g; setTimeout(() => { if (mine && !touchIntent(mine.dx, mine.dy, mine.off)) reset(); else commit(value); if (g === mine) g = null; }, 60); };
}
