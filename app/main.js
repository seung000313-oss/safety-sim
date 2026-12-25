import { $, $$, esc, icon, live, top, toast, SEED, loopCount } from './ui.js';
import { index } from '../core/parts.js';
import { newRun, newCrisis, choose, answer, advance, round, hint, useSkill, coop, faceOf } from '../core/run.js';
import { bondLevel } from '../core/bond.js';
import { need, findSub, areas, owned, nextSub, stageOpen, subOpen, settle, pairOf } from '../core/stage.js';
import { fit, makeRound, grade } from '../core/games.js';
import { empty } from '../core/save.js';
import { portrait, chibi, setCast, setMood, reactPortrait } from './art.js';
import { paint, COLOR, SHORT } from './scene.js';
import * as K from './book.js';
import * as P from './play.js';
import * as U from './stageui.js';
import * as T from './storyui.js';
import { startHtml, recentHtml } from './start.js';
import * as G from './guide.js';
import * as C from './crisis.js';
import { crisis, crisisOf, spots, pending } from '../core/crisis.js';
import * as Tale from '../core/story.js';
import * as DB from './store.js';
import { unlockBank } from './lock.js';
import { sfx, setSound, unlock, onSfx } from './audio.js';
import { setFx } from './fx.js';
import { music, setMusic, duck, playing } from './bgm.js';

const app = $('#app'), D = {}; let S, at = 'home', trail = [], line = 0, briefed = '', shown = 1, pick = [], after = null, offer = null, fresh = false; // fresh: 새 판을 내려받아 다시 열기만 하면 되는 상태
const load = async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw Error(f); return r.json(); };
document.documentElement.classList.toggle('app', navigator.standalone === true || matchMedia('(display-mode:standalone)').matches); // 홈 화면에서 연 앱
const keep = () => { DB.keep(S); }, seed = () => SEED ?? crypto.getRandomValues(new Uint32Array(1))[0], TUNE = { story: null, taleend: null, clear: 'home', join: 'home', end: 'home', route: 'work', rested: 'work', report: null, again: null, act: 'tense', scene: null, fallen: 'tense', travel: 'calm' }, phase = (p) => { document.body.dataset.phase = p; if (TUNE[p] === null) return; if (p === 'play' || p === 'brief') return music(at === 'run' && ['boss', 'risk', 'crisis'].includes(S.run?.node?.kind) ? 'hard' : 'work'); music(TUNE[p] ?? 'home'); }, toTop = () => { app.scrollTop = 0; };
const LEGAL = ['개인 학습용으로 만든 비공식 창작물입니다. HoYoverse(COGNOSPHERE)와 「원신」, 한국산업인력공단, 고용노동부, 안전보건공단과 제휴하거나 승인을 받지 않았습니다. 언급한 명칭과 상표는 각 권리자의 것입니다.', '등장인물의 이름과 이야기는 새로 지었고 그림은 이미지 생성 도구로 만들었습니다. 실존 인물이나 다른 작품의 인물이 아닙니다. 지도의 공장은 실제 시설을 본뜨지 않은 가상의 장소입니다.', '문제와 답은 산업안전기사 실기 응시자 복원 문제와 교재를 정리한 자료이고, 기출 변형과 신유형은 생성 도구로 만들었습니다. 기출의 저작권은 각 권리자에게 있습니다. 재배포와 상업적 이용을 금합니다. 권리자가 요청하면 삭제합니다.', '공식 정답이 아닙니다. 법령과 고시 개정으로 기준이 달라질 수 있으니 시험과 실무에서는 현행 법령을 확인하십시오. 이 내용을 실제 작업 지시나 안전 조치의 근거로 쓸 수 없으며, 그에 따른 손해를 책임지지 않습니다.', '학습 기록은 이 기기의 브라우저에만 저장되고 외부로 보내지 않습니다. 이어하기 링크에는 학습 기록이 들어 있습니다. 글꼴: Pretendard, Galmuri (SIL OFL 1.1).'];

