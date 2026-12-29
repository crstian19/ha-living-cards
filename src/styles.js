export const COLORS = { heat: '255,112,67', wash: '33,150,243', spin: '0,188,212', cook: '255,120,30', water: '3,169,244', run: '76,175,80', done: '76,175,80', off: '158,158,158', lost: '219,68,55', dry: '33,150,243', idle: '255,152,0', clothes: '171,71,188', full: '219,68,55', warm: '255,112,67', ready: '255,152,0' };

export const orbHtml = (icon) => `<div class="orb"><div class="water"></div><div class="fx"><i></i><i></i><i></i><i></i><i></i></div><ha-icon icon="${icon}"></ha-icon></div>`;

export const ORB_STYLE = `
  .orb{position:relative;flex:none;width:76px;height:76px;border-radius:50%;overflow:hidden;isolation:isolate;background:rgba(127,127,127,.1);box-shadow:inset 0 0 0 1px rgba(127,127,127,.22);transition:box-shadow .6s}
  .on .orb,.p-done .orb{box-shadow:inset 0 0 0 2px rgba(var(--c),.65)}
  .orb ha-icon{position:absolute;inset:0;margin:auto;width:42px;height:42px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:42px;color:#9e9e9e;opacity:.7;transform-origin:50% 55%;transition:color .6s}
  .on ha-icon,.p-done ha-icon{color:var(--primary-text-color);opacity:1}
  .water{position:absolute;left:-60%;width:220%;height:220%;top:calc(100% - var(--level));border-radius:41%;background:rgba(var(--c),.5);opacity:0;transition:top 1s ease,opacity .6s,background .6s}
  .fx{position:absolute;inset:0;pointer-events:none} .fx i{position:absolute;display:block;opacity:0}
  .p-wash .water,.p-heat .water,.p-spin .water,.p-water .water{opacity:1;animation:turn 5s linear infinite}
  .p-water .water{animation-duration:11s} .p-spin .water{animation-duration:1.4s}
  .p-wash ha-icon,.p-heat ha-icon{animation:rock 1.5s ease-in-out infinite}
  .p-spin ha-icon{animation:rattle .22s linear infinite}
  .p-spin .orb::after{content:'';position:absolute;inset:5px;border-radius:50%;border:3px solid transparent;border-top-color:rgb(var(--c));border-bottom-color:rgba(var(--c),.45);animation:turn .7s linear infinite}
  .p-wash .fx i,.p-heat .fx i,.p-water .fx i{bottom:3px;width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.7);box-shadow:0 0 0 1px rgba(var(--c),.55);animation:rise 2.2s ease-in infinite}
  .p-water .fx i{animation-duration:4.5s} .p-heat .fx i{animation-duration:1.3s}
  .fx i:nth-child(1){left:22%} .fx i:nth-child(2){left:42%;animation-delay:.5s!important;scale:.7} .fx i:nth-child(3){left:60%;animation-delay:1s!important} .fx i:nth-child(4){left:74%;animation-delay:.3s!important;scale:.6} .fx i:nth-child(5){left:32%;animation-delay:1.4s!important;scale:.8}
  .p-cook .orb{background:radial-gradient(circle at 50% 105%,rgba(255,60,0,.75),rgba(var(--c),.38) 45%,transparent 78%),rgba(127,127,127,.1);animation:ember 1.3s ease-in-out infinite alternate}
  .p-cook ha-icon{animation:shake .5s ease-in-out infinite}
  .p-cook .fx i{bottom:6px;width:5px;height:24px;border-radius:5px;background:linear-gradient(0deg,transparent,rgba(255,190,120,.95),transparent);animation:steam 1.8s ease-out infinite}
  .p-warm .orb{background:radial-gradient(circle at 50% 105%,rgba(255,60,0,.6),rgba(var(--c),.32) 50%,transparent 80%),rgba(127,127,127,.1);animation:ember 2.6s ease-in-out infinite alternate}
  .p-warm .fx i{bottom:6px;width:5px;height:24px;border-radius:5px;background:linear-gradient(0deg,transparent,rgba(255,150,80,.95),transparent);animation:steam 2.8s ease-out infinite}
  .p-run ha-icon{animation:shake 1.2s ease-in-out infinite}
  .p-done .water{opacity:.45} .p-done .orb{animation:breathe 4s ease-in-out infinite}
  @keyframes turn{to{transform:rotate(360deg)}}
  @keyframes rock{0%,100%{transform:rotate(0)}25%{transform:rotate(9deg) translateY(-2px)}75%{transform:rotate(-9deg) translateY(2px)}}
  @keyframes rattle{0%,100%{transform:translate(0,0)}25%{transform:translate(1.5px,-1.5px) rotate(2deg)}50%{transform:translate(-1.5px,1px)}75%{transform:translate(1px,1.5px) rotate(-2deg)}}
  @keyframes shake{0%,100%{transform:rotate(0)}25%{transform:rotate(3deg) translateY(-1px)}75%{transform:rotate(-3deg) translateY(1px)}}
  @keyframes rise{0%{transform:translateY(6px);opacity:0}25%{opacity:1}85%{opacity:.9}100%{transform:translateY(calc(var(--rise,20px) * -1));opacity:0}}
  @keyframes steam{0%{transform:translateY(12px) scaleY(.6);opacity:0}40%{opacity:.95}100%{transform:translateY(-46px) scaleY(1.2);opacity:0}}
  @keyframes ember{from{box-shadow:inset 0 0 0 2px rgba(var(--c),.5),inset 0 -8px 16px rgba(255,60,0,.25)}to{box-shadow:inset 0 0 0 2px rgba(var(--c),.95),inset 0 -16px 26px rgba(255,60,0,.65)}}
  @keyframes breathe{50%{opacity:.55}}
  @keyframes blink{50%{opacity:.35}}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}`;

