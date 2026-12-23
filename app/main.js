import { $, $$, esc, icon, live, SEED, loopCount } from './ui.js';
import { index } from '../core/parts.js';
import { newRun, choose, answer, advance, round, hint, bondLevel } from '../core/run.js';
import { clean, empty } from '../core/save.js';
import { portrait, chibi, setCast } from './art.js';
import { siteMap, paint, COLOR, SHORT } from './scene.js';
import * as K from './book.js';
import * as P from './play.js';
import { unlockBank } from './lock.js';
import { sfx, setSound, unlock } from './audio.js';

const KEY = 'safety-sim:save', app = $('#app'), D = {}; let S, at = 'home', fails = false, line = 0, zone = null, briefed = '';
const load = async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw Error(f); return r.json(); };
document.documentElement.classList.toggle('app', navigator.standalone === true || matchMedia('(display-mode:standalone)').matches); // 홈 화면에서 연 앱
const toTop = () => { scrollTo(0, 0); app.scrollTop = 0; };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); fails = false; } catch { fails = true; } };
const seed = () => SEED ?? crypto.getRandomValues(new Uint32Array(1))[0];
const phase = (p) => { document.body.dataset.phase = p; };
const LEGAL = ['개인 학습용으로 만든 비공식 창작물입니다. HoYoverse(COGNOSPHERE)와 「원신」, 한국산업인력공단, 고용노동부, 안전보건공단과 제휴하거나 승인을 받지 않았습니다. 언급한 명칭과 상표는 각 권리자의 것입니다.', '등장인물의 이름과 이야기는 새로 지었고 그림은 이미지 생성 도구로 만들었습니다. 실존 인물이나 다른 작품의 인물이 아닙니다.', '문제와 답은 산업안전기사 실기 응시자 복원 문제와 교재를 정리한 자료이며 저작권은 각 권리자에게 있습니다. 재배포와 상업적 이용을 금합니다. 권리자가 요청하면 삭제합니다.', '공식 정답이 아닙니다. 법령과 고시 개정으로 기준이 달라질 수 있으니 시험과 실무에서는 현행 법령을 확인하십시오. 이 내용을 실제 작업 지시나 안전 조치의 근거로 쓸 수 없으며, 그에 따른 손해를 책임지지 않습니다.', '학습 기록은 이 기기의 브라우저에만 저장되고 외부로 보내지 않습니다. 글꼴: Pretendard, Galmuri (SIL OFL 1.1).'];