// 화면 이동. at은 지금 화면, trail은 지나온 화면이다
const FIND = { menu: K.menu, rules: U.rules, train: U.train, dex: K.dex, wrong: K.wrong, people: K.people, stat: K.stat, load: K.load, set: K.settings, con: K.concept, who: K.person, tales: T.list };
function render() {
  $('#top').inert = false; P.stop(); T.stop(); G.stop(); C.stop(); const [k, v] = at.split(':'); try { sessionStorage.setItem('safety-sim:at', at); } catch { /* 없어도 된다 */ }
  if (k === 'run') return S.run ? draw() : home(); if (k === 'practice') return practice(v); if (k === 'home') return home(); if (k === 'story') return story(v); if (k === 'guide') return guide(v);
  if (k === 'sub') { phase('sub'); const u = findSub(D.B, v); pick = pick.length ? pick.filter((m) => owned(D.B, S.star).includes(m)).slice(0, u.team) : []; if (u.team === 1) pick = [S.mate]; app.innerHTML = `<main class="page p-sub">${U.sub(D, S, v, pick)}</main>`; paint(app); return toTop(); }
  if (k === 'end' || !FIND[k]) return home(); if (k === 'who') { S.read = { ...S.read, [v]: bondLevel(D.B, S.bond[v] ?? 0) }; } phase(k); app.innerHTML = `<main class="page p-${k}">${FIND[k](D, S, v)}</main>`; toTop();
}
function go(to) { if (to === at) return render(); const was = at; if (to === 'home') trail = []; else if (at !== 'end') trail.push(at); at = to; if (to.startsWith('sub:') && !was.startsWith('sub:')) pick = S.team; render(); if (was === 'home' && at !== 'home') history.pushState({ in: 1 }, ''); }
function back() { const c = $('.cover [data-act=stay]', app); if (c) return c.click(); at = trail.pop() ?? 'home'; if (at === 'run' && !S.run) at = 'home'; render(); }
addEventListener('popstate', () => { if (at === 'home') return; back(); if (at !== 'home') history.pushState({ in: 1 }, ''); });

