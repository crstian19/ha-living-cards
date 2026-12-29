import { esc } from './base.js';

// Orders that open or start something need two taps: the first one asks, the second one sends.
export const ASK_MS = 5000, TOO_SOON_MS = 350;
export const ACTION_STYLE = `
  .acts{display:flex;flex-wrap:wrap;gap:8px} .acts:empty{display:none} .acts button{flex:1 1 30%;min-width:0;height:58px;flex-direction:column;gap:3px;font-size:11.5px;padding:0 4px} .acts.two button{flex-basis:45%} .acts button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  button{position:relative} button.ask{background:rgb(230,120,0)!important;color:#fff!important} button.ask>*{visibility:hidden} button.ask::after{content:attr(data-ask);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700}`;

export function checkActions(actions) {
  if (!Array.isArray(actions)) throw new Error('actions must be a list');
  for (const a of actions) if (!a.name || !/^\w+\.\w+$/.test(a.action ?? '') || !a.entity) throw new Error('every action needs name, entity and action, such as cover.open_cover');
  return actions;
}
export const actionsHtml = (actions, t) => `<div class="acts${actions.length === 4 ? ' two' : ''}">${actions.map((a, i) => `<button data-a="${i}" data-ask="${esc(t('confirm'))}"><ha-icon icon="${esc(a.icon ?? 'mdi:gesture-tap')}"></ha-icon><span>${esc(a.name)}</span></button>`).join('')}</div>`;

export function askFirst(button, send, now = Date.now) {
  let asked = 0, timer;
  const calm = () => { clearTimeout(timer); asked = 0; button.classList.remove('ask'); };
  button.addEventListener('calm', calm);
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!asked) {
      for (const other of button.getRootNode().querySelectorAll('.ask')) other.dispatchEvent(new Event('calm'));
      asked = now();
      button.classList.add('ask');
      timer = setTimeout(calm, ASK_MS);
    } else if (now() - asked > TOO_SOON_MS) { calm(); send(); } // a double tap is one tap
  });
}
export function bindActions(card, actions) {
  card.shadowRoot.querySelectorAll('[data-a]').forEach((button) => {
    const a = actions[button.dataset.a], [domain, service] = a.action.split('.');
    askFirst(button, () => card._hass.callService(domain, service, { ...a.data }, { entity_id: a.entity }));
  });
}
export function renderActions(card, actions) {
  card.shadowRoot.querySelectorAll('[data-a]').forEach((button) => {
    const a = actions[button.dataset.a], state = card._hass.states[a.entity]?.state;
    button.disabled = state === undefined || state === 'unavailable';
    button.classList.toggle('sel', a.action.endsWith('.toggle') && state === 'on');
  });
}