function home() {
  P.stop(); phase('home'); at = 'home'; const mine = D.B.zonesOf[S.mate], z = mine[(S.day - 1) % mine.length], lv = Object.fromEntries(D.zones.map((v) => [v.id, K.level(K.zoneStat(D, S.log, v))])), p = D.cast[S.mate], got = Object.keys(S.log).length, sky = ['dawn', 'noon', 'dusk', 'night'][(S.day - 1) % 4];
  app.innerHTML = `<main class="home ${sky}"><header class="bar"><h1 class="logo">산업안전시뮬레이터</h1><button class="btn sm" data-go="menu">${icon('menu')}메뉴</button></header><div class="land"><div class="sky" aria-hidden="true">${'<i></i>'.repeat(3)}</div>${siteMap(lv, z, Object.entries(D.B.zonesOf).map(([k, l]) => [k, l[(S.day - 1) % l.length], k === S.mate]))}</div>
  <section class="desk"><button class="fig" data-act="talk" aria-label="${p.name}에게 말 걸기">${portrait(S.mate, { name: p.name })}</button><div class="say"><p class="bub" id="talk"><b>${p.name}</b>${esc(p.hi[line % 3])}</p><p class="day"><b>${S.day}일째</b><span>${got} / ${D.bank.items.length}</span></p>${S.run ? '<button class="btn pri" data-act="resume">이어서 근무</button><button class="btn" data-act="new">새 근무</button>' : '<button class="btn pri" data-act="new">출근</button>'}</div></section>${fails ? '<p class="warn">저장 공간이 부족해 기록이 남지 않습니다.</p>' : ''}<footer class="legal">${LEGAL.map((t) => `<p>${t}</p>`).join('')}</footer></main>`; paint(app);
}
function mates(z = null, c = null) { zone = z; phase('mates'); at = 'mates'; app.innerHTML = `<main class="page"><header class="bar"><button class="icb" data-go="home" aria-label="뒤로">${icon('back')}</button><h1>${c ? '함께 풀 동료' : z ? `${SHORT[z]} 근무` : '오늘의 동료'}</h1></header><div class="cast pick">${Object.entries(D.cast).map(([k, p]) => `<button class="pcard" data-mate="${k}" aria-pressed="${k === S.mate}"><div class="pt">${portrait(k, { name: p.name })}</div><b>${p.name}<em class="role ${k}">${p.role}</em></b><small>${D.B.zonesOf[k].map((i) => SHORT[i]).join(' · ')}<br>${p.trait}</small></button>`).join('')}</div></main>`; toTop(); }
function begin(mate, z, concept = null) { S.mate = mate; S.run = newRun(D.bank, D.B, S.log, S.tick, { seed: seed() + S.tick * (SEED === null ? 0 : 977), mate, zone: z, concept, day: S.day }); briefed = ''; keep(); draw(); }
function draw() { // 근무 상태에 맞는 화면 하나를 그린다
  const s = S.run; if (!s) return home(); at = 'run'; toTop();
  if (s.phase === 'route' || s.phase === 'rested') return route(s); if (s.phase === 'end') return finish(s); if (s.phase === 'judged') { S.run = advance(D.bank, D.B, S.log, S.tick, s); keep(); return draw(); }
  const x = round(D.bank, s), q = D.bank.byId.get(s.q.id), tag = s.node.kind === 'drill' ? s.log.length : s.step + s.node.kind;
  const go = () => { phase('play'); $$('.cover', app).forEach((e) => e.remove()); P.start(app, { x, s: S.run, q, B: D.B, bank: D.bank, cast: D.cast, calm: S.set.calm, onHint() { const n = hint(S.run); if (n === S.run) return null; S.run = n; keep(); return n.hints; }, onDone }); };
  if (briefed === String(tag)) return go(); briefed = String(tag); P.stop(); phase('brief'); app.innerHTML = `<section class="play idle"><header class="bar"><button class="icb" data-act="quit" aria-label="나가기">${icon('back')}</button>${P.hud(s, D.B)}</header></section>`; P.brief(app, { game: x.game, node: s.node, cast: D.cast, onGo: go });
}
function onDone(a) {
  const first = !S.log[S.run.q.id], id = S.run.q.id, r = answer(D.bank, D.B, S.log, S.tick, S.run, a); if (!r.result) return; S.run = r.s; S.log = r.log; S.tick = r.tick; keep(); phase('report'); const h = $('.hp', app)?.parentElement; if (h) { const q = $('.play .bar', app); $('.hp', q).outerHTML = P.hud(r.s, D.B).match(/^<span class="hp".*?<\/span>/s)[0]; }
  P.verdict(app, { r: r.result, q: D.bank.byId.get(id), s: S.run, cast: D.cast, first, onNext() { S.run = advance(D.bank, D.B, S.log, S.tick, S.run); keep(); draw(); } });
}
function route(s) {
  P.stop(); const p = D.cast[s.mate], rest = s.phase === 'rested'; phase(rest ? 'rested' : 'route');
  const card = (o, i) => (o.kind === 'rest' ? `<button class="way rest" data-way="${i}">${icon('cup')}<b>휴게소</b><small>체력 +${D.B.rest}</small>${chibi('blue')}</button>` : `<button class="way${o.kind === 'risk' ? ' risk' : ''}" data-way="${i}" style="--z:${COLOR[o.zone] ?? '#7d93ad'}">${icon(o.game)}<b>${P.GAME[o.game][0]}</b><small>${o.zone ? SHORT[o.zone] : '여러 구역'}${o.kind === 'risk' ? ' · 위험 작업' : ''}</small>${o.kind === 'risk' ? chibi('red') : ''}</button>`);
  app.innerHTML = `<main class="page route"><header class="bar"><button class="icb" data-act="quit" aria-label="나가기">${icon('back')}</button>${P.hud(s, D.B)}</header><ol class="trail" aria-label="근무 ${s.step + 1}/${D.B.steps + 1}">${Array.from({ length: D.B.steps + 1 }, (_, i) => `<li class="${i < s.step ? 'done' : i === s.step ? 'now' : ''}">${i === D.B.steps ? icon('essay') : i === s.step ? chibi(s.mate) : ''}</li>`).join('')}</ol><div class="duo"><div class="fig">${portrait(rest ? 'blue' : s.mate, { mood: rest ? 'happy' : 'talk', name: rest ? D.cast.blue.name : p.name })}</div><p class="bub"><b>${rest ? D.cast.blue.name : p.name}</b>${esc(rest ? D.cast.blue.rest : s.hp <= 2 ? p.bad[0] : p.hi[s.step % 3])}</p></div><div class="ways">${rest ? '<button class="btn pri" data-act="next">다시 근무</button>' : s.opts.map(card).join('')}</div></main>`;
}
function finish(s) {
  P.stop(); phase('end'); const p = D.cast[s.mate], drill = s.node?.kind === 'drill' || !!s.concept, before = bondLevel(D.B, S.bond[s.mate]), ok = s.log.filter((l) => l.s >= D.B.pass).length;
  S.bond = { ...S.bond, [s.mate]: S.bond[s.mate] + s.bond }; S.best = Math.max(S.best, s.best); if (!drill) { S.day++; if (s.clear) S.clears++; } S.run = null; keep(); const after = bondLevel(D.B, S.bond[s.mate]);
  app.innerHTML = `<main class="page end"><header class="bar"><h1>${drill ? '연습 끝' : s.clear ? `${s.day}일째 퇴근` : '조기 퇴근'}</h1></header><div class="duo"><div class="fig">${portrait(s.mate, { mood: s.clear ? 'happy' : 'hurt', name: p.name })}</div><div><p class="bub"><b>${p.name}</b>${esc(p[s.clear ? 'good' : 'bad'][s.log.length % 3])}</p><dl class="nums"><div><dt>맞힘</dt><dd>${ok}<small> / ${s.log.length}</small></dd></div><div><dt>연속</dt><dd>${s.best}</dd></div><div><dt>신뢰도</dt><dd>+${s.bond}</dd></div></dl></div></div>${after > before ? `<p class="unlock">${icon('star')}${p.name} 신뢰도 ${after}${after >= 2 && after <= 4 ? ' · 이야기 해금' : ''}</p>` : ''}<ul class="done">${s.log.map((l) => { const q = D.bank.byId.get(l.id); return `<li class="${l.s >= D.B.pass ? 'ok' : 'no'}"><button data-go="con:${q.c}">${icon(l.s >= D.B.pass ? 'ok' : 'no')}<span>${esc(q.p)}</span></button></li>`; }).join('')}</ul><div class="foot"><button class="btn pri" data-go="home">돌아가기</button></div></main>`;
}
function go(to) {
  if (to === 'home') return home(); P.stop(); const [k, v] = to.split(':'), f = { menu: K.menu, dex: K.dex, wrong: K.wrong, people: K.people, stat: K.stat, set: K.settings, con: K.concept, who: K.person }[k]; if (!f) return home();
  if (k === 'who') S.read[v] = bondLevel(D.B, S.bond[v] ?? 0); at = to; phase(k); app.innerHTML = `<main class="page p-${k}">${f(D, S, v)}</main>`; toTop();
}
const UP = { menu: 'home', dex: 'menu', wrong: 'menu', people: 'menu', stat: 'menu', set: 'menu', con: 'dex', who: 'people', mates: 'home', run: 'home' };
const nav = (fn) => { const was = at; fn(); if (at !== 'home' && was === 'home') history.pushState({ in: 1 }, ''); };
addEventListener('popstate', () => { if (at === 'home') return; go(UP[at.split(':')[0]] ?? 'home'); if (at !== 'home') history.pushState({ in: 1 }, ''); });
const ACT = {
  new: () => nav(() => mates()), resume: () => nav(() => { briefed = ''; draw(); }), quit: home, next: () => { S.run = advance(D.bank, D.B, S.log, S.tick, S.run); keep(); draw(); },
  talk: () => { const p = D.cast[S.mate]; line++; $('#talk').innerHTML = `<b>${p.name}</b>${esc(p.hi[line % 3])}`; live(p.hi[line % 3]); $('.desk .fig').innerHTML = portrait(S.mate, { mood: ['calm', 'talk', 'happy'][line % 3], name: p.name }); },
  export: () => { const t = $('#code'); t.value = btoa(unescape(encodeURIComponent(JSON.stringify({ ...S, run: null })))); t.select(); $('#mvmsg').textContent = '이 코드를 복사해 다른 기기에 붙여 넣으십시오.'; },
  import: () => { try { const v = JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim())))); if (v?.v !== 1) throw 0; S = clean(D.bank, D.B, v); setSound(S.set.sound); keep(); $('#mvmsg').textContent = `불러왔습니다. 푼 문제 ${Object.keys(S.log).length}개`; } catch { $('#mvmsg').textContent = '코드가 올바르지 않습니다.'; } },
  wipe: (b) => { if (b.dataset.sure) { S = empty(D.B); keep(); b.textContent = '지웠습니다'; b.disabled = true; } else { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 모두 지워집니다'; } },
};
app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go],[data-act],[data-mate],[data-way],[data-zone],[data-drill],[data-poke]'); if (!b || b.disabled) return; const d = b.dataset; if (d.act !== 'next' || at === 'run') sfx('tap');
  if (d.go) nav(() => go(d.go)); else if (d.mate) begin(d.mate, zone); else if (d.way) { S.run = choose(D.bank, D.B, S.log, S.tick, S.run, Number(d.way)); keep(); draw(); } else if (d.zone) nav(() => mates(d.zone)); else if (d.drill) begin(S.mate, null, d.drill);
  else if (d.poke) { const p = D.cast[d.poke]; line++; b.innerHTML = portrait(d.poke, { mood: ['talk', 'happy', 'hurt', 'calm'][line % 4], name: p.name }); $('#talk').textContent = [...p.hi, ...p.good, ...p.bad][line % 9]; } else if (d.act !== 'hint' && d.act !== 'go' && !(d.act === 'next' && S.run?.phase !== 'rested')) ACT[d.act]?.(b);
});
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.plot')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
app.addEventListener('input', (e) => { if (e.target.id === 'find') { const h = K.find(D, S, e.target.value); $('#found').innerHTML = h; $('#shelf').hidden = !!h; } });
app.addEventListener('change', (e) => { const k = e.target.dataset?.set; if (k) { S.set = { ...S.set, [k]: e.target.checked }; setSound(S.set.sound); unlock(); keep(); } });
addEventListener('pointerdown', unlock, { passive: true });
try {
  const [bank, zones, cast, B] = await Promise.all([document.body.dataset.lock ? unlockBank(app, document.body.dataset.lock) : load('bank'), ...['zones', 'cast', 'balance'].map(load)]); Object.assign(D, { bank: index(bank), zones, cast, B }); setCast(cast); let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* 읽을 수 없으면 새로 시작한다 */ }
  S = clean(D.bank, B, raw); setSound(S.set.sound); globalThis.__sim = { get s() { return S; }, D, round: () => round(D.bank, S.run), loops: loopCount }; home();
  if ('serviceWorker' in navigator && document.body.dataset.build && location.protocol === 'https:' && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
} catch (e) { console.error(e); app.innerHTML = '<p class="boot">자료를 불러오지 못했습니다. 새로고침해 주십시오.</p>'; }