const PASS = 'safety-sim:pass'; // 새 판으로 바꿀 때는 시작 화면을 한 번 건너뛴다
function start() { phase('start'); app.insertAdjacentHTML('beforeend', startHtml()); const n = $('.start', app); n.classList.toggle('calm', S.set.calm); $('#top').inert = true; $('.home', app).inert = true; paint(n); }
function opened() { // 처음 온 사람은 바로 지도로, 하던 것이 있으면 최근 진행 상황을 본다
  const n = $('.start', app); if (!n || n.classList.contains('told')) return; if (!DB.worth(S)) return home(); const next = nextSub(D.B, S.star), tale = Object.keys(S.tale).find((k) => S.tale[k]?.now);
  n.classList.add('told'); $('.optap', n).remove(); n.insertAdjacentHTML('beforeend', recentHtml(D, S, subOpen(D.B, S.star, next) ? next : '1-1', tale, pending(D.B, S.star))); $('.oplog h2', n).focus({ preventScroll: true });
}
function home(stay = false) {
  C.stop();   $('#top').inert = false; if (fresh && !offer) { fresh = false; keep(); try { sessionStorage.setItem(PASS, '1'); } catch { /* 없어도 된다 */ } return location.reload(); }
  phase('home'); at = 'home'; trail = []; const next = nextSub(D.B, S.star); if (S.run?.sub && !stay) shown = findSub(D.B, S.run.sub).stage;
  app.innerHTML = U.home(D, S, shown, { mate: S.mate, line, next: subOpen(D.B, S.star, next) ? next : '1-1', issue: pending(D.B, S.star), failed: DB.failed, legal: LEGAL }); paint(app);
}
function guide(v) { // 개념서. 원고는 처음 열 때 읽는다
  phase('guide'); const here = at, show = () => { if (at === here) { G.open(app, D, S, v); toTop(); } }; if (D.guide) return show();
  top('<h1>개념서</h1>'); app.innerHTML = '<p class="boot">불러오는 중</p>'; G.chapters().then(() => { D.guide = true; show(); }).catch(() => { if (at === here) app.innerHTML = '<p class="boot">개념서를 불러오지 못했습니다. 통신을 확인하고 다시 열어 주십시오.</p>'; });
}
function ended(id) { // 이야기가 끝난 뒤 갈 곳. 대형 이슈의 앞 이야기는 현장으로, 뒷이야기를 처음 봤으면 다음 장소로 이어진다
  const n = D.B.scenes.find((e) => e.id === id)?.stage; if (!n) return false; if (id.endsWith('o') && !S.star[`b${n}`]) { issue(n); return true; }
  if (id.endsWith('c') && S.tale[id].ends === 1) { phase('travel'); toTop(); C.travel(app, { D, n, sfx, onNext: () => { shown = Math.min(D.B.stages.length, n + 1); if (n === D.B.stages.length) shown = 1; go('home'); } }); return true; } return false;
}
function issue(n) { S.run = newCrisis(D.bank, D.B, S.log, S.tick, { seed: seed() + S.tick * (SEED === null ? 0 : 977), n, day: S.day }); S.draft = null; briefed = ''; keep(); trail = ['home']; at = 'run'; render(); }
function story(id, done = back) { // 이야기 한 편. 한 줄 넘길 때마다 저장한다
  if (!Tale.opened(D.B, S, id)) return back(); if (!S.tale[id]?.now) { S = Tale.begin(D.B, S, id); keep(); } const was = { ...S.bond }; phase('story'); toTop();
  const put = (n) => { const same = n === S; S = n; if (!same) keep(); return S; };
  T.play(app, { D, id, get: () => S, sfx, next: () => put(Tale.next(D.B, S, id)), choose: (i) => put(Tale.choose(D.B, S, id, i)), skip: () => put(Tale.skip(D.B, S, id)), onEnd() { if (id.startsWith('m-')) { phase('join'); return U.join(app, { D, who: id.slice(2), sfx, onNext: done }); } if (ended(id)) return; phase('taleend'); app.innerHTML = `<main class="page p-taleend">${T.end(D, S, id, was)}</main>`; paint(app); sfx('win'); toTop(); } });
}
function begin(opt) { S.run = newRun(D.bank, D.B, S.log, S.tick, { seed: seed() + S.tick * (SEED === null ? 0 : 977), day: S.day, ...opt }); S.mate = opt.mate; S.draft = null; briefed = ''; keep(); trail = opt.sub ? ['home', `sub:${opt.sub}`] : trail.filter((v) => v !== 'run'); if (!opt.sub && at !== 'run' && at !== 'end') trail.push(at); at = 'run'; render(); }
const loud = () => { setSound(S.set.sound); setMusic(S.set.sound && S.set.music); }; // 소리를 끄면 음악도 꺼진다
const enter = (id, team) => { S.team = team.length > 1 ? team : S.team; begin({ mate: team[0], team, sub: id, avoid: S.last[id] ?? [] }); };
const step = () => { S.run = advance(D.bank, D.B, S.log, S.tick, S.run); keep(); draw(); };
function draw() { // 근무 상태에 맞는 화면 하나를 그린다
  const s = S.run; if (!s) return home(); at = 'run'; toTop();
  if (s.phase === 'act' || s.phase === 'fallen') { P.stop(); phase(s.phase); return C[s.phase](app, { D, s, sfx, onGo: step }); }
  if (s.phase === 'route' || s.phase === 'rested') return route(s); if (s.phase === 'end') return finish(s); if (s.phase === 'judged') return step();
  const x = round(D.bank, s), q = D.bank.byId.get(s.q.id), tag = String(s.node.kind === 'drill' ? s.log.length : s.step + s.node.kind + (s.crisis ? x.game : '')), key = `${s.q.id}:${s.q.seed}`;
  const play = () => { phase('play'); $$('.cover', app).forEach((e) => e.remove()); P.start(app, { x, s: S.run, q, B: D.B, bank: D.bank, cast: D.cast, calm: S.set.calm, onDone, draft: S.draft?.k === key ? S.draft.a : [], onDraft(a) { S.draft = { k: key, a: a.slice(0, 40).map((v) => v.slice(0, 1200)) }; keep(); }, onHint() { const n = hint(S.run); if (n === S.run) return null; S.run = n; keep(); return n; }, onSkill: skill }); };
  if (briefed === tag) return play(); briefed = tag; P.stop(); phase('brief'); top(P.hud(s, D.B)); app.innerHTML = '<section class="play idle"></section>'; P.brief(app, { game: x.game, node: s.node, cast: D.cast, team: s.team, last: !!s.crisis && s.step === crisisOf(D.B, s.crisis).acts.length - 1, onGo: play });
}
function skill(who) { // who가 없으면 협동
  const was = S.run, n = who ? useSkill(D.bank, D.B, S.log, S.tick, was, who) : coop(D.B, was); if (n === was) return null; S.run = n; keep();
  if (who) return { s: n, who: [who], text: `${D.cast[who].name}: ${D.cast[who].act[0]}`, redraw: n.q.id !== was.q.id ? draw : null }; const pair = pairOf(D.B, was.team), two = pair ?? was.team.slice(0, 2); return { s: n, who: two, text: `${two.map((m) => D.cast[m].name).join(', ')} 협동${pair ? ' 점검, 재점검' : ''}` };
}
async function onDone(a) {
  const was = S.run, id = S.run.q.id, first = !S.log[id], r = answer(D.bank, D.B, S.log, S.tick, S.run, a); if (!r.result) return; S.run = r.s; S.log = r.log; S.tick = r.tick; S.draft = null; keep();
  if (r.result.retry) { phase('again'); const who = (S.run.team ?? [S.run.mate]).find((m) => D.B.act[m].retry || D.B.skill[m].again) ?? S.run.mate; await P.cutin(app, { who: [who], text: '한 번 더', cast: D.cast }); if (at === 'run' && S.run?.q.id === id) draw(); return; }
  phase('report'); top(P.hud(r.s, D.B)); P.verdict(app, { r: r.result, q: D.bank.byId.get(id), s: S.run, cast: D.cast, B: D.B, first, onNext: !was.crisis ? step : () => { phase('scene'); toTop(); C.after(app, { D, was, s: S.run, ok: r.result.ok, sfx, onNext: step }); } });
}
function route(s) {
  P.stop(); const p = D.cast[s.mate], rest = s.phase === 'rested', host = rest ? (s.team ? s.team.find((m) => D.cast[m].role === '안전') ?? s.mate : 'blue') : s.mate, h = D.cast[host], word = rest ? h.rest ?? h.good[2] : s.hp <= 2 ? p.bad[0] : p.hi[s.step % 3]; phase(rest ? 'rested' : 'route'); top(P.hud(s, D.B));
  const card = (o, i) => (o.kind === 'rest' ? `<button class="way rest" data-way="${i}">${icon('cup')}<b>휴게소</b><small>체력 +${D.B.rest}</small>${chibi(s.team ? s.mate : 'blue')}</button>` : `<button class="way${o.kind === 'risk' ? ' risk' : ''}" data-way="${i}" style="--z:${COLOR[o.zone] ?? '#7d93ad'}">${icon(o.game)}<b>${P.GAME[o.game][0]}</b><small>${o.kind === 'risk' ? (s.team?.length > 1 ? '위험 작업 · 2인 1조' : '위험 작업') : s.sub ? P.GAME[o.game][1] : SHORT[o.zone] ?? '여러 구역'}</small>${o.kind === 'risk' ? (s.team ?? ['red']).slice(0, 1).map(chibi).join('') : ''}</button>`);
  app.innerHTML = `<main class="page route"><ol class="trail" aria-label="근무 ${s.step + 1}/${D.B.steps + 1}">${Array.from({ length: D.B.steps + 1 }, (_, i) => `<li class="${i < s.step ? 'done' : i === s.step ? 'now' : ''}">${i === D.B.steps ? icon('flag') : i === s.step ? chibi(s.mate) : ''}</li>`).join('')}</ol><div class="duo"><div class="fig">${portrait(host, { mood: rest ? 3 : 2, name: h.name })}</div><p class="bub"><b>${h.name}</b>${esc(word)}</p></div><div class="ways">${rest ? '<button class="btn pri" data-act="next">다시 근무</button>' : s.opts.map(card).join('')}</div></main>`;
}
function finish(s) {
  P.stop(); const team = s.team ?? [s.mate], lv = (v) => team.map((m) => bondLevel(D.B, v.bond[m] ?? 0)), was = lv(S), e = settle(D.B, S, s); S = e.S; keep(); const now = lv(S), rose = team.filter((_, i) => now[i] > was[i]); at = 'end'; trail = s.sub ? ['home', `sub:${s.sub}`] : trail; if (e.ev.star === null) return list(s, rose, e.ev); if (s.crisis) return solved(s, rose, e.ev);
  const ev = e.ev, u = findSub(D.B, s.sub), next = nextSub(D.B, S.star), fresh = next !== s.sub && S.star[next] === undefined ? next : null;
  const leave = () => { const n = ev.passed ? pending(D.B, S.star) : null; if (n) { trail = ['home']; at = `story:b${n}-o`; return story(at.slice(6)); } if (ev.passed) { shown = Math.min(D.B.stages.length, u.stage + 1); go('home'); toast(u.stage < D.B.stages.length ? `Stage ${u.stage + 1}. ${D.B.stages[u.stage].name} 열림` : 'Stage 5 통과'); } else if (fresh) { at = 'home'; trail = []; go(`sub:${fresh}`); } else go('home'); };
  after = () => { if (!ev.mate) return leave(); const who = ev.mate; ev.mate = null; trail = ['home', 'tales']; at = `story:m-${who}`; story(at.slice(6), leave); };
  const show = () => { phase('clear'); U.clear(app, { D, u, ev, bond: rose, bonds: S.bond, next: fresh || ev.passed, sfx, onNext: () => after(), onAgain: () => { if (ev.mate) return after(); at = 'home'; trail = []; go(`sub:${s.sub}`); }, onList: () => list(s, rose, ev, show) }); }; show();
}
function solved(s, bond, ev) { // 대형 이슈를 해결했다. 처음이면 뒷이야기로 이어진다
  const id = `b${s.crisis}-c`; trail = ['home']; phase('clear'); toTop(); C.solved(app, { D, s, ev, bond, sfx, onList: () => list(s, bond, ev, () => solved(s, bond, ev)), onNext: () => { if (S.tale[id]?.ends) { shown = s.crisis; return go('home'); } at = `story:${id}`; story(id, () => go('home')); } });
}
function list(s, rose, ev, ret = null) { // 푼 문제. 체력이 다했거나 개념 연습이 끝났을 때는 이 화면으로 끝난다
  phase('end'); const p = D.cast[s.mate], drill = !!s.concept; top(`<h1>${ret ? '푼 문제' : drill ? '연습 끝' : s.clear ? '퇴근' : '기준 미달'}</h1>`);
  app.innerHTML = `<main class="page end">${ret ? '' : `<div class="duo"><div class="fig">${portrait(s.mate, { mood: s.clear ? 'happy' : 'hurt', name: p.name })}</div><div><p class="bub"><b>${p.name}</b>${esc(p[s.clear ? 'good' : 'bad'][s.log.length % 3])}</p><dl class="nums"><div><dt>맞힘</dt><dd>${ev.ok}<small> / ${ev.all}</small></dd></div>${s.clear ? `<div><dt>연속</dt><dd>${s.best}</dd></div>` : `<div><dt>통과</dt><dd>${need(D.B, ev.all, 0)}</dd></div>`}<div><dt>호감도</dt><dd>+${ev.gain[s.mate]}</dd></div></dl></div></div>`}${rose.map((m) => `<p class="unlock">${icon('star')}${D.cast[m].name} 호감도 ${bondLevel(D.B, S.bond[m])}</p>`).join('')}<ul class="done">${s.log.map((l) => { const q = D.bank.byId.get(l.id); return `<li class="${l.s >= D.B.pass ? 'ok' : 'no'}"><details><summary>${icon(l.s >= D.B.pass ? 'ok' : 'no')}<span>${esc(q.p)}</span></summary>${K.model(q)}</details></li>`; }).join('')}</ul><div class="foot">${ret ? '<button class="btn pri" data-k="ret">결과로 돌아가기</button>' : s.sub ? `<button class="btn pri" data-act="retry">다시 도전</button>` : '<button class="btn pri" data-act="back">돌아가기</button>'}</div></main>`; toTop();
  $('[data-k=ret]', app)?.addEventListener('click', ret);
}
let drillN = 0;
function practice(g) { // 기록을 남기지 않는 연습
  const lv = D.B.stages.find((st) => [...st.games, ...st.boss, ...st.subs.flatMap((u) => u.boss ?? [])].includes(g))?.id ?? 1, all = fit(D.bank, g).filter((q) => q.p.length < 90 && q.a.length <= 5); let x = null, q = null; for (let i = 0; !x && i < 40; i++) { q = all[(seed() + drillN++ * 37) % all.length]; x = makeRound(D.bank, g, q.id, seed() % 1e6 + drillN, lv); } if (!x) return back();
  let s = { mate: S.mate, node: { kind: 'train' }, hints: 1, log: [], hp: 5, max: 5, combo: 0, q: { id: q.id } }; phase('brief'); top('<h1>연습</h1>'); app.innerHTML = '<section class="play idle"></section>';
  P.brief(app, { game: g, node: {}, cast: D.cast, steps: D.howto[g], onGo: () => { phase('play'); P.start(app, { x, s, q, B: D.B, bank: D.bank, cast: D.cast, calm: true, onHint: () => (s = { ...s, hints: 0, hinted: true }), onDone(a) { const v = grade(D.bank, x, a); phase('report'); P.verdict(app, { r: { ok: v >= D.B.pass, score: v, hurt: 0 }, q, s, cast: D.cast, B: D.B, train: true, onNext: () => practice(g) }); } }); } });
}
async function restore(text, quiet) { // 링크나 코드에서 기록을 읽는다. 이 기기에 기록이 있으면 어느 쪽을 쓸지 묻는다
  const v = await DB.parse(text), msg = (t) => { const m = $('#mvmsg'); if (m) m.textContent = t; else toast(t); }; if (!v) { if (!quiet) msg('링크가 올바르지 않습니다. 처음부터 끝까지 복사했는지 확인하십시오.'); return false; }
  offer = v; if (!DB.worth(S) || JSON.stringify(v) === JSON.stringify(S)) { ACT.take(); return true; } P.stop(); T.stop(); if (at === 'run' || at.startsWith('story:')) home(); $$('.cover', app).forEach((e) => e.remove()); app.insertAdjacentHTML('beforeend', K.choice(D, S, v)); $('[data-act=take]', app).focus(); return true;
}
const warm = (k) => { const f = faceOf(D.B, 3, S.bond[k] ?? 0); return f === 4 && !S.bond[k] ? 3 : f; }; // 말을 걸 때의 표정. 호감도를 따른다
async function newest() { // 새 판이 있으면 다 받을 때까지 기다린다
  try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); const w = r?.installing; if (w) await new Promise((ok) => w.addEventListener('statechange', () => { if (w.state === 'activated' || w.state === 'redundant') ok(); })); } catch { /* 통신이 끊기면 지금 판을 다시 연다 */ }
}
function watch(sw) { // 새 판을 받으면 첫 화면에서 저절로 바꾼다. 문제를 푸는 중에는 기다린다
  if (sw.controller) sw.addEventListener('controllerchange', () => { fresh = true; if (at !== 'home') return; if (document.body.dataset.phase === 'start') return location.reload(); home(); });
  sw.register('sw.js').catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) sw.getRegistration().then((r) => r?.update()).catch(() => {}); });
}
const ACT = {
  home: () => go('home'), begin: opened, back, resume: () => { briefed = ''; go('run'); }, next: step, depart: () => { const id = at.split(':')[1]; if (pick.length === findSub(D.B, id).team) enter(id, [...pick]); }, retry: () => { const id = trail.at(-1)?.split(':')[1]; at = 'home'; trail = []; go(id ? `sub:${id}` : 'home'); },
  veil: () => G.veiled(app), pdf: (b) => G.pdf(b), turn: (b) => { const { id, done } = b.dataset; if (done && !S.note.includes(done)) { S.note = [...S.note, done]; keep(); } if (!id) return back(); at = `guide:${id}`; const ch = `guide:${id.split('.')[0]}`; if (/^guide:\d-\d$/.test(trail.at(-1) ?? '')) trail[trail.length - 1] = ch; render(); },
  talk: () => { const p = D.cast[S.mate]; line++; $('#talk').innerHTML = `<b>${p.name}</b>${esc(p.hi[line % 3])}`; live(p.hi[line % 3]); const v = $('.desk .fig .who'); setMood(v, S.mate, [warm(S.mate), 2, 3][line % 3]); reactPortrait(v, 'tap'); },
  tale: (b) => { at = 'tales'; go(`story:${b.dataset.id}`); },
  save: async () => { const r = await DB.copy(S); if (r.ok) return toast('저장했습니다. 이어하기 링크를 복사했습니다.'); if (at !== 'load') go('load'); const t = $('#code'); t.value = r.text; t.select(); $('#mvmsg').textContent = '저장했습니다. 이 창에서는 자동 복사가 막혀 있습니다. 위 링크를 길게 눌러 복사하십시오.'; },
  refresh: async () => { toast('새 판을 확인하고 있습니다.'); keep(); await Promise.race([newest(), new Promise((ok) => setTimeout(ok, 15000))]); location.reload(); },
  import: () => restore($('#code').value), take: () => { S = offer; offer = null; loud(); keep(); const n = Object.keys(S.log).length; shown = findSub(D.B, nextSub(D.B, S.star)).stage; go('home'); toast(`불러왔습니다. 푼 문제 ${n}개`); }, stay: () => { offer = null; $$('.cover', app).forEach((e) => e.remove()); },
  wipe: (b) => { if (b.dataset.sure) { S = empty(D.B); keep(); b.textContent = '지웠습니다'; b.disabled = true; } else { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 모두 지워집니다'; } },
};
let tap = { t: -1e9, x: 0, y: 0, at: '' };
function twice(e) { // 화면이 바뀐 직후 같은 자리를 한 번 더 누른 것은 두 번 누르기로 보고 넘긴다. 바로 근무가 시작되는 동료와 갈림길 단추에만 쓴다
  const was = tap; if (!e.isTrusted || !e.clientX) return false; tap = { t: e.timeStamp, x: e.clientX, y: e.clientY, at };
  return !!e.target.closest('[data-solo],[data-way]') && e.timeStamp - was.t < 350 && was.at !== at && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 12;
}
document.addEventListener('click', (e) => {
  const m = e.target.closest?.('.veil mark'); if (m) return G.peek(m);
  const b = e.target.closest?.('[data-go],[data-act],[data-way],[data-drill],[data-poke],[data-stage],[data-solo],[data-pick],[data-train],[data-issue]'); if (!b || b.disabled || !S || twice(e)) return; const d = b.dataset;
  if (d.act === 'hint' || d.act === 'go' || (d.act === 'next' && S.run?.phase !== 'rested')) return; sfx('tap'); // 문제 화면이 직접 맡는 단추
  if (d.go) go(d.go); else if (d.issue) { const n = Number(d.issue); if (S.tale[`b${n}-o`]?.ends) issue(n); else { if ($('.start', app)) home(); go(`story:b${n}-o`); } } else if (d.way) { S.run = choose(D.bank, D.B, S.log, S.tick, S.run, Number(d.way)); keep(); draw(); } else if (d.drill) begin({ mate: S.mate, concept: d.drill, choice: !stageOpen(D.B, S.star, 4) }); else if (d.train) go(`practice:${d.train}`);
  else if (d.stage) { const n = Number(d.stage); if (n >= 1 && n <= D.B.stages.length) { shown = n; home(true); $(`.turn[data-stage="${n + 1}"]:not(:disabled),.turn`)?.focus({ preventScroll: true }); } } else if (d.solo) { if (at.startsWith('sub:')) enter(at.split(':')[1], [d.solo]); }
  else if (d.pick) { const u = findSub(D.B, at.split(':')[1]), y = app.scrollTop; pick = pick.includes(d.pick) ? pick.filter((m) => m !== d.pick) : [...pick, d.pick].slice(-u.team); render(); app.scrollTop = y; $(`[data-pick="${d.pick}"]`)?.focus({ preventScroll: true }); }
  else if (d.poke) { const p = D.cast[d.poke]; line++; const k = line % 9, m = [3, 2, 3, warm(d.poke), warm(d.poke), warm(d.poke), 1, 1, 1][k]; const v = $('.who', b); setMood(v, d.poke, m); reactPortrait(v, 'tap'); $('#talk').textContent = [...p.hi, ...p.good, ...p.bad][k]; } else ACT[d.act]?.(b);
});
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.plot,.veil mark')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
app.addEventListener('input', (e) => { if (e.target.id === 'find') { const h = K.find(D, S, e.target.value); $('#found').innerHTML = h; $('#shelf').hidden = !!h; } if (e.target.id === 'gfind') { const h = G.find(S, e.target.value); $('#gfound').innerHTML = h; $('#gshelf').hidden = !!h; } });
app.addEventListener('change', (e) => { const k = e.target.dataset?.set; if (k) { S.set = { ...S.set, [k]: e.target.checked }; loud(); unlock(); keep(); } });
addEventListener('pointerdown', unlock, { passive: true });
addEventListener('paste', (e) => { const t = e.clipboardData?.getData('text') ?? ''; if (/#s=[zj]/.test(t) && S) { e.preventDefault(); restore(t); } }); // 어느 화면에서든 링크를 붙여 넣으면 복구한다
const fromLink = async () => { const h = location.hash; if (!h.startsWith('#s=')) return false; history.replaceState(history.state, '', location.pathname + location.search); return restore(h); };
addEventListener('hashchange', fromLink);
try {
  const [bank, zones, cast, balance, stages, clips, howto, tales, meet, fx, issues] = await Promise.all([document.body.dataset.lock ? unlockBank(app, document.body.dataset.lock) : load('bank'), ...['zones', 'cast', 'balance', 'stages', 'clips', 'howto', 'story', 'meet', 'fx', 'crisis'].map(load)]), B = { ...balance, stages, story: tales, meet, ...crisis(issues) }; Object.assign(D, { bank: index(bank, clips), zones, cast, B, howto }); D.bank.area = { ...areas(B), ...spots(B) }; setCast(cast);
  S = await DB.boot(D); setFx(fx); onSfx(duck); loud(); globalThis.__sim = { music: playing, get s() { return S; }, D, round: () => round(D.bank, S.run), loops: loopCount, link: () => DB.copy(S).then((r) => r.text) }; shown = Math.max(...stages.filter((st) => stageOpen(B, S.star, st.id)).map((st) => st.id)); let was = ''; try { was = sessionStorage.getItem('safety-sim:at') ?? ''; } catch { /* 처음 연 창 */ }
  let pass = SEED !== null && !location.search.includes('start'); try { pass ||= !!sessionStorage.getItem(PASS); sessionStorage.removeItem(PASS); } catch { /* 저장소를 못 쓰는 창 */ } // 시드를 준 검사 주소는 지도부터 연다
  home(); if (!(await fromLink())) { if (was === 'run' && S.run) ACT.resume(); else if (was.startsWith('story:') && S.tale[was.slice(6)]?.now) { go('tales'); go(was); } else if (was.startsWith('guide')) { go('menu'); if (was !== 'guide') go('guide'); go(was); } else if (!pass) start(); } // 화면이 저절로 새로고침돼도 하던 문제나 이야기로 돌아온다
  if ('serviceWorker' in navigator && document.body.dataset.build && location.protocol === 'https:' && !/claude/.test(location.hostname)) watch(navigator.serviceWorker);
} catch (e) { console.error(e); app.innerHTML = '<p class="boot">자료를 불러오지 못했습니다. 새로고침해 주십시오.</p>'; }
