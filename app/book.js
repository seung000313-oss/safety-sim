// 메뉴 안의 화면: 도감, 오답, 인물, 기록, 설정
import { esc, keyed, icon, stars, top as bar } from './ui.js';
import { owned } from '../core/stage.js';
import { ACT, fieldNames, mateCard } from './stageui.js';
import { portrait } from './art.js';
import { stars as grade, past } from '../core/deck.js';
import { bondLevel } from '../core/bond.js';
import { COLOR } from './scene.js';

const top = (t) => { bar(`<h1>${esc(t)}</h1>`); return ''; };
export const pct = (a, b) => Math.round(a / Math.max(1, b) * 100);
export function zoneStat(D, log, z) { const cs = z.concepts.map((c) => ({ ...c, ...grade(D.bank, log, c.id) })), all = cs.reduce((s, c) => s + c.all, 0), got = cs.reduce((s, c) => s + c.got, 0), ok = cs.reduce((s, c) => s + c.ok, 0); return { cs, all, got, ok }; }
export const model = (q) => `<div class="ans">${q.a.length > 1 ? `<ol>${q.a.map((t) => `<li>${keyed(t)}</li>`).join('')}</ol>` : `<p>${keyed(q.a[0])}</p>`}${q.f ? `<p class="note">${esc(q.f)}</p>` : ''}${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}</div>`; // 모범 답안
const card = (q, l) => `<details class="qcard${l[3] ? '' : ' wrong'}"><summary><span class="mk2">${icon(l[3] ? 'ok' : 'no')}</span><span class="qp">${esc(q.p)}</span></summary>${model(q)}<p class="meta"><span>${l[1]}/${l[0]} 정답</span><span>${past(q) ? `출제 ${q.y.length}회 (${q.y.slice(0, 5).join(', ')}${q.y.length > 5 ? ' …' : ''})` : q.y[0]}</span></p></details>`;

