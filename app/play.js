// 놀이 한 문제의 틀. 문제, 체력, 귀띔, 제한 시간, 판정 결과를 맡고 놀이 화면은 VIEW가 그린다
import { $, $$, esc, icon, el, loop, live, top, anim } from './ui.js';
import { VIEW } from './games4.js';
import { hintOf, grade, sums } from '../core/games.js';
import { portrait, setMood, reactPortrait } from './art.js';
import { model } from './book.js';
import { paint } from './scene.js';
import { setOf } from './sets.js';
import { cutOf } from '../core/puzzles.js';
import { ready, fields, paceOf } from '../core/run.js';
import { crisisOf, danger } from '../core/crisis.js';
import { sfx } from './audio.js';
import { calculator } from './calc.js';
import { F, shake, pop, flash, vignette, bits, freeze, fresh } from './fx.js';

export const GAME = {
  climb: ['비계 오르기', '맞는 발판을 골라 뛰세요'], crane: ['인양 작업', '트롤리를 알맞은 화물 위로 옮기고 훅을 내리세요'], gauge: ['압력 맞추기', '바늘을 기준값에 맞추고 고정하세요'], belt: ['컨베이어 분류', '왼쪽은 맞음, 오른쪽은 아님'], wire: ['배선 잇기', '왼쪽 단자를 끌어 오른쪽에 이으세요'], letters: ['명판 새기기', '글자판을 순서대로 끼우세요'],
  radio: ['무전 해독', '첫소리를 보고 말을 완성하세요'], flash: ['손전등 점검', '비춰서 답이 아닌 것 하나를 찾으세요'], recall: ['점검 기억', '네 장을 외우고 사라진 것을 고르세요'], patrol: ['현장 순찰', '맞는 서류만 줍고 수레를 피하세요'], fire: ['불씨 끄기', '답이 아닌 것만 눌러 끄세요'], essay: ['답안 쓰기', '핵심어를 넣어 답을 쓰세요'],
  permit: ['허가서 심사', '틀린 줄을 찾아 반려하세요'], safe: ['잠금 다이얼', '빈칸의 답으로 다이얼을 맞추세요'], pipe: ['배관 잇기', '답이 적힌 탱크로 물을 보내세요'], report: ['사고 보고서', '낱말을 골라 빈칸을 채우세요'], clip: ['영상 판독', '영상을 보고 답 세 가지를 고르세요'],
  cipher: ['암호 추리', '글자 단서로 답을 맞히세요'], cross: ['십자말풀이', '겹치는 글자를 써서 모두 채우세요'], fix: ['서류 교정', '틀린 줄을 찾아 바른 값을 쓰세요'], explain: ['수습생 교육', '핵심어를 넣어 설명하세요'], video: ['작업형 답안', '영상을 보고 답을 쓰세요'],
};
let now = null;
export const stop = () => { now?.kill(); now = null; };
export const current = () => now;
export function hud(s, B) {
  if (s.node?.kind === 'train') return '<h1>연습</h1>'; if (s.node?.kind === 'drill') return `<span class="hp">개념 연습 ${Math.min(5, 6 - s.node.left)} / 5</span>`;
  const C = s.crisis && crisisOf(B, s.crisis), v = C ? danger(B, s) : 0;
  return `<span class="hp" role="img" aria-label="체력 ${s.hp}">${Array.from({ length: s.max }, (_, i) => icon('heart', i < s.hp ? 'on' : '')).join('')}</span><span class="combo"${s.combo > 1 && !s.crisis ? '' : ' hidden'}>${s.combo} 연속</span>${C ? `<span class="hud-g" role="img" aria-label="${C.issue} ${Math.round(v * 100)}퍼센트">${icon('flag')}<i style="--v:${v}"></i></span>` : ''}`;
}
const tint = (cast, m) => `--z:${cast[m].tint}`;
export function cutin(root, { who, text, cast, sec = 1 }) { // 기술과 협동을 쓸 때 동료가 화면을 가로지른다
  const d = el(`<div class="cutin" aria-hidden="true"><div style="${tint(cast, who[0])}">${who.map((m) => portrait(m, { mood: who.length > 1 ? 5 : 3 })).join('')}<p>${esc(text)}</p></div></div>`); root.append(d); flash(d); sfx(who.length > 1 ? 'win2' : 'high'); live(text);
  return new Promise((ok) => { let t = sec, off = loop((dt) => { t -= dt; if (t <= 0 || !d.isConnected) go(); }); const go = () => { off(); d.remove(); ok(); }; d.addEventListener('click', go); });
}
const kit = (s, B, bank, cast) => (s.team ? `<div class="kit">${s.team.map((m) => `<button data-skill="${m}" class="${fields(B, s, bank.byId.get(s.q.id).c).includes(m) ? 'mine' : ''}" style="${tint(cast, m)}"${ready(bank, B, s, m) ? '' : ' disabled'} aria-label="${cast[m].name} ${cast[m].act.join(': ')}">${portrait(m, { face: true })}<span>${cast[m].act[0]}</span></button>`).join('')}${s.team.length > 1 ? `<button class="co" data-co style="--g:${s.gauge / B.gauge * 100}%"${s.gauge >= B.gauge ? '' : ' disabled'}>협동 ${s.gauge}/${B.gauge}</button>` : ''}</div>` : '');
export function start(root, { x, s, q, B, bank, cast, calm, onDone, onHint, onSkill, draft = [], onDraft = () => {} }) {
  stop(); const math = sums(q); if (x.sec && math) x = { ...x, sec: x.sec * B.calc }; if (x.sec) x = { ...x, sec: x.sec * paceOf(B, s) }; // 계산할 시간과 특성으로 얻은 시간
  let mug = null; const offs = [], subs = [], keys = [], zone = q.c.split('.')[0], [title] = GAME[x.game], lead = { happy: 'blue', hurt: 'red' }, P = (m) => { const k = s.team ? s.team[0] : lead[m] ?? 'yellow'; mug?.setAttribute('style', tint(cast, k)); return portrait(k, { mood: m, name: cast[k].name, face: true }); };
  const says = (v) => [v.hinted || v.fx?.veil ? hintOf(bank, x) : '', v.fx?.cut ? cutOf(q, x) : '', [v.fx?.stop && '시간 멈춤', v.fx?.guard && '체력 보호', v.fx?.retry && '틀리면 한 번 더'].filter(Boolean).join(', ')].filter(Boolean).join('\n'), tipOff = (v) => !v.hints || v.hinted || v.fx?.veil;
  top(hud(s, B)); root.innerHTML = `<section class="play" data-game="${x.game}" style="--n:1"><div class="ask"><div class="mug">${P('calm')}</div><div class="paper"><p class="gname">${icon(x.game)}${title}<button class="btn sm tip" data-act="hint"${tipOff(s) ? ' disabled' : ''}>${icon('bulb')}<span>귀띔 ${s.hints}</span></button></p><h1>${esc(q.p)}</h1><p class="hinted" hidden></p></div>${kit(s, B, bank, cast)}</div><div class="time"><i></i></div><div class="field">${setOf(x.game, zone)}<div class="stage"></div></div></section>`;
  const bar = $('.time i', root), stage = $('.stage', root), field = $('.field', root); let mood = 'calm', finished = false, halt = false, held = false, free = () => {}, calc = null; const dots = bits(field), seen = new WeakSet(); mug = $('.mug', root); mug.setAttribute('style', tint(cast, s.team ? s.team[0] : 'yellow')); paint(root);
  const c = {
    q, bank, grade: (a) => grade(bank, x, a), mate: s.mate, team: s.team ?? [s.mate], cast, calm, dead: false, sfx, read: 1.2 + q.p.length / 16, draft, keep: (a) => { if (!c.dead) onDraft(a.map(String)); },
    loop(fn) { offs.push(loop((dt) => { if (!c.dead && !halt && !held && !calc?.on) fn(dt); })); },
    hit(good) { // 판정 순간: 소리, 멈칫, 알갱이, 흔들림. 멈춘 동안에는 제한 시간도 멈춘다
      sfx(good ? 'good' : 'bad'); queueMicrotask(() => { if (c.dead) return; const l = fresh(stage, seen, good ? '.ok' : '.no'); fresh(stage, seen, good ? '.no' : '.ok'); for (const e of l) { dots.at(e, good ? 'spark' : 'chip', Math.ceil(F.bits[good ? 'good' : 'bad'] / Math.min(2, l.length))); if (good) pop(e); } if (!good) shake(field); free(); held = true; const go = freeze(stage), t = c.after(F.stop, () => free()); free = () => { t(); go(); held = false; free = () => {}; }; });
    },
    dust: (e, kind = 'dust', n = F.bits.land) => dots.at(e, kind, n, kind === 'dust'), jet: (a, b) => { const A = a.getBoundingClientRect(), Z = b.getBoundingClientRect(), H = field.getBoundingClientRect(), p = [A.left + A.width / 2 - H.left, A.top - H.top], q = [Z.left + Z.width / 2 - H.left, Z.top + Z.height / 2 - H.top]; for (let i = 0; i < 9; i++) c.after(i * 0.014, () => dots.burst(p[0] + (q[0] - p[0]) * i / 8, p[1] + (q[1] - p[1]) * i / 8, 'steam', 4)); }, quake: (p = F.shake.land) => shake(field, p), blink: (color) => flash(field, color),
    cam(cx, cy = 0) { field.style.setProperty('--cx', cx.toFixed(3)); field.style.setProperty('--cy', cy.toFixed(3)); }, // 카메라. 먼 배경은 조금, 가까운 배경은 많이 움직인다
    after(sec, fn) { let t = sec; const off = loop((dt) => { t -= dt; if (t <= 0) { off(); if (!c.dead) fn(); } }); offs.push(off); return off; },
    wait: (sec) => new Promise((ok) => c.after(sec, ok)),
    bar(sec, fn) { let left = sec; const all = left; if (calm) { bar.style.transform = 'scaleX(1)'; return { stop() {} }; } const off = loop((dt) => { if (halt || held || calc?.on || s.fx?.stop) return; left -= dt; bar.style.transform = `scaleX(${Math.max(0, left / all)})`; const low = left < all * 0.25; bar.classList.toggle('low', low); field.classList.toggle('hurry', low); if (left <= 0) { off(); field.classList.remove('hurry'); if (!c.dead) fn(); } }); offs.push(off); return { stop() { off(); field.classList.remove('hurry'); } }; },
    face(m) { if (m === mood) return; mood = m; const k = s.team ? s.team[0] : lead[m] ?? 'yellow'; if (!setMood($('.who', mug), k, m)) mug.innerHTML = P(m); reactPortrait($('.who', mug), 'tap'); }, key: (fn) => keys.push(fn), resize: (fn) => subs.push(fn), scroll: () => { stage.scrollTop = 0; },
    done(a) { if (finished || c.dead) return; finished = true; c.kill(); onDone(a); },
    kill() { free(); calc?.close(); c.dead = true; dots.stop(); offs.forEach((f) => f()); removeEventListener('keydown', onKey); ro.disconnect(); },
  };
  const onKey = (e) => { if (e.target.matches?.('input,textarea') || c.dead) return; if (calc?.on) { if (calc.key(e)) e.preventDefault(); return; } for (const k of keys) if (k(e)) { e.preventDefault(); return; } }; addEventListener('keydown', onKey);
  const ro = new ResizeObserver(() => { for (const f of subs) if (!c.dead) f(); if (!c.dead) calc?.room(); }); ro.observe(field); now = c;
  const tell = (v) => { const h = $('.hinted', root), t = says(v); h.hidden = !t; h.textContent = t; if (t) { live(t); requestAnimationFrame(() => h.scrollIntoView({ block: 'nearest' })); } }, sync = (v) => { s = v; tell(v); const b = $('[data-act=hint]', root); b.disabled = tipOff(v); $('span', b).textContent = `귀띔 ${v.hints}`; top(hud(v, B)); const k = $('.kit', root); if (k) k.outerHTML = kit(v, B, bank, cast); }; if (says(s)) tell(s);
  $('[data-act=hint]', root).addEventListener('click', () => { const v = onHint(); if (v) { c.face('hint'); sync(v); } });
  $('.ask', root).addEventListener('click', async (e) => {
    const b = e.target.closest('[data-skill],[data-co]'); if (!b || b.disabled || halt || finished || c.dead) return; const r = onSkill(b.dataset.skill ?? null); if (!r) return; halt = true;
    await cutin(root, { who: r.who, text: r.text, cast, sec: r.who.length > 1 ? 1.4 : 0.8 }); halt = false; if (r.redraw) return r.redraw(); if (!c.dead) sync(r.s);
  });
  if (math) calc = calculator($('.play', root), { sfx, onToggle: (v) => { stage.inert = v; } }); // 켜 둔 동안에는 놀이와 제한 시간이 멈춘다
  VIEW[x.game](stage, x, c);
}
export function brief(root, { game, node, cast, team, onGo, steps, last }) {
  const [t, how] = GAME[game], risk = node.kind === 'risk', two = risk && team?.length > 1; const boss = node.kind === 'boss' || node.kind === 'crisis'; const d = el(`<div class="cover${boss ? ' tape' : risk ? ' siren' : ''}"><div class="card brief">${risk ? `<div class="who2">${(two ? team.slice(0, 2) : ['red']).map((m) => portrait(m, { name: cast[m].name })).join('')}</div>` : `<div class="big">${icon(game)}</div>`}<h2>${t}</h2>${steps ? `<ol class="steps">${steps.map((v) => `<li>${v}</li>`).join('')}</ol>` : `<p>${how}</p>`}${risk ? `<p class="warn">${two ? '2인 1조 ' : ''}위험 작업: 틀리면 체력 2, 호감도 2배${two ? ', 협동 게이지 추가' : ''}</p>` : last ? `<p class="warn">마지막 국면: 틀리면 체력 2</p>` : ''}<button class="btn pri" data-act="go">시작</button></div></div>`);
  root.append(d); if (risk) sfx('alarm'); if (node.kind === 'boss') sfx('boom'); const b = $('button', d); b.focus({ preventScroll: true }); b.addEventListener('click', () => { d.remove(); onGo(); }, { once: true });
}
export function verdict(root, { r, q, s, cast, B, first, onNext, train }) {
  const mine = s.team ? fields(B, s, q.c)[0] : null, id = s.team ? (r.ok ? mine ?? s.team[0] : s.team[s.log.length % s.team.length]) : r.ok ? 'blue' : 'red', c = cast[id], line = c[r.ok ? 'good' : 'bad'][s.log.length % 3], pct = Math.round(r.score * 100);
  const d = el(`<div class="cover low" role="dialog" aria-modal="true" aria-labelledby="vt"><div class="card verdict ${r.ok ? 'ok' : 'no'}"><header><span class="seal">${icon(r.ok ? 'ok' : 'no')}</span><h2 id="vt">${r.score === 1 ? '정답' : r.ok ? `통과 ${pct}점` : r.score > 0 ? `${pct}점` : '오답'}</h2>${s.combo >= F.combo && r.ok && !train ? `<b class="cb">${s.combo} 연속</b>` : ''}<span class="vfx">${train ? '연습' : r.hurt ? `체력 -${r.hurt}` : first ? '도감 등록' : ''}</span></header><div class="tell"><div class="mug" style="${tint(cast, id)}">${portrait(id, { mood: r.ok ? 'happy' : 'hurt', name: c.name, face: true })}</div><p class="bub"><b>${c.name}</b>${esc(line)}</p></div>${model(q)}<footer><span class="yr">${q.y.slice(0, 4).join(' · ')}${q.y.length > 4 ? ` 외 ${q.y.length - 4}회` : ''}</span><button class="btn pri" data-act="next">${train ? '다른 문제' : '계속'}</button></footer></div></div>`);
  $$('.cover', root).forEach((e) => e.remove()); root.append(d); const card = $('.verdict', d), p = bits(d), hit = () => { if (!d.isConnected) return; p.at($('.seal', d), r.ok ? s.combo >= F.combo ? 'paper' : 'spark' : 'chip', F.bits[r.ok ? s.combo >= F.combo ? 'party' : 'good' : 'bad']); shake(card, F.shake.land); if (r.hurt) vignette(root); }; anim($('.seal', d), [{ scale: 2.6, opacity: 0 }, { scale: 1, opacity: 1 }], 150, { easing: 'ease-in', fill: 'none' }).then(hit); const b = $('[data-act=next]', d); b.focus({ preventScroll: true }); b.addEventListener('click', () => { d.remove(); onNext(); }, { once: true }); live($('#vt', d).textContent);
}
