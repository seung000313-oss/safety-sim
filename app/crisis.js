// 대형 이슈의 화면: 국면 안내, 한 문제 뒤의 현장, 물러남, 해결, 다음 장소로 이동
import { $, esc, icon, top, loop, live, still, anim } from './ui.js';
import { portrait } from './art.js';
import { kit } from './clips.js';
import { scene, trip } from './crisisart.js';
import { F, bits, shake, flash } from './fx.js';
import { type } from './stageui.js';
import { hud } from './play.js';
import { crisisOf, danger } from '../core/crisis.js';

export const restOf = (B, s) => crisisOf(B, s.crisis).acts.map((a, i) => (s.phase === 'end' || i < s.step ? 0 : i > s.step ? 1 : s.node.left / a.need));
const colors = (D, team) => team.map((m) => D.cast[m].color);
let off = null;
export const stop = () => { off?.(); off = null; };
function film(root, n, from, to, m) { // from에서 to로 남은 위기가 바뀌는 현장
  const cv = $('.cs canvas', root), d = kit(cv.getContext('2d')); let T = 1, w = still() ? 1 : 0; const draw = () => { cv.getContext('2d').clearRect(0, 0, 160, 100); scene(n, d, w < 0.45 ? from : to, T, m); }; draw(); stop(); if (still()) return;
  off = loop((dt) => { if (!cv.isConnected) return stop(); T += dt; w = Math.min(1, w + dt); draw(); });
}
const gauge = (C, v, was = v) => `<div class="cs-g" role="img" aria-label="${C.issue} ${Math.round(v * 100)}퍼센트"><b>${C.issue}</b><i style="--v:${v};--w:${was}"></i><span>${Math.round(v * 100)}%</span></div>`;
const acts = (C, step) => `<ol class="cs-acts">${C.acts.map((a, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"${i === step ? ' aria-current="step"' : ''}>${icon(i < step ? 'ok' : 'flag')}<span>${a.name}</span></li>`).join('')}</ol>`;
const frame = (C, { cls = '', g, head = '', who, mood, name, body, foot }) => `<main class="cs ${cls}"><div class="cs-view"><canvas width="160" height="100" role="img" aria-label="${C.title} 현장"></canvas>${g ?? ''}</div><section class="cs-panel">${head}<div class="cs-say" style="--z:${who.tint}"><div class="fig">${portrait(who.id, { mood, name, face: true })}</div><p class="bub"><b>${name}</b><span id="line"></span></p></div>${body ?? ''}${foot ? `<div class="foot">${foot}</div>` : ''}</section></main>`;
const man = (D, id) => ({ id, tint: D.cast[id].tint });
export function act(root, { D, s, sfx, onGo }) { // 국면 안내. 이끄는 사람이 할 일을 말한다
  const C = crisisOf(D.B, s.crisis), a = C.acts[s.step], v = danger(D.B, s), r = restOf(D.B, s); top(hud(s, D.B));
  root.innerHTML = frame(C, { cls: s.step ? '' : 'first', g: gauge(C, v), head: `<h2>${s.step ? '' : `<small>대형 이슈</small>${C.title}`}${s.step ? `${s.step + 1}. ${a.name}` : ''}</h2>`, who: man(D, a.lead), mood: 2, name: D.cast[a.lead].name, body: acts(C, s.step), foot: `<button class="btn pri" data-k="go">${s.step ? '시작' : '현장으로'}</button>` });
  film(root, s.crisis, r, r, colors(D, s.team)); type(root, '#line', a.say); live(`${a.name}. ${D.cast[a.lead].name}. ${a.say}`); if (!s.step) { sfx('boom'); shake($('.cs-view', root), F.shake.quake); if (s.crisis !== 3) flash($('.cs-view', root)); } else sfx('whistle');
  const b = $('[data-k=go]', root); b.focus({ preventScroll: true }); b.addEventListener('click', () => { stop(); onGo(); }, { once: true });
}
export function after(root, { D, was, s, ok, sfx, onNext }) { // 한 문제 뒤. 위기가 줄거나 그대로인 현장을 잠깐 보여 준다. 누르면 바로 넘어간다
  const C = crisisOf(D.B, s.crisis), a = C.acts[s.step], v = danger(D.B, s), w = danger(D.B, was), line = ok ? a.hit[a.need - s.node.left - 1] : a.miss[s.log.length % a.miss.length], who = man(D, a.lead); let done = false; top(hud(s, D.B));
  root.innerHTML = frame(C, { cls: ok ? 'win' : 'lose', g: gauge(C, v, w), who, mood: ok ? 5 : 1, name: D.cast[a.lead].name, body: acts(C, s.node.left ? s.step : s.step + 1) }); film(root, s.crisis, restOf(D.B, was), restOf(D.B, s), colors(D, s.team)); $('#line', root).textContent = line; live(`${D.cast[a.lead].name}. ${line} ${C.issue} ${Math.round(v * 100)}퍼센트`);
  const view = $('.cs-view', root), p = bits(view), go = () => { if (done) return; done = true; tick(); stop(); onNext(); }; let t = 0, shown = false; const tick = loop((dt) => { if (!view.isConnected) return tick(); t += dt; if (!shown && t > 0.45) { shown = true; if (ok) { sfx('win2'); p.burst(view.clientWidth / 2, view.clientHeight / 2, 'spark', F.bits.star); } else { sfx('thud'); shake(view, F.shake.quake); p.burst(view.clientWidth / 2, view.clientHeight * 0.7, 'chip', F.bits.bad); } } if (t > 1.6 + line.length * 0.05) go(); });
  root.firstElementChild.addEventListener('click', () => { if (t > 0.35) go(); });
}
export function fallen(root, { D, s, sfx, onGo }) { // 체력이 다해 물러난 자리. 같은 국면을 다시 한다
  const C = crisisOf(D.B, s.crisis), [id, say, mood] = C.fall, r = restOf(D.B, s); top(hud(s, D.B)); root.innerHTML = frame(C, { cls: 'lose', g: gauge(C, danger(D.B, s)), head: '<h2>물러났습니다</h2>', who: man(D, id), mood, name: D.cast[id].name, body: acts(C, s.step), foot: '<button class="btn" data-act="home">지도로</button><button class="btn pri" data-k="go">다시 들어가기</button>' });
  film(root, s.crisis, r, r, colors(D, s.team)); type(root, '#line', say); live(`${D.cast[id].name}. ${say}`); sfx('miss'); const b = $('[data-k=go]', root); b.focus({ preventScroll: true }); b.addEventListener('click', () => { stop(); onGo(); }, { once: true });
}
export function solved(root, { D, s, ev, bond, sfx, onNext, onList }) { // 해결. 네 사람이 함께 선다
  const C = crisisOf(D.B, s.crisis), id = s.team[1], p = D.cast[id], say = C.acts.at(-1).hit.at(-1), lead = C.acts.at(-1).lead, word = ['', '해결', '물러나지 않고 해결', '실수 없이 해결'][ev.star]; top(`<h1>${C.title}</h1>`);
  root.innerHTML = `<section class="clear cs-won n${ev.star}" style="--z:${p.tint};--c:${p.color}"><div class="band" aria-hidden="true"></div><div class="actor four">${s.team.map((m, i) => `<div style="--i:${i}">${portrait(m, { mood: [5, 6, 5, 6][i], name: D.cast[m].name })}</div>`).join('')}</div><header><p>대형 이슈</p><h2>${word}</h2><p class="tl2">${ev.ok} / ${ev.all} 정답${s.fell ? ` · 물러남 ${s.fell}회` : ''}</p></header><div class="talkbox"><b>${D.cast[lead].name}</b><p id="line"></p><small class="got">호감도 ${s.team.map((m) => `<span${bond.includes(m) ? ' class="up"' : ''}>${D.cast[m].name} +${ev.gain[m]}${bond.includes(m) ? '↑' : ''}</span>`).join('')}</small><div class="acts"><button class="btn" data-k="list">푼 문제</button><button class="btn pri" data-k="next">계속</button></div></div></section>`;
  const box = $('.clear', root), q = bits(box), end = type(root, '#line', say); live(`${C.title} ${word}. ${say}`); sfx('win'); flash(box); q.burst(box.clientWidth * 0.25, 0, 'paper', F.bits.party); q.burst(box.clientWidth * 0.75, 0, 'paper', F.bits.party); box.addEventListener('click', (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (k === 'next') onNext(); else if (k === 'list') onList(); else end(); }); $('[data-k=next]', root).focus({ preventScroll: true });
}
export function travel(root, { D, n, sfx, onNext }) { // 다음 장소로 가는 길. 마지막 이슈 뒤에는 처음 정문으로 돌아온다
  const C = crisisOf(D.B, n), last = n === D.B.stages.length, to = last ? 1 : n + 1, st = D.B.stages[to - 1], m = colors(D, C.team); top(`<h1>${last ? '퇴근길' : '이동'}</h1>`);
  root.innerHTML = `<main class="cs trip"><div class="cs-view"><canvas width="160" height="100" role="img" aria-label="${C.go.text}"></canvas></div><section class="cs-panel"><p class="cs-way">${C.go.text}</p><h2 class="cs-to"${still() ? '' : ' hidden'}>${last ? '다섯 곳의 대형 이슈를 모두 해결했습니다' : `<small>Stage ${to}</small>${st.name}`}</h2><div class="foot"><button class="btn pri" data-k="go">${last ? '지도로' : `${st.name}로`}</button></div></section></main>`;
  const cv = $('canvas', root), g = cv.getContext('2d'), d = kit(g); let T = 0, p = still() ? 1 : 0; const draw = () => { g.clearRect(0, 0, 160, 100); trip(d, C.go, to, p, T, m); }; draw(); live(`${C.go.text}. ${last ? '' : `Stage ${to}. ${st.name}`}`); stop();
  if (!still()) { sfx(C.go.by === 'walk' ? 'hop' : 'roll'); off = loop((dt) => { if (!cv.isConnected) return stop(); T += dt; const old = p; p = Math.min(1, p + dt / 5); draw(); if (old < 0.9 && p >= 0.9) { const h = $('.cs-to', root); h.hidden = false; anim(h, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], 320); sfx('win'); } }); }
  const b = $('[data-k=go]', root); b.focus({ preventScroll: true }); b.addEventListener('click', () => { stop(); onNext(); }, { once: true });
}