export function menu() { return `${top('메뉴', 'home')}<nav class="menu">${[['guide', 'essay', '개념서'], ['tales', 'talk', '이야기'], ['rules', 'flag', '클리어 조건'], ['train', 'play', '연습'], ['dex', 'book', '도감'], ['wrong', 'redo', '오답'], ['people', 'people', '인물'], ['stat', 'chart', '기록'], ['load', 'link', '저장과 복구'], ['set', 'gear', '설정']].map(([k, i, t]) => `<button class="row" data-go="${k}">${icon(i)}<b>${t}</b></button>`).join('')}<button class="row" data-act="refresh">${icon('sync')}<b>새로고침</b></button></nav>`; }
export function dex(D, S) {
  const n = Object.keys(S.log).length; return `${top('도감', 'menu')}<div class="find"><input id="find" type="search" placeholder="푼 문제에서 찾기" aria-label="푼 문제에서 찾기" autocomplete="off"><span>${n} / ${D.bank.items.length}</span></div><div id="found"></div><div id="shelf">${D.zones.map((z) => { const st = zoneStat(D, S.log, z); return `<section class="shelf" style="--z:${COLOR[z.id]}"><h2>${esc(z.name)}<small>${st.got} / ${st.all}</small></h2><div class="tiles2">${st.cs.map((c) => `<button class="con${c.got ? '' : ' none'}" data-go="con:${c.id}"><b>${esc(c.name)}</b>${stars(c.star)}<i class="meter"><u style="width:${pct(c.got, c.all)}%"></u><s style="width:${pct(c.ok, c.all)}%"></s></i><small>${c.got} / ${c.all}</small></button>`).join('')}</div></section>`; }).join('')}</div>`;
}
export function find(D, S, word) { const w = word.trim(); if (w.length < 2) return ''; const hit = D.bank.items.filter((q) => S.log[q.id] && (q.p + q.a.join(' ').replace(/[[\]]/g, '')).includes(w)); return hit.length ? `<p class="cnt">${hit.length}개</p>` + hit.slice(0, 40).map((q) => card(q, S.log[q.id])).join('') : '<p class="cnt">없음</p>'; }
export function concept(D, S, id) {
  const z = D.zones.find((v) => v.id === id.split('.')[0]), c = z?.concepts.find((v) => v.id === id); if (!c) return dex(D, S);
  const g = grade(D.bank, S.log, id), qs = D.bank.byConcept.get(id).map((k) => D.bank.byId.get(k)), done = qs.filter((q) => S.log[q.id]).sort((a, b) => S.log[a.id][3] - S.log[b.id][3] || S.log[b.id][2] - S.log[a.id][2]), rest = qs.length - done.length;
  return `${top(c.name, 'dex')}<div class="conhead" style="--z:${COLOR[z.id]}"><span>${esc(z.name)}</span>${stars(g.star)}<span>${g.got} / ${g.all} 품 · ${g.ok} 맞힘</span><button class="btn pri" data-drill="${id}">5문제 풀기</button></div>${done.map((q) => card(q, S.log[q.id])).join('')}${rest ? `<p class="lockrow">${icon('lock')}아직 못 만난 문제 ${rest}개</p>` : ''}`;
}
export function wrong(D, S) {
  const l = D.bank.items.filter((q) => S.log[q.id] && !S.log[q.id][3]).sort((a, b) => S.log[b.id][2] - S.log[a.id][2]), by = Map.groupBy ? Map.groupBy(l, (q) => q.c) : l.reduce((m, q) => m.set(q.c, [...(m.get(q.c) ?? []), q]), new Map()), nm = Object.fromEntries(D.zones.flatMap((z) => z.concepts.map((c) => [c.id, c.name])));
  return `${top(`오답 ${l.length}`, 'menu')}${l.length ? [...by].map(([c, qs]) => `<section class="wr"><h2>${esc(nm[c])}<button class="btn sm" data-drill="${c}">5문제 풀기</button></h2>${qs.map((q) => card(q, S.log[q.id])).join('')}</section>`).join('') : `<div class="empty">${portrait('blue')}<p>오답이 없습니다.</p></div>`}`;
}
export function people(D, S) { const mine = owned(D.B, S.star); return `${top(`인물 ${mine.length} / ${Object.keys(D.cast).length}`)}<div class="cast team">${mine.map((k) => mateCard(D, k, `호감도 ${bondLevel(D.B, S.bond[k])}`, false, `data-go="who:${k}"`)).join('')}${D.B.stages.flatMap((st) => st.subs).filter((u) => u.mate && !mine.includes(u.mate)).map((u) => `<div class="pcard shut2"><div class="pt shade">${portrait(u.mate)}</div><b>${u.id}</b><small>처음 통과하면 합류</small></div>`).join('')}</div>`; }
export function person(D, S, k) {
  const p = D.cast[k]; if (!p || !owned(D.B, S.star).includes(k)) return people(D, S); const n = bondLevel(D.B, S.bond[k]), next = D.B.bond[n], role = { 위험: 'red', 안전: 'blue' }[p.role] ?? 'yellow', [act, does] = ACT[D.B.act[k]];
  return `${top(p.name)}<div class="who1"><button class="fig" data-poke="${k}" aria-label="말 걸기">${portrait(k, { name: p.name })}</button><div class="info"><p class="job"><em class="role ${role}">${p.role}</em>${p.job} · ${p.from}</p><p id="talk" class="bub">${esc(p.hi[0])}</p><p class="bond"><b>호감도 ${n}</b><i class="meter"><u style="width:${next ? pct(S.bond[k] - D.B.bond[n - 1], next - D.B.bond[n - 1]) : 100}%"></u></i><small>${next ? `${S.bond[k]} / ${next}` : '최고'}</small></p></div></div>
  <dl class="spec"><div><dt>${p.role}</dt><dd>${p.trait}</dd></div><div><dt>${act}</dt><dd>${does}. 근무마다 한 번, 담당 문제에서는 두 번까지 씁니다. Stage 2부터 쓸 수 있습니다.</dd></div><div><dt>담당</dt><dd>${esc(fieldNames(D, k).join(', '))}</dd></div></dl>
  <div class="eps">${p.ep.map(([t, l], i) => (n >= i + 2 ? `<details class="ep"><summary>${esc(t)}</summary>${l.map((v) => `<p>${esc(v)}</p>`).join('')}</details>` : `<p class="lockrow">${icon('lock')}이야기: 호감도 ${i + 2}</p>`)).join('')}</div>`;
}
export function stat(D, S) {
  const l = Object.entries(S.log), all = D.bank.items.length, tries = l.reduce((s, [, v]) => s + v[0], 0), hits = l.reduce((s, [, v]) => s + v[1], 0), rounds = new Map(); for (const q of D.bank.items) for (const y of q.y) { const r = rounds.get(y) ?? [0, 0, 0]; r[0]++; if (S.log[q.id]) r[1]++; if (S.log[q.id]?.[3]) r[2]++; rounds.set(y, r); }
  const line = (t, a, b, c) => `<li><span>${esc(t)}</span><i class="meter"><u style="width:${pct(b, a)}%"></u><s style="width:${pct(c, a)}%"></s></i><small>${c} / ${a}</small></li>`;
  return `${top('기록', 'menu')}<dl class="nums"><div><dt>푼 문제</dt><dd>${l.length}<small> / ${all}</small></dd></div><div><dt>정답률</dt><dd>${tries ? pct(hits, tries) : 0}%</dd></div><div><dt>근무</dt><dd>${S.day - 1}일</dd></div><div><dt>최고 연속</dt><dd>${S.best}</dd></div></dl><h2 class="sh">구역별 맞힌 문제</h2><ul class="bars">${D.zones.map((z) => { const s = zoneStat(D, S.log, z); return line(z.name, s.all, s.got, s.ok); }).join('')}</ul><h2 class="sh">회차별 맞힌 문제</h2><ul class="bars">${[...rounds].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([y, r]) => line(y, ...r)).join('')}</ul>`;
}
export function settings(D, S) { return `${top('설정', 'menu')}<div class="sets"><label class="row"><b>소리</b><input type="checkbox" role="switch" data-set="sound"${S.set.sound ? ' checked' : ''}></label><label class="row"><b>시간제한 없음</b><input type="checkbox" role="switch" data-set="calm"${S.set.calm ? ' checked' : ''}></label><section class="mv"><h2>처음부터</h2><p><button class="btn sm danger" data-act="wipe">기록 지우기</button></p></section></div>`; }
export function load() { return `${top('저장과 복구')}<div class="sets"><section class="mv"><h2>저장</h2><p>저장을 누르면 지금까지의 기록이 모두 든 링크가 복사됩니다. 메모나 채팅방에 붙여 두십시오.</p><p><button class="btn pri" data-act="save">${icon('save')}저장하고 링크 복사</button></p></section><section class="mv"><h2>복구</h2><p>링크를 열거나, 여기에 붙여 넣습니다.</p><textarea id="code" rows="4" aria-label="이어하기 링크" spellcheck="false" autocomplete="off"></textarea><p><button class="btn" data-act="import">불러오기</button></p><p id="mvmsg" role="status"></p></section></div>`; }
const sum = (D, S) => `<dl class="nums"><div><dt>별</dt><dd>${Object.values(S.star).reduce((a, v) => a + v, 0)}</dd></div><div><dt>푼 문제</dt><dd>${Object.keys(S.log).length}</dd></div><div><dt>근무</dt><dd>${S.day - 1}회</dd></div></dl>`;
export const choice = (D, a, b) => `<div class="cover"><div class="card brief" role="dialog" aria-modal="true" aria-label="기록 고르기"><h2>기록 고르기</h2><p><b>링크의 기록</b></p>${sum(D, b)}<p><b>이 기기의 기록</b></p>${sum(D, a)}<button class="btn pri" data-act="take">링크의 기록으로 바꾸기</button><button class="btn" data-act="stay">이 기기의 기록 유지</button></div></div>`;
