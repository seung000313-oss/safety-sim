// 시작 화면. 세 사람이 제목 두 줄 사이에 선다. 누르면 최근 진행 상황이 뜬다
import { esc, icon } from './ui.js';
import { portrait } from './art.js';
import { pixel } from './scene.js';
import { backdrop } from './backdrop.js';
import { findSub, tally } from '../core/stage.js';
import { crisisOf } from '../core/crisis.js';
const man = (who, x, y, h, n, name) => `<g class="opman" style="--n:${n}">${portrait(who, { cls: 'opwho' }).replace('<svg', `<svg x="${x}" y="${y}" width="${h * 0.62}" height="${h}"`)}</g>`;
const word = (t, x, y, w, size) => `<text x="${x}" y="${y}" font-size="${size}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${t}</text>`;
const tape = (x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#ffd400"/><path d="${Array.from({ length: Math.ceil(w / 28) + 1 }, (_, i) => `M${i * 28 - 14} ${h}l${h} ${-h}h14l${-h} ${h}z`).join('')}" fill="#1b1a3a"/></svg>`;
const art = () => `<svg class="opart" viewBox="0 0 390 540" aria-hidden="true"><g class="opsign" style="--n:0">${word('산업안전', 18, 116, 354, 104)}</g>
  ${man('red', -14, 126, 296, 1)}${man('yellow', 218, 126, 296, 2)}${man('blue', 92, 142, 332, 3)}
  <g class="opsign opboard" style="--n:4"><path d="M52 470v66M338 470v66" stroke="#1b1a3a" stroke-width="18"/><path d="M52 470v63M338 470v63" stroke="#d5dae4" stroke-width="9"/><rect x="8" y="372" width="374" height="116" fill="#fff" stroke="#1b1a3a" stroke-width="6"/>${tape(11, 471, 368, 14)}${word('시뮬레이터', 26, 452, 338, 78)}</g></svg>`;
export const startHtml = () => `<main class="start"><h1 class="sr">산업안전시뮬레이터</h1>${pixel('start-bg', backdrop('gate', 'day').replace('<svg', '<svg preserveAspectRatio="none"'), 480, 480, 'px opbg')}${art()}<button class="optap" data-act="begin"><span>화면을 눌러 시작</span></button></main>`;
export function recentHtml(D, S, next, tale, issue) { // 근무 중이면 그 근무를, 아니면 다음 구역을 보여 준다
  const B = D.B, r = S.run, C = r ? crisisOf(B, r.crisis) : issue ? crisisOf(B, issue) : null, u = findSub(B, r?.sub ?? next), st = B.stages[u.stage - 1], row = (k, v) => `<li>${k}<b>${v}</b></li>`;
  return `<section class="oplog" aria-label="최근 진행 상황"><h2 tabindex="-1">${r?.concept ? '개념 연습' : C ? esc(C.title) : esc(u.name)}</h2><p class="opnow">${C ? `Stage ${C.stage} 대형 이슈` : `Stage ${st.id}. ${esc(st.name)}`}<span>${r ? `근무 중 · 체력 ${r.hp}` : C ? '해결 전' : S.star[u.id] === undefined ? '새 구역' : `별 ${S.star[u.id]}개`}</span></p>
    <ul class="opnums">${row('별', `${icon('star', 'on')}${tally(B, S.star, C?.stage ?? st.id).sum}/${st.subs.length * 3}`)}${row('푼 문제', `${Object.keys(S.log).length}/${D.bank.items.length}`)}${row('근무', `${S.day}일째`)}</ul>
    ${r ? '<button class="btn pri" data-act="resume">이어하기</button>' : tale ? `<button class="btn pri" data-act="tale" data-id="${tale}">이야기 이어 보기</button>` : issue ? `<button class="btn pri" data-issue="${issue}">이어하기</button>` : `<button class="btn pri" data-go="sub:${u.id}">이어하기</button>`}<button class="btn" data-act="home">지도로</button></section>`;
}
