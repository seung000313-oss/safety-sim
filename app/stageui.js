// 스테이지 화면: 첫 화면, 소 스테이지 안내와 편성, 클리어 창, 새 동료, 클리어 조건, 연습 목록
import { F, bits, shake, pop, flash } from './fx.js';
import { $, esc, icon, stars, top, loop, live, still, PACE } from './ui.js';
import { portrait } from './art.js';
import { stageMap, plotArt } from './map2.js';
import { pixel } from './scene.js';
import { GAME } from './play.js';
import { findSub, tally, stageOpen, subOpen, owned, need, inField } from '../core/stage.js';
import { faceOf } from '../core/run.js';
import { IDS } from '../core/games.js';
import { crisisOf, reachable } from '../core/crisis.js';

const total = (B, u) => B.steps * u.q + B.boss, look = (D, S) => (u) => ({ star: S.star[u.id], n: S.star[u.id] === undefined ? 0 : S.star[u.id] + 1, open: subOpen(D.B, S.star, u.id) });
export const range = (D, u) => [u.q * (D.B.steps - 2) + D.B.boss, total(D.B, u)]; // 휴게소에 들르면 문제가 줄어든다
export const fieldNames = (D, k) => D.B.field[k].map((f) => D.zones.find((z) => z.id === f)?.name ?? D.zones.flatMap((z) => z.concepts).find((c) => c.id === f)?.name).filter(Boolean);

