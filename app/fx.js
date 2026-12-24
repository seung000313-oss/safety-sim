// 여러 화면이 함께 쓰는 연출: 흔들림, 번쩍임, 알갱이, 멈칫(히트스톱). 움직임 줄이기를 켜면 모두 쉰다. 세기는 data/fx.json
import { $$, el, anim, loop, still, PACE } from './ui.js';
export let F = null;
export const setFx = (v) => { F = v; };
export function shake(node, power = F.shake.bad) { if (still() || !node?.isConnected) return; const s = [0, 1, -0.8, 0.55, -0.35, 0.15, 0]; anim(node, s.map((k, i) => ({ translate: `${k * power}px ${(i % 2 ? -0.5 : 0.5) * k * power}px` })), 260, { fill: 'none', easing: 'linear' }); }
export function pop(node, k = 1.12) { if (!still()) anim(node, [{ scale: 1 }, { scale: `${k} ${2 - k}`, offset: 0.25 }, { scale: `${2 - k} ${k}`, offset: 0.55 }, { scale: 1 }], 240, { fill: 'none' }); } // 눌렸다 늘어나는 탄력
export function flash(host, color = '#ffffff', ms = 260) { if (still()) return; const n = el(`<div class="blink" aria-hidden="true" style="background:${color}"></div>`); host.append(n); anim(n, [{ opacity: 0.75 }, { opacity: 0 }], ms).then(() => n.remove()); }
export const vignette = (host) => { if (still()) return; const n = el('<div class="vig" aria-hidden="true"></div>'); host.append(n); anim(n, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 620).then(() => n.remove()); }; // 다쳤을 때 가장자리가 붉어진다

const KIND = { // 색, 처음 빠르기, 중력, 남는 시간, 크기
  spark: [['#ffd400', '#ff9a4a', '#ffffff'], 150, 420, 0.5, 2], dust: [['#cfc6b4', '#a99f8c', '#e6e0d2'], 70, -10, 0.55, 3], steam: [['#ffffff', '#e3ecf2', '#cfdbe4'], 46, -90, 0.8, 4], drop: [['#0b46d8', '#7ea2ff', '#cfe0ff'], 130, 460, 0.55, 2],
  chip: [['#d3121f', '#8d2f2a', '#f0b0aa'], 140, 520, 0.5, 3], paper: [['#d3121f', '#0b46d8', '#ffd400', '#ffffff'], 210, 150, 1.5, 3],
};
export function bits(host) { // 알갱이 판. 화면 하나에 하나만 두고, 알갱이가 없으면 시계를 돌리지 않는다
  let cv = null, g, off = null, list = [], seed = 77; const Z = 3, rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, stop = () => { off?.(); off = null; list = []; cv?.remove(); cv = null; };
  const step = (dt) => { if (!cv.isConnected) return stop(); g.clearRect(0, 0, cv.width, cv.height); list = list.filter((b) => (b.t -= dt) > 0); if (!list.length) return stop(); for (const b of list) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - dt * 1.4; if (b.t < 0.18 && Math.floor(b.t * 40) % 2) continue; g.fillStyle = b.c; g.fillRect(Math.round(b.x / Z), Math.round(b.y / Z), b.s, b.s); } };
  return { stop, burst(x, y, kind, n) { if (still()) return; if (!cv) { cv = el('<canvas class="pfx" aria-hidden="true"></canvas>'); cv.width = Math.ceil(host.clientWidth / Z); cv.height = Math.ceil(host.clientHeight / Z); g = cv.getContext('2d'); host.append(cv); off = loop(step); } const [cs, v, gr, t, s] = KIND[kind]; for (let i = 0; i < n && list.length < F.bits.max; i++) { const a = rnd() * 6.283, k = v * (0.45 + rnd() * 0.75); list.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k * (gr > 0 ? 0.8 : 0.4) - (gr > 0 ? v * 0.45 : 0), g: gr, t: t * (0.6 + rnd() * 0.6), c: cs[Math.floor(rnd() * cs.length)], s: 1 + Math.floor(rnd() * s) }); } },
    at(node, kind, n, low = false) { const r = node.getBoundingClientRect(), h = host.getBoundingClientRect(); this.burst(r.left + r.width / 2 - h.left, (low ? r.bottom : r.top + r.height / 2) - h.top, kind, n); } };
}
export function freeze(host, sec = F.stop) { // 맞는 순간 화면의 움직임을 잠깐 붙잡는다. 놓는 함수를 돌려준다
  if (still() || !sec) return () => {}; const l = host.getAnimations({ subtree: true }).filter((a) => a.playState === 'running'); l.forEach((a) => a.pause()); let done = false; const go = () => { if (done) return; done = true; clearTimeout(id); l.forEach((a) => { if (a.playState === 'paused') a.play(); }); }, id = setTimeout(go, sec * 1000 / PACE); return go;
}
export const fresh = (root, seen, sel) => $$(sel, root).filter((e) => !seen.has(e) && (seen.add(e), e.clientWidth > 24)).slice(0, 4); // 이번에 새로 판정된 칸만
