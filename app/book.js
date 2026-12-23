// 메뉴 안의 화면: 도감, 오답, 인물, 기록, 설정
import { esc, keyed, icon, stars } from './ui.js';
import { portrait } from './art.js';
import { stars as grade } from '../core/deck.js';
import { bondLevel } from '../core/run.js';
import { COLOR } from './scene.js';

const top = (t, up) => `<header class="bar"><button class="icb" data-go="${up}" aria-label="뒤로">${icon('back')}</button><h1>${esc(t)}</h1></header>`;
export const pct = (a, b) => Math.round(a / Math.max(1, b) * 100);
export function zoneStat(D, log, z) { const cs = z.concepts.map((c) => ({ ...c, ...grade(D.bank, log, c.id) })), all = cs.reduce((s, c) => s + c.all, 0), got = cs.reduce((s, c) => s + c.got, 0), ok = cs.reduce((s, c) => s + c.ok, 0); return { cs, all, got, ok }; }
export const level = (st) => (!st.got ? 0 : 1 + [0.12, 0.4, 0.75].filter((k) => st.ok / st.all >= k).length);
const card = (q, l) => `<details class="qcard${l[3] ? '' : ' wrong'}"><summary><span class="mk2">${icon(l[3] ? 'ok' : 'no')}</span><span class="qp">${esc(q.p)}</span></summary><div class="ans">${q.a.length > 1 ? `<ol>${q.a.map((t) => `<li>${keyed(t)}</li>`).join('')}</ol>` : `<p>${keyed(q.a[0])}</p>`}${q.f ? `<p class="note">${esc(q.f)}</p>` : ''}${q.note ? `<p class="note">${esc(q.note)}</p>` : ''}</div><p class="meta"><span>${l[1]}/${l[0]} 정답</span><span>출제 ${q.y.length}회 (${q.y.slice(0, 5).join(', ')}${q.y.length > 5 ? ' …' : ''})</span></p></details>`;

export function menu() { return `${top('메뉴', 'home')}<nav class="menu">${[['dex', 'book', '도감'], ['wrong', 'redo', '오답'], ['people', 'people', '인물'], ['stat', 'chart', '기록'], ['set', 'gear', '설정']].map(([k, i, t]) => `<button class="row" data-go="${k}">${icon(i)}<b>${t}</b></button>`).join('')}</nav>`; }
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
export function people(D, S) { return `${top('인물', 'menu')}<div class="cast">${Object.entries(D.cast).map(([k, p]) => `<button class="pcard" data-go="who:${k}"><div class="pt">${portrait(k, { name: p.name })}</div><b>${p.name}<em class="role ${k}">${p.role}</em></b><small>신뢰도 ${bondLevel(D.B, S.bond[k])}</small></button>`).join('')}</div>`; }
export function person(D, S, k) {
  const p = D.cast[k]; if (!p) return people(D, S); const n = bondLevel(D.B, S.bond[k]), next = D.B.bond[n], zs = D.B.zonesOf[k].map((i) => D.zones.find((v) => v.id === i).name).join(', ');
  return `${top(p.name, 'people')}<div class="who1"><button class="fig" data-poke="${k}" aria-label="말 걸기">${portrait(k, { name: p.name })}</button><div class="info"><p class="job"><em class="role ${k}">${p.role}</em>${p.job} · ${p.from}</p><p id="talk" class="bub">${esc(p.hi[0])}</p><p>${p.trait}.</p><p class="bond"><b>신뢰도 ${n}</b><i class="meter"><u style="width:${next ? pct(S.bond[k] - D.B.bond[n - 1], next - D.B.bond[n - 1]) : 100}%"></u></i><small>${next ? `${S.bond[k]} / ${next}` : '최고'}</small></p><p>담당 구역: ${esc(zs)}</p></div></div>
  <div class="eps">${p.ep.map(([t, l], i) => (n >= i + 2 ? `<details class="ep"><summary>${esc(t)}</summary>${l.map((v) => `<p>${esc(v)}</p>`).join('')}</details>` : `<p class="lockrow">${icon('lock')}신뢰도 ${i + 2}</p>`)).join('')}</div>`;
}
export function stat(D, S) {
  const l = Object.entries(S.log), all = D.bank.items.length, tries = l.reduce((s, [, v]) => s + v[0], 0), hits = l.reduce((s, [, v]) => s + v[1], 0), rounds = new Map(); for (const q of D.bank.items) for (const y of q.y) { const r = rounds.get(y) ?? [0, 0, 0]; r[0]++; if (S.log[q.id]) r[1]++; if (S.log[q.id]?.[3]) r[2]++; rounds.set(y, r); }
  const line = (t, a, b, c) => `<li><span>${esc(t)}</span><i class="meter"><u style="width:${pct(b, a)}%"></u><s style="width:${pct(c, a)}%"></s></i><small>${c} / ${a}</small></li>`;
  return `${top('기록', 'menu')}<dl class="nums"><div><dt>푼 문제</dt><dd>${l.length}<small> / ${all}</small></dd></div><div><dt>정답률</dt><dd>${tries ? pct(hits, tries) : 0}%</dd></div><div><dt>근무</dt><dd>${S.day - 1}일</dd></div><div><dt>최고 연속</dt><dd>${S.best}</dd></div></dl><h2 class="sh">구역별 맞힌 문제</h2><ul class="bars">${D.zones.map((z) => { const s = zoneStat(D, S.log, z); return line(z.name, s.all, s.got, s.ok); }).join('')}</ul><h2 class="sh">회차별 맞힌 문제</h2><ul class="bars">${[...rounds].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([y, r]) => line(y, ...r)).join('')}</ul>`;
}
export function settings(D, S) { return `${top('설정', 'menu')}<div class="sets"><label class="row"><b>소리</b><input type="checkbox" role="switch" data-set="sound"${S.set.sound ? ' checked' : ''}></label><label class="row"><b>시간제한 없음</b><input type="checkbox" role="switch" data-set="calm"${S.set.calm ? ' checked' : ''}></label><section class="mv"><h2>기록 옮기기</h2><textarea id="code" rows="3" aria-label="기록 코드" spellcheck="false"></textarea><p><button class="btn sm" data-act="export">코드 만들기</button> <button class="btn sm" data-act="import">코드 불러오기</button></p><p id="mvmsg" role="status"></p></section><section class="mv"><h2>처음부터</h2><p><button class="btn sm danger" data-act="wipe">기록 지우기</button></p></section></div>`; }
