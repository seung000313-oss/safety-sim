export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const keyed = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>'); // 핵심어 강조
export const live = (t) => { $('#live').textContent = t; };
export const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const ln = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  back: `<path d="M15 5l-7 7 7 7" ${ln}/>`, calc: `<path d="M5 3h14v18H5zM8 7h8M8 12h.1M12 12h.1M16 12h.1M8 16h.1M12 16h.1M16 16h.1" ${ln}/>`, menu: `<path d="M4 7h16M4 12h16M4 17h10" ${ln}/>`, close: `<path d="M6 6l12 12M18 6L6 18" ${ln}/>`, ok: `<path d="M5 13l5 5 9-11" ${ln}/>`, no: `<path d="M6 6l12 12M18 6L6 18" ${ln}/>`,
  book: `<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11" ${ln}/>`, redo: `<path d="M5 12a7 7 0 1 1 2 5M5 18v-5h5" ${ln}/>`, people: `<circle cx="9" cy="8" r="3.500" ${ln}/><path d="M3 20c0-5 12-5 12 0M16 5a3.500 3.500 0 0 1 0 6.500M18 15c2 .6 3 2 3 5" ${ln}/>`,
  chart: `<path d="M5 20V11M12 20V5M19 20v-6" ${ln}/>`, gear: `<path d="M4 7h9M17 7h3M4 17h3M11 17h9" ${ln}/><circle cx="15" cy="7" r="2.200" ${ln}/><circle cx="9" cy="17" r="2.200" ${ln}/>`, bulb: `<path d="M9 18h6M10 21h4M8.500 15C5 12 6 4 12 4s7 8 3.500 11z" ${ln}/>`, lock: `<rect x="5" y="11" width="14" height="9" rx="2" ${ln}/><path d="M8 11V8a4 4 0 0 1 8 0v3" ${ln}/>`,
  up: `<path d="M12 19V5M6 11l6-6 6 6" ${ln}/>`, down: `<path d="M12 5v14M6 13l6 6 6-6" ${ln}/>`, left: `<path d="M19 12H5M11 6l-6 6 6 6" ${ln}/>`, right: `<path d="M5 12h14M13 6l6 6-6 6" ${ln}/>`,
  heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" fill="currentColor"/>', star: '<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z" fill="currentColor"/>', cup: `<path d="M5 9h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 10h2a2 2 0 0 1 0 5h-2M9 3v3M13 3v3" ${ln}/>`, alert: `<path d="M12 4l9 16H3zM12 10v5M12 17.500v.1" ${ln}/>`,
  home: `<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6" ${ln}/>`, save: `<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" ${ln}/>`, flag: `<path d="M6 21V4h12l-3 4 3 4H6" ${ln}/>`, play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', link: `<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" ${ln}/>`,
  veil: `<path d="M9 18h6M10 21h4M8.500 15C5 12 6 4 12 4s7 8 3.500 11z" ${ln}/>`, cut: `<path d="M4 6h10M4 12h7M4 18h5M14 13l6 6M20 13l-6 6" ${ln}/>`, guard: `<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z" ${ln}/>`, retry: `<path d="M5 12a7 7 0 1 1 2 5M5 18v-5h5" ${ln}/>`, swap: `<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" ${ln}/>`, heal: `<path d="M12 5v14M5 12h14" ${ln}/>`,
  permit: `<path d="M5 3h14v18H5zM8 8h8M8 12h5" ${ln}/><circle cx="15" cy="16" r="3" ${ln}/>`, safe: `<rect x="4" y="4" width="16" height="16" ${ln}/><circle cx="12" cy="12" r="4" ${ln}/><path d="M12 8v2M7 20v2M17 20v2" ${ln}/>`, pipe: `<path d="M4 9h7v11M15 20V5H4M2 7v4M9 20h8" ${ln}/>`, report: `<path d="M5 3h14v18H5zM8 8h3M8 13h8M8 17h5" ${ln}/><rect x="12" y="6" width="5" height="4" ${ln}/>`, clip: `<rect x="3" y="5" width="18" height="14" ${ln}/><path d="M10 9l5 3-5 3zM3 9h2M3 15h2M19 9h2M19 15h2" ${ln}/>`,
  cipher: `<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM15 17h4M17 15v4" ${ln}/>`, cross: `<path d="M3 9h18v5H3zM9 3h6v18H9z" ${ln}/>`, fix: `<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4" ${ln}/>`, explain: `<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5" ${ln}/>`, video: `<rect x="3" y="4" width="18" height="11" ${ln}/><path d="M10 7l5 2.500-5 2.500zM5 19h14" ${ln}/>`,
  talk: `<path d="M4 5h16v11H11l-5 4v-4H4zM8 10.500h.1M12 10.500h.1M16 10.500h.1" ${ln}/>`, auto: `<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z" ${ln}/>`,
  // 놀이 그림
  climb: `<path d="M5 21V3M19 21V3M5 8h14M5 15h14M5 15L19 8" ${ln}/>`, crane: `<path d="M4 21V4h16M4 9l5-5M16 4v6M14 14h4v4h-4zM16 10v4" ${ln}/>`, gauge: `<path d="M4 17a8.500 8.500 0 1 1 16 0M12 15l4-6" ${ln}/><circle cx="12" cy="15" r="1.500" fill="currentColor"/>`, belt: `<path d="M3 15h18M7 8h6v7H7z" ${ln}/><circle cx="6" cy="18.500" r="1.800" ${ln}/><circle cx="12" cy="18.500" r="1.800" ${ln}/><circle cx="18" cy="18.500" r="1.800" ${ln}/>`,
  wire: `<path d="M4 6h3c6 0 4 12 10 12h3M4 18h3M17 6h3" ${ln}/><circle cx="4" cy="6" r="1.500" fill="currentColor"/><circle cx="20" cy="18" r="1.500" fill="currentColor"/>`, letters: `<rect x="3" y="7" width="8" height="10" rx="1.500" ${ln}/><rect x="13" y="7" width="8" height="10" rx="1.500" ${ln}/><path d="M7 10v4M17 10v4M15.500 12h3" ${ln}/>`, radio: `<rect x="6" y="8" width="11" height="13" rx="2" ${ln}/><path d="M9 8V3M9 12h5M9 15h5M19 6a4 4 0 0 0-4-3" ${ln}/>`,
  flash: `<path d="M3 9h7l4-3v12l-4-3H3zM17 9l4-2M17 12h4M17 15l4 2" ${ln}/>`, recall: `<rect x="3" y="4" width="7" height="7" rx="1.500" ${ln}/><rect x="14" y="4" width="7" height="7" rx="1.500" ${ln}/><rect x="3" y="14" width="7" height="7" rx="1.500" ${ln}/><path d="M15.500 15.500a2 2 0 1 1 2.500 2v1.500M18 21v.1" ${ln}/>`, patrol: `<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z" ${ln}/><circle cx="12" cy="10" r="2" ${ln}/>`,
  sync: `<path d="M4 11a8 8 0 0 1 14-4l2 2M20 4v5h-5M20 13a8 8 0 0 1-14 4l-2-2M4 20v-5h5" ${ln}/>`, fire: `<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6 1.500 1 2 2 2 3 1-2 1.500-5 1.500-8z" ${ln}/>`, essay: `<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h4" ${ln}/>`,
};
export const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[n]}</svg>`;
export const stars = (n) => `<span class="st" role="img" aria-label="별 3개 중 ${n}개">${[1, 2, 3].map((i) => icon('star', i <= n ? 'on' : '')).join('')}</span>`;

const Q = new URLSearchParams(location.search);
export const PACE = Math.max(1, Math.min(20, Number(Q.get('pace')) || 1)), SEED = Q.has('seed') ? Number(Q.get('seed')) >>> 0 : null;
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 시계는 하나만 둔다. 화면이 가려지면 멈춘다
const loops = new Set(); let last = 0;
export const loop = (fn) => { loops.add(fn); return () => loops.delete(fn); };
export const loopCount = () => loops.size;
requestAnimationFrame(function tick(t) { const dt = Math.min(0.05, (t - last) / 1000) * PACE; last = t; if (!document.hidden) for (const f of [...loops]) if (loops.has(f)) f(dt); requestAnimationFrame(tick); });
export function anim(node, frames, ms, opt = {}) { // 움직임. 끝나면 이어서 진행한다
  if (!node?.animate) return Promise.resolve();
  return node.animate(frames, { duration: Math.max(1, (still() ? 1 : ms) / PACE), easing: 'ease-out', fill: 'forwards', ...opt }).finished.catch(() => {});
}
// 상단 막대. 어느 화면에서나 같은 자리에 있다
export function top(html, first = false) { const t = $('#top'); if (t.hidden) { t.hidden = false; [['home', '홈'], ['back', '뒤로'], ['save', '저장'], ['menu', '메뉴']].forEach(([i, n], k) => { $$('button', t)[k].innerHTML = `${icon(i)}<span>${n}</span>`; }); } $('.tl', t).hidden = first; $('#ttl').innerHTML = html; }
let clock = 0;
export function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(clock); clock = setTimeout(() => { e.hidden = true; }, 3200); }
