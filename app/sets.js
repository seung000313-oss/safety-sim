// 놀이마다 다른 실내 세트. 화면 비율에 따라 옆이 잘려도 어색하지 않게 되풀이되는 무늬로 그린다
import { backdrop, pixel } from './scene.js';
import { el, anim, still } from './ui.js';
const R = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`, rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const wood = (a, b, c) => R(0, 0, 420, 300, a) + rep(8, (i) => R(0, i * 40, 420, 2, b) + R((i * 137) % 420, i * 40, 2, 40, b) + R((i * 137 + 210) % 420, i * 40, 2, 40, b) + rep(4, (k) => R((i * 71 + k * 113) % 400, i * 40 + 10 + (k * 7) % 22, 34 + k * 8, 2, c)));
const hall = (wall, rib, floor, edge) => R(0, 0, 420, 300, wall) + rep(8, (i) => R(i * 56 + 10, 0, 8, 250, rib)) + R(0, 236, 420, 6, edge) + R(0, 242, 420, 60, floor) + rep(11, (i) => R(i * 42 - 6, 242, 2, 60, edge));
const SET = {
  desk: () => wood('#c9a982', '#a88660', '#bb9870'),
  slate: () => wood('#8494a8', '#6d7d92', '#7a8a9e'),
  panel: () => R(0, 0, 420, 300, '#737f95') + rep(4, (i) => R(i * 140 - 70, 0, 4, 300, '#5b667b') + R(i * 140 - 66, 0, 2, 300, '#8f9ab0') + rep(6, (k) => R(i * 140 - 58, 14 + k * 54, 6, 6, '#5b667b') + R(i * 140 + 58, 14 + k * 54, 6, 6, '#5b667b'))) + rep(3, (i) => rep(5, (k) => R(i * 140 - 24, 24 + k * 10, 48, 4, '#5b667b'))) + R(0, 262, 420, 38, '#4a5468') + rep(12, (i) => `<path d="M${i * 40} 262h20l-14 14h-20z" fill="#d8b640"/>`),
  boiler: () => hall('#a9b0bb', '#9ba3af', '#8a8f98', '#7b818c') + rep(2, (i) => R(0, 34 + i * 40, 420, 18, i ? '#7f98a8' : '#a88474') + R(0, 34 + i * 40, 420, 4, i ? '#a0b6c4' : '#c5a496') + rep(5, (k) => R(k * 96 + 20 + i * 40, 30 + i * 40, 10, 26, '#5f6a78'))),
  factory: () => hall('#b7bdc6', '#a7aeb9', '#8d949e', '#7b828d') + rep(7, (i) => R(i * 64 + 6, 60, 46, 60, '#dfe9ee') + R(i * 64 + 6, 88, 46, 3, '#8e97a3') + R(i * 64 + 27, 60, 3, 60, '#8e97a3')) + rep(16, (i) => `<path d="M${i * 28} 26l14 -20 14 20" fill="none" stroke="#7b828d" stroke-width="4"/>`) + R(0, 24, 420, 6, '#7b828d') + R(0, 2, 420, 5, '#7b828d'),
  night: () => hall('#2a3048', '#232840', '#1d2136', '#181b2d') + rep(4, (i) => R(i * 110 + 20, 40, 60, 90, '#1d2238') + R(i * 110 + 24, 44, 52, 82, '#333b5c')),
  studio: () => R(0, 0, 420, 300, '#4c5a6e') + rep(11, (i) => rep(8, (k) => ((i + k) % 2 ? R(i * 40 - 10, k * 40, 38, 38, '#56657b') : rep(4, (j) => R(i * 40 - 10 + j * 10, k * 40, 6, 38, '#445164'))))),
  watch: () => R(0, 0, 420, 300, '#3b4458') + rep(7, (i) => rep(5, (k) => R(i * 64 - 14, k * 60 + 6, 58, 48, '#2f3749') + R(i * 64 - 10, k * 60 + 10, 50, 40, (i * 3 + k) % 4 ? '#46526a' : '#526582'))),
  class: () => R(0, 0, 420, 300, '#dcd6c6') + rep(12, (i) => R(i * 36, 0, 2, 220, '#cfc8b6')) + R(0, 214, 420, 8, '#a08a68') + R(0, 222, 420, 80, '#b79f7a') + rep(9, (i) => R(i * 50 - 12, 222, 2, 80, '#a08a68')),
  grid: () => R(0, 0, 420, 300, '#c6d0de') + rep(22, (i) => R(i * 20, 0, 1, 300, '#b3bfd0')) + rep(16, (i) => R(0, i * 20, 420, 1, '#b3bfd0')) + rep(5, (i) => R(i * 100, 0, 2, 300, '#a3b1c4')) + rep(4, (i) => R(0, i * 100, 420, 2, '#a3b1c4')),
  shop: () => R(0, 0, 420, 300, '#b9a88c') + rep(22, (i) => rep(12, (k) => R(i * 20 + 8, k * 20 + 8, 4, 4, '#9b8a6e'))) + R(0, 244, 420, 8, '#7d6446') + R(0, 252, 420, 50, '#96795a') + rep(6, (i) => R(i * 78 + 14, 262, 50, 30, '#836849') + R(i * 78 + 33, 274, 12, 4, '#5a452d')),
  yard: () => R(0, 0, 420, 300, '#a7afb2') + rep(8, (i) => rep(6, (k) => R(i * 60 - 20 + (k % 2) * 30, k * 52, 56, 48, (i + k) % 3 ? '#b0b8ba' : '#aab2b5'))),
};
const OF = { gauge: 'boiler', pipe: 'boiler', belt: 'factory', wire: 'panel', letters: 'shop', recall: 'shop', radio: 'studio', flash: 'night', patrol: 'yard', permit: 'desk', report: 'desk', fix: 'desk', essay: 'desk', safe: 'slate', cipher: 'slate', cross: 'grid', clip: 'watch', video: 'watch', explain: 'class' };
export const setOf = (game, zone) => (OF[game] ? `<div class="bgs">${pixel('set-' + OF[game], `<svg viewBox="0 0 420 300">${SET[OF[game]]()}</svg>`, 210, 150, 'bg px bg-set')}</div>` : backdrop(zone)); // 오르기, 인양, 불씨는 밖에서 일한다

export async function fly(from, to, ms = 170) { // 누른 조각이 놓일 자리로 날아간다. 놓인 결과는 먼저 정해져 있고 이것은 눈에 보이는 움직임이다
  if (still() || !from || !to) return; const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), n = el(`<i class="flyer" aria-hidden="true" style="left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px"></i>`); n.textContent = from.textContent; n.style.font = getComputedStyle(from).font; document.body.append(n);
  const at = to.firstElementChild ?? to; anim(at, [{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], ms, { fill: 'none' });
  await anim(n, [{ transform: 'none' }, { transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) * 0.5}px,${(b.top + b.height / 2 - a.top - a.height / 2) * 0.5 - 22}px) scale(1.1)`, offset: 0.5 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.92)` }], ms, { easing: 'ease-in' }); n.remove();
}
const px = (s) => s.split('/').map((r, y) => [...r].map((k, x) => (k === '.' ? '' : `<path d="M${x} ${y}h1v1h-1z" fill="${{ k: '#1b1a3a', w: '#ffffff', g: '#cfd7e6', s: '#f3c9a5', d: '#dca27c', b: '#4c3a30', r: '#d3121f', n: '#2f9e5b', o: '#f08a3a', y: '#ffd400', u: '#7ea2ff' }[k]}"/>`)).join('')).join('');
const HEAD = '......kkkkkk....../....kkwwwwwwkk..../...kwwwwnnwwwwk.../..kwwwwnnnnwwwwk../..kwwwwwnnwwwwgk../.kwwwwwwwwwwwwggk./.kkkkkkkkkkkkkkkk./..kbbssssssssbbk../..kbssssssssssbk..';
const FACE = { calm: ['..kssksssssskssk../..kssksssssskssk../..kssssssssssssk../...ksssskksssssk../....ksssssssskk...', ''], ask: ['..kskkssssskkssk../..kssksssssskssk../..kssssssssssssk../...kssssskkssssk../....kssssskkskk...', 'uu'], happy: ['..kskkssssskkssk../..kksskssskssksk../..kddssssssssddk../...ksskkkkkssssk../....ksskkkssskk...', ''] };
export const novice = (m = 'calm') => `<svg class="nov" viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true">${px(`${HEAD}/${FACE[m][0]}/.....kssssssk...../...kkooossoookk.../..kooywoooowyook../..kooywoooowyook..`)}</svg>`; // 교육을 받는 수습생
