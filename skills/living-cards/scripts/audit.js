// Runs inside a dashboard page. Reports what a person would call broken; shadow roots included.
export function audit() {
  const all = [], problems = new Set();
  const walk = (root) => { for (const e of root.querySelectorAll('*')) { all.push(e); if (e.shadowRoot) walk(e.shadowRoot); } };
  walk(document);
  const view = all.find((e) => e.localName === 'hui-view-container') || all.find((e) => e.localName === 'hui-view');
  if (!view) return { problems: [], height: 0, cards: 0, living: 0 };
  const parent = (e) => e.assignedSlot || e.parentElement || e.getRootNode().host;
  const up = (e, test) => { for (let p = e; p; p = parent(p)) { if (test(p)) return p; if (p === view) return null; } return null; };
  const inside = (e) => up(e, (p) => p === view);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !up(e, (p) => { const s = getComputedStyle(p); return s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05; }); };
  const rect = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  const name = (e) => { const c = up(e, (p) => /-(card|orb)$/.test(p.localName || '') && !['ha-card', 'hui-card'].includes(p.localName)); const k = c?._config || c?.config || {}; return `${c?.localName || e.localName}${k.name || k.entity ? ` (${k.name || k.entity})` : ''}`; };
  const add = (kind, e, text) => problems.add(`${kind} | ${name(e)} | ${text}`);
  let cards = 0, living = 0, height = 0;
  for (const e of all) {
    // Pages of a swipe card wait outside the screen on purpose.
    if (!inside(e) || !visible(e) || up(e, (p) => p.localName === 'swipe-card')) continue;
    const r = e.getBoundingClientRect();
    if (e.localName.startsWith('living-')) living++;
    if (/^hui-(error-card|warning)/.test(e.localName)) add('ERROR CARD', e, (e.shadowRoot?.textContent || e.textContent).trim().slice(-160));
    if (e.localName === 'ha-card') {
      cards++;
      height = Math.max(height, r.bottom + scrollY);
      if (r.right > innerWidth + 2 || r.left < -2) add('OFF SCREEN', e, rect(e));
    }
    const text = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (!/[\p{L}\p{N}]/u.test(text) || /^(style|script)$/.test(e.localName)) continue;
    if (/\b(undefined|NaN|null|unavailable|unknown)\b|\[object/i.test(text)) add('ODD VALUE', e, `"${text.slice(0, 80)}"`);
    // A row that scrolls sideways on purpose is neither cut nor an overflow.
    if (up(e, (p) => ['auto', 'scroll'].includes(getComputedStyle(p).overflowX))) continue;
    if (getComputedStyle(e).overflowX !== 'visible' && e.clientWidth && e.scrollWidth > e.clientWidth + 1) add('CUT TEXT', e, `"${text.slice(0, 60)}" ${e.clientWidth}/${e.scrollWidth}`);
    const card = up(e, (p) => p.localName === 'ha-card');
    if (!card) continue;
    const c = card.getBoundingClientRect();
    if (r.right > c.right + 3 || r.left < c.left - 3 || r.bottom > c.bottom + 3 || r.top < c.top - 3) add('OUT OF CARD', e, `"${text.slice(0, 50)}" ${rect(e)} card ${rect(card)}`);
  }
  return { problems: [...problems], height: Math.ceil(height), cards, living };
}
