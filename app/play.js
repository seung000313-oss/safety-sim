// 놀이 한 문제의 틀. 문제, 체력, 귀띔, 제한 시간, 판정 결과를 맡고 놀이 화면은 VIEW가 그린다
import { $, $$, esc, keyed, icon, el, loop, live } from './ui.js';
import { VIEW } from './games2.js';
import { hintOf } from '../core/games.js';
import { portrait } from './art.js';
import { backdrop, paint } from './scene.js';
import { sfx } from './audio.js';

export const GAME = {
  climb: ['비계 오르기', '맞는 발판을 골라 뛰세요'], crane: ['인양 작업', '알맞은 화물 위에서 훅을 내리세요'], gauge: ['압력 맞추기', '바늘을 기준값에 맞추고 고정하세요'], belt: ['컨베이어 분류', '왼쪽은 맞음, 오른쪽은 아님'], wire: ['배선 잇기', '왼쪽 단자를 끌어 오른쪽에 이으세요'], letters: ['명판 새기기', '글자판을 순서대로 끼우세요'],
  radio: ['무전 해독', '첫소리를 보고 말을 완성하세요'], flash: ['손전등 점검', '비춰서 답이 아닌 것 하나를 찾으세요'], recall: ['점검 기억', '네 장을 외우고 사라진 것을 고르세요'], patrol: ['현장 순찰', '맞는 서류만 줍고 수레를 피하세요'], fire: ['불씨 끄기', '답이 아닌 것만 눌러 끄세요'], essay: ['답안 쓰기', '핵심어를 넣어 답을 쓰세요'],
};
let now = null;
export const stop = () => { now?.kill(); now = null; };
export const current = () => now;
export function hud(s, B) {
  if (s.node?.kind === 'drill') return `<span class="hp">연습 ${6 - s.node.left > 5 ? 5 : 6 - s.node.left}/5</span>`;
  return `<span class="hp" role="img" aria-label="체력 ${s.hp}">${Array.from({ length: s.max }, (_, i) => icon('heart', i < s.hp ? 'on' : '')).join('')}</span><span class="combo"${s.combo > 1 ? '' : ' hidden'}>${s.combo} 연속</span>`;
}
export function start(root, { x, s, q, B, bank, cast, calm, onDone, onHint }) {
  stop(); let mug = null; const offs = [], subs = [], keys = [], zone = q.c.split('.')[0], [title] = GAME[x.game], P = (m) => { const k = { happy: 'blue', hurt: 'red' }[m] ?? 'yellow'; mug?.setAttribute('data-role', k); return portrait(k, { mood: m, name: cast[k].name, face: true }); };
  root.innerHTML = `<section class="play" data-game="${x.game}" style="--n:1"><header class="bar"><button class="icb" data-act="quit" aria-label="나가기">${icon('back')}</button>${hud(s, B)}<button class="btn sm tip" data-act="hint"${s.hints && !s.hinted ? '' : ' disabled'}>${icon('bulb')}<span>귀띔 ${s.hints}</span></button></header>
  <div class="ask"><div class="mug">${P('calm')}</div><div class="paper"><p class="gname">${icon(x.game)}${title}</p><h1>${esc(q.p)}</h1><p class="hinted" hidden></p></div></div><div class="time"><i></i></div><div class="field">${backdrop(zone)}<div class="stage"></div></div></section>`;
  const bar = $('.time i', root), stage = $('.stage', root), field = $('.field', root); let mood = 'calm', finished = false; mug = $('.mug', root); mug.dataset.role = 'yellow'; paint(root);
  const c = {
    q, mate: s.mate, calm, dead: false, sfx, read: 1.2 + q.p.length / 16,
    loop(fn) { offs.push(loop((dt) => { if (!c.dead) fn(dt); })); },
    after(sec, fn) { let t = sec; const off = loop((dt) => { t -= dt; if (t <= 0) { off(); if (!c.dead) fn(); } }); offs.push(off); return off; },
    wait: (sec) => new Promise((ok) => c.after(sec, ok)),
    bar(sec, fn) { let left = sec; const all = left; if (calm) { bar.style.transform = 'scaleX(1)'; return { stop() {} }; } const off = loop((dt) => { left -= dt; bar.style.transform = `scaleX(${Math.max(0, left / all)})`; bar.classList.toggle('low', left < all * 0.25); if (left <= 0) { off(); if (!c.dead) fn(); } }); offs.push(off); return { stop: off }; },
    face(m) { if (m === mood) return; mood = m; mug.innerHTML = P(m); }, key: (fn) => keys.push(fn), resize: (fn) => subs.push(fn), scroll: () => { stage.scrollTop = 0; },
    done(a) { if (finished || c.dead) return; finished = true; c.kill(); onDone(a); },
    kill() { c.dead = true; offs.forEach((f) => f()); removeEventListener('keydown', onKey); ro.disconnect(); },
  };
  const onKey = (e) => { if (e.target.matches?.('input,textarea') || c.dead) return; for (const k of keys) if (k(e)) { e.preventDefault(); return; } }; addEventListener('keydown', onKey);
  const ro = new ResizeObserver(() => { for (const f of subs) if (!c.dead) f(); }); ro.observe(field); now = c;
  $('[data-act=hint]', root).addEventListener('click', (e) => { const n = onHint(); if (n === null) return; e.currentTarget.disabled = true; $('span', e.currentTarget).textContent = `귀띔 ${n}`; const h = $('.hinted', root); h.hidden = false; c.face('hint'); h.textContent = hintOf(bank, x); live(h.textContent); });
  VIEW[x.game](stage, x, c);
}
export function brief(root, { game, node, cast, onGo }) {
  const [t, how] = GAME[game]; const d = el(`<div class="cover"><div class="card brief">${node.kind === 'risk' ? `<div class="who2">${portrait('red', { name: cast.red.name })}</div>` : `<div class="big">${icon(game)}</div>`}<h2>${t}</h2><p>${how}</p>${node.kind === 'risk' ? '<p class="warn">위험 작업: 틀리면 체력 2, 신뢰도 2배</p>' : ''}<button class="btn pri" data-act="go">시작</button></div></div>`);
  root.append(d); const b = $('button', d); b.focus({ preventScroll: true }); b.addEventListener('click', () => { d.remove(); onGo(); }, { once: true });
}
export function verdict(root, { r, q, s, cast, rec, first, onNext }) {
  const id = r.ok ? 'blue' : 'red', c = cast[id], line = c[r.ok ? 'good' : 'bad'][s.log.length % 3], pct = Math.round(r.score * 100);
  const d = el(`<div class="cover low" role="dialog" aria-modal="true" aria-labelledby="vt"><div class="card verdict ${r.ok ? 'ok' : 'no'}"><header><span class="seal">${icon(r.ok ? 'ok' : 'no')}</span><h2 id="vt">${r.score === 1 ? '정답' : r.ok ? `통과 ${pct}점` : r.score > 0 ? `${pct}점` : '오답'}</h2><span class="fx">${r.hurt ? `체력 -${r.hurt}` : first ? '도감 등록' : ''}</span></header><div class="tell"><div class="mug" data-role="${id}">${portrait(id, { mood: r.ok ? 'happy' : 'talk', name: c.name, face: true })}</div><p class="bub"><b>${c.name}</b>${esc(line)}</p></div><div class="ans">${q.a.length > 1 ? `<ol>${q.a.map((t) => `<li>${keyed(t)}</li>`).join('')}</ol>` : `<p>${keyed(q.a[0])}</p>`}${q.f ? `<p class="note">${esc(q.f)}</p>` : ''}${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}</div><footer><span class="yr">${q.y.slice(0, 4).join(' · ')}${q.y.length > 4 ? ` 외 ${q.y.length - 4}회` : ''}</span><button class="btn pri" data-act="next">계속</button></footer></div></div>`);
  $$('.cover', root).forEach((e) => e.remove()); root.append(d); const b = $('[data-act=next]', d); b.focus({ preventScroll: true }); b.addEventListener('click', () => { d.remove(); onNext(); }, { once: true }); live($('#vt', d).textContent);
}