export function home(D, S, st, { mate, line, next, issue, failed, legal }) {
  const B = D.B, T = B.stages[st - 1], t = tally(B, S.star, st), open = stageOpen(B, S.star, st), p = D.cast[mate], u = findSub(B, next), here = S.run?.sub ?? next, team = S.run?.team ?? [mate];
  top('<h1 class="logo">산업안전시뮬레이터</h1>', true);
  return `<main class="home s${st}"><div class="land"><div class="sky" aria-hidden="true">${'<i></i>'.repeat(3)}</div>
  <div class="stagebar"><button class="turn" data-stage="${st - 1}" aria-label="앞 스테이지"${st > 1 ? '' : ' disabled'}>${icon('left')}</button><div><b>Stage ${st}. ${T.name}</b><span>${icon('star', 'on')}${t.sum} / 27</span></div><button class="turn" data-stage="${st + 1}" aria-label="다음 스테이지"${st < B.stages.length ? '' : ' disabled'}>${icon('right')}</button></div>
  ${stageMap(T, look(D, S), here, team.map((m, i) => [m, here, i === 0]))}${open ? '' : `<p class="shutnote">${icon('lock')}${tally(B, S.star, st - 1).pass ? `Stage ${st - 1}의 대형 이슈를 해결하면 열립니다` : `Stage ${st - 1}에서 별 ${B.star.pass}개, 구역마다 별 1개 이상`}</p>`}${reachable(B, S.star, st) ? `<button class="issue${S.star[`b${st}`] ? '' : ' hot'}" data-issue="${st}">${icon(S.star[`b${st}`] ? 'ok' : 'flag')}대형 이슈: ${crisisOf(B, st).title}</button>` : ''}</div>
  <section class="desk"><button class="fig" data-act="talk" aria-label="${p.name}에게 말 걸기">${portrait(mate, { name: p.name })}</button><div class="say"><p class="bub" id="talk"><b>${p.name}</b>${esc(p.hi[line % 3])}</p>${S.run ? `<button class="btn pri" data-act="resume">${S.run.crisis ? '대형 이슈 ' : S.run.sub ? S.run.sub + ' ' : ''}이어서 근무</button>` : issue ? `<button class="btn pri" data-issue="${issue}">${crisisOf(B, issue).title}</button>` : `<button class="btn pri" data-go="sub:${next}">${next} ${u.name}</button>`}<div class="two"><button class="btn" data-go="tales">이야기</button><button class="btn" data-go="rules">클리어 조건</button></div></div></section>${failed ? '<p class="warn">저장 공간이 부족해 기록이 남지 않습니다. 저장 단추로 링크를 복사해 두십시오.</p>' : ''}<footer class="legal">${legal.map((v) => `<p>${v}</p>`).join('')}</footer></main>`;
}
const cond = (D, u, best) => { const [lo, hi] = range(D, u), b = (n) => (lo === hi ? need(D.B, hi, n) : `${need(D.B, lo, n)}~${need(D.B, hi, n)}`), row = (n, t, s) => `<li class="${best !== undefined && best >= n ? 'got' : ''}">${stars(n)}<span>${t}</span><small>${s}</small></li>`; return `<ul class="cond">${row(0, '정답 70% 이상, 통과', `${b(0)}문제`)}${row(1, '정답 80% 이상', `${b(1)}문제`)}${row(2, '정답 90% 이상', `${b(2)}문제`)}${row(3, '모든 문제 정답', `${lo}~${hi}문제`)}</ul>`; };
const fit = (D, k, u) => { const n = D.bank.items.filter((q) => inField(u.c, q.c)); return Math.round(n.filter((q) => inField(D.B.field[k], q.c)).length / n.length * 100); };
export function mateCard(D, k, small, on, attr) { const p = D.cast[k], r = p.role === '위험' ? 'red' : p.role === '안전' ? 'blue' : 'yellow'; return `<button class="pcard" ${attr} aria-pressed="${on}" style="--z:${p.tint}"><div class="pt">${portrait(k, { name: p.name })}</div><b>${p.name}<em class="role ${r}">${p.role}</em></b><small>${small}</small></button>`; }
export function sub(D, S, id, pick) {
  const u = findSub(D.B, id), T = D.B.stages[u.stage - 1], open = subOpen(D.B, S.star, id), best = S.star[id], mine = owned(D.B, S.star), names = [...new Set(u.c.map((c) => D.zones.find((z) => z.id === c)?.name ?? D.zones.flatMap((z) => z.concepts).find((v) => v.id === c)?.name))], m = u.mate && D.cast[u.mate], solo = u.team === 1, deep = u.stage > 1;
  top(`<h1>${id} ${u.name}</h1>`);
  const card = (k) => mateCard(D, k, deep ? `담당 ${fit(D, k, u)}%<br>${D.cast[k].trait}<br><b>${D.cast[k].act[0]}</b> ${D.cast[k].act[1]}` : D.cast[k].trait, pick.includes(k), solo ? `data-solo="${k}"` : `data-pick="${k}"`);
  return `<div class="subhead"><div class="lot">${pixel(`lot${id}${best}`, plotArt(T, u.i, best === undefined ? 0 : best + 1), 168, 184, 'px')}</div><div><p class="form">Stage ${u.stage}. ${T.name}<br>${T.form}</p><p>${esc(names.slice(0, 5).join(', '))}${names.length > 5 ? ` 외 ${names.length - 5}` : ''}</p></div><p class="games">${[...new Set([...u.games, ...u.boss])].map((g) => `<span>${icon(g)}${GAME[g][0]}</span>`).join('')}</p></div>
  <h2 class="sh">클리어 조건</h2>${cond(D, u, best)}${m ? `<p class="prize">${mine.includes(u.mate) ? `${portrait(u.mate, { face: true })}<span>${m.name} 합류함</span>` : `<i class="shade">${portrait(u.mate, { face: true })}</i><span>처음 통과하면 새 동료가 합류합니다</span>`}</p>` : ''}
  ${open ? `<h2 class="sh">${solo ? '동료를 고르면 시작합니다' : `동료 ${u.team}명`}${solo ? '' : `<small>${pick.length} / ${u.team}</small>`}</h2>${solo ? '' : '<p class="tip2">특성은 함께 간 사람 것이 모두 적용됩니다. 담당 문제를 맞히면 협동 게이지가 2배로 찹니다.</p>'}<div class="cast team">${(deep ? [...mine].sort((a, b) => fit(D, b, u) - fit(D, a, u)) : mine).map(card).join('')}</div>${solo ? '' : `<div class="foot"><button class="btn pri" data-act="depart"${pick.length === u.team ? '' : ' disabled'}>근무 시작</button></div>`}` : `<p class="lockrow">${icon('lock')}${u.i ? `${u.stage}-${u.i}을 통과하면 열립니다` : `Stage ${u.stage - 1}에서 별 ${D.B.star.pass}개와 구역마다 별 1개 이상을 모으고 대형 이슈를 해결하면 열립니다`}</p>`}`;
}
export function type(root, sel, text, { slow = 1, hold = 0 } = {}) { // 대사를 한 글자씩 찍는다. 누르면 바로 다 보인다
  const e = $(sel, root); let n = -26 * hold, done = false; const end = () => { if (done) return; done = true; off(); e.textContent = text; }, off = loop((dt) => { n += dt * 26 * (n < 0 ? 1 : slow); if (!e.isConnected) return off(); e.textContent = text.slice(0, Math.max(0, Math.floor(n))); if (n >= text.length) end(); }); e.setAttribute('aria-label', text); if (still()) end(); return end;
}
export function clear(root, { D, u, ev, bond, bonds, onList, onNext, onAgain, onMap, next, sfx }) { // 동료가 나와 결과를 말하는 창
  const who = ev.team[ev.all % ev.team.length], p = D.cast[who], n = ev.star, mood = faceOf(D.B, n, bonds[who]), say = p.clear[mood - 1]; top(`<h1>${u.id} ${u.name}</h1>`);
  root.innerHTML = `<section class="clear n${n}" style="--z:${p.tint};--c:${p.color}"><div class="band" aria-hidden="true"></div><div class="actor">${portrait(who, { mood, name: p.name })}</div>${ev.team.length > 1 ? `<div class="mates2">${ev.team.filter((m) => m !== who).map((m) => portrait(m, { mood: faceOf(D.B, n, bonds[m]), face: true, name: D.cast[m].name })).join('')}</div>` : ''}
  <header><p>${n === 3 ? '무결점 완료' : '근무 완료'}</p><div class="big3" role="img" aria-label="별 3개 중 ${n}개">${[1, 2, 3].map((i) => `<span class="${i <= n ? 'on' : ''}" style="--i:${i}">${icon('star')}</span>`).join('')}</div><p class="tl2">${ev.ok} / ${ev.all} 정답${ev.was !== null && ev.was > n ? ` · 최고 기록 별 ${ev.was}개` : ''}</p></header>
  <div class="talkbox"><b>${p.name}</b><p id="line"></p><small>${n < 3 ? `별 ${n + 1}개까지 ${need(D.B, ev.all, n + 1) - ev.ok}문제` : '건물 완공'} · <span class="got">호감도 ${ev.team.map((m) => `<span${bond.includes(m) ? ' class="up"' : ''}>${D.cast[m].name} +${ev.gain[m]}${bond.includes(m) ? '↑' : ''}</span>`).join('')}</span></small><div class="acts"><button class="btn" data-k="list">푼 문제</button><button class="btn" data-k="again">다시</button><button class="btn pri" data-k="next">${ev.mate ? '계속' : next ? '다음' : '지도'}</button></div></div></section>`;
  const end = type(root, '#line', say); live(`별 ${n}개. ${say}`); for (let i = 1; i <= n; i++) setTimeout(() => { const box = $('.clear', root); if (!box) return; const p = bits(box), at = $(`.big3 span:nth-child(${i})`, box); sfx(i === 3 ? 'win2' : 'thud'); p.at(at, 'spark', F.bits.star); shake($('header', box), F.shake.star); pop(at, 1.3); if (i === 3) { flash(box); p.burst(box.clientWidth * 0.25, 0, 'paper', F.bits.party); p.burst(box.clientWidth * 0.75, 0, 'paper', F.bits.party); } }, (400 + i * 340) / PACE); if (!n) sfx('miss');
  $('.clear', root).addEventListener('click', (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return end(); ({ list: onList, again: onAgain, next: onNext ?? onMap })[k](); });
  $('[data-k=next]', root).focus({ preventScroll: true });
}
export function join(root, { D, who, onNext, sfx }) { // 새 동료 합류
  const p = D.cast[who]; top('<h1>새 동료</h1>'); root.innerHTML = `<section class="clear join" style="--z:${p.tint};--c:${p.color}"><div class="band" aria-hidden="true"></div><div class="actor">${portrait(who, { mood: 3, name: p.name })}</div><header><p>${p.job}</p><h2>${p.name}</h2><p class="tl2">${p.from}</p></header><div class="talkbox"><b>${p.name}</b><p id="line"></p><small>${p.trait}<br>${p.act[0]}: ${p.act[1]}</small><div class="acts"><button class="btn pri" data-k="next">계속</button></div></div></section>`;
  const end = type(root, '#line', p.join); sfx('win'); live(`${p.name} 합류. ${p.join}`); $('.clear', root).addEventListener('click', (e) => (e.target.closest('[data-k]') ? onNext() : end())); $('[data-k]', root).focus({ preventScroll: true });
}
export function rules(D, S) {
  top('<h1>클리어 조건</h1>'); const B = D.B;
  return `<section class="rule"><h2 class="sh">구역</h2><ul class="cond">${[[0, '정답 70% 이상, 통과'], [1, '정답 80% 이상'], [2, '정답 90% 이상'], [3, '모든 문제 정답']].map(([n, t]) => `<li>${stars(n)}<span>${t}</span></li>`).join('')}</ul><p>체력이 0이어도 70%를 맞힐 수 있으면 계속합니다. 체력이 0이고 70%를 맞힐 수 없으면 그때 근무가 끝납니다. 통과하면 다음 구역이 열리고, 건물은 별이 많을수록 완성됩니다. 다시 하면 문항이 바뀌고 가장 좋은 기록만 남습니다.</p><h2 class="sh">스테이지</h2><p>별 27개 가운데 ${B.star.pass}개 이상, 구역마다 별 1개 이상. 둘 다 채우면 대형 이슈가 일어납니다. 그곳에서 만난 세 사람과 함께 해결하면 다음 스테이지로 갑니다.</p><h2 class="sh">대형 이슈</h2><p>네 국면을 차례로 넘깁니다. 문제를 맞히면 위기가 줄고, 틀리면 체력이 1 줄어듭니다. 마지막 국면에서는 2가 줄어듭니다. 체력이 0이 되면 물러났다가 그 국면부터 다시 합니다.</p><h2 class="sh">동료</h2><p>3, 6, 9구역을 처음 통과하면 한 명씩 합류합니다.</p></section>
  ${B.stages.map((st) => { const t = tally(B, S.star, st.id), ok = stageOpen(B, S.star, st.id); return `<section class="shelf rul"><h2>Stage ${st.id}. ${st.name}<small>${ok ? `별 ${t.sum} / ${B.star.pass}${t.pass ? ' 통과' : ''}` : '잠김'}</small></h2><p>${st.form}</p><ul>${st.subs.map((v) => { const u = findSub(B, v.id), [lo, hi] = range(D, u); return `<li><button data-go="sub:${v.id}"><b>${v.id}</b><span>${v.name}</span>${S.star[v.id] === undefined ? `<small>${lo}~${hi}문제 · ${v.team}명${v.mate ? ' · 새 동료' : ''}</small>` : stars(S.star[v.id])}</button></li>`; }).join('')}</ul></section>`; }).join('')}`;
}
export function train(D) { // 연습 목록
  top('<h1>연습</h1>'); const at = (g) => D.B.stages.find((st) => [...st.games, ...st.boss, ...st.subs.flatMap((u) => [...(u.games ?? []), ...(u.boss ?? [])])].includes(g))?.id;
  return `<p class="tip2">기록과 체력에 영향을 주지 않습니다.</p>${D.B.stages.map((st) => { const l = IDS.filter((g) => at(g) === st.id); return l.length ? `<section class="shelf"><h2>Stage ${st.id}부터</h2><div class="trainl">${l.map((g) => `<button class="way" data-train="${g}">${icon(g)}<b>${GAME[g][0]}</b><small>${GAME[g][1]}</small></button>`).join('')}</div></section>` : ''; }).join('')}`;
}