// Without this the icon sits on a line of text, and the height of that line depends on the font.
export const ICON_STYLE = 'ha-icon{display:flex;align-items:center;justify-content:center}';

export const STYLE = `
  ${ICON_STYLE}
  ha-card{position:relative;padding:16px 20px;cursor:pointer;overflow:hidden;color:var(--primary-text-color);--c:158,158,158;--level:0%}
  ha-card>*{position:relative}
  .glow{position:absolute!important;inset:0;pointer-events:none;opacity:0;transition:opacity 1s;background:radial-gradient(circle at calc(100% - 58px) 82px,rgba(var(--c),.28),transparent 62%)}
  .on .glow{opacity:1;animation:breathe 4s ease-in-out infinite} .p-done .glow{opacity:.6}
  .pill{display:inline-flex;align-items:center;gap:7px;max-width:100%;box-sizing:border-box;padding:4px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(var(--c),.16);transition:background .6s}
  .pill::before{content:'';flex:none;width:8px;height:8px;border-radius:50%;background:rgb(var(--c))}
  .on .pill::before{animation:blink 1.6s ease-in-out infinite}
  .main{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 12px}
  .name{font-size:14px;font-weight:500} .w{font-size:2.6em;line-height:1.15;font-weight:700;opacity:.4;white-space:nowrap} .on .w{opacity:1} .w small{font-size:.45em;margin-left:4px}
  .top{display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-bottom:5px}
  .bar{position:relative;height:14px;border-radius:7px;overflow:hidden;background:rgba(127,127,127,.16)} .bar i{position:absolute;top:0;bottom:0;min-width:2px;background:#4caf50}
  .ticks{position:relative;height:14px;margin:3px 0 10px;font-size:10px;opacity:.6} .ticks span{position:absolute;transform:translateX(-50%)}
  .cells{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px} .cells div{display:flex;flex-direction:column;align-items:center;padding:7px 4px;border-radius:12px;background:rgba(127,127,127,.09)}
  .cells b{font-size:14px;white-space:nowrap} .cells span{font-size:11px;opacity:.7}`;

export const RANGE_STYLE = `
  input{-webkit-appearance:none;appearance:none;width:100%;margin:0;height:28px;background:none;cursor:pointer;touch-action:pan-y;outline-offset:2px}
  input::-webkit-slider-runnable-track{height:8px;border-radius:5px;background:linear-gradient(90deg,rgb(var(--c)) var(--v),rgba(127,127,127,.25) var(--v))} input::-moz-range-track{height:8px;border-radius:5px;background:linear-gradient(90deg,rgb(var(--c)) var(--v),rgba(127,127,127,.25) var(--v))}
  input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:rgb(var(--c));border:3px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.35)} input::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:rgb(var(--c));border:3px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.35)}`;

export const BUTTON_STYLE = `
  button,select{all:unset;box-sizing:border-box;cursor:pointer;min-width:0;height:44px;display:flex;align-items:center;justify-content:center;gap:7px;border-radius:14px;font-size:13px;font-weight:600;background:rgba(127,127,127,.12);-webkit-tap-highlight-color:transparent;--mdc-icon-size:21px}
  button:focus-visible,select:focus-visible{outline:2px solid rgb(var(--c))} button:active{background:rgba(var(--c),.35)} button.sel{background:rgba(var(--c),.85);color:#fff} button[disabled],select[disabled]{opacity:.35;cursor:default;pointer-events:none}`;
