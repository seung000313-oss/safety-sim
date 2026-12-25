// 스테이지, 별, 새 동료. 별은 스테이지마다 따로 남고 가장 좋았던 기록만 쓴다
import { gains } from './bond.js';
import { rank } from './crisis.js';
export const findSub = (B, id) => { for (const st of B.stages) { const i = st.subs.findIndex((u) => u.id === id); if (i >= 0) return { games: st.games, boss: st.boss, q: st.q, ...st.subs[i], stage: st.id, i, lv: st.id }; } return null; };
export const areas = (B) => Object.fromEntries(B.stages.flatMap((st) => st.subs.map((u) => [u.id, u.c])));
export const inField = (list, c) => list.some((f) => c === f || c.startsWith(f + '.'));
export const need = (B, all, n) => (n === 3 ? all : Math.ceil(all * (n === 2 ? B.star.two : n === 1 ? B.star.one : B.star.min) - 1e-9));
export const starOf = (B, ok, all) => [3, 2, 1, 0].find((n) => ok >= need(B, all, n)) ?? null; // 최저 통과 기준에 못 미치면 null
export function tally(B, star, stage) { const l = B.stages.find((s) => s.id === stage).subs.map((u) => star[u.id]); return { sum: l.reduce((a, b) => a + (b ?? 0), 0), done: l.filter((v) => v !== undefined).length, bare: l.filter((v) => !v).length, pass: l.every((v) => v >= 1) && l.reduce((a, b) => a + (b ?? 0), 0) >= B.star.pass }; }
const been = (B, star, stage) => B.stages[stage - 1].subs.some((u) => star[u.id] !== undefined);
export const stageOpen = (B, star, stage) => stage <= 1 || been(B, star, stage) || (stageOpen(B, star, stage - 1) && tally(B, star, stage - 1).pass && star[`b${stage - 1}`] !== undefined); // 앞 스테이지의 대형 이슈까지 해결해야 열린다. 이미 가 본 곳은 잠그지 않는다
export const starSum = (star) => Object.entries(star).reduce((a, [k, v]) => a + (k.startsWith('b') ? 0 : v), 0);
export function subOpen(B, star, id) { const u = findSub(B, id); return !!u && stageOpen(B, star, u.stage) && (u.i === 0 || star[`${u.stage}-${u.i}`] !== undefined); }
export const BASE = ['red', 'blue', 'yellow'];
export const owned = (B, star) => [...BASE, ...B.stages.flatMap((st) => st.subs.filter((u) => u.mate && star[u.id] !== undefined).map((u) => u.mate))];
export function nextSub(B, star) { // 이어서 할 곳. 새 곳이 없으면 별이 가장 적은 곳을 고른다
  for (const st of B.stages) { if (!stageOpen(B, star, st.id)) break; const fresh = st.subs.find((u) => star[u.id] === undefined); if (fresh) return fresh.id; if (!tally(B, star, st.id).pass) return [...st.subs].sort((a, b) => star[a.id] - star[b.id])[0].id; }
  const all = B.stages.filter((st) => stageOpen(B, star, st.id)).flatMap((st) => st.subs); return all.sort((a, b) => star[a.id] - star[b.id])[0].id;
}
export const pairOf = (B, team) => B.pairs.find(([a, b]) => team.includes(a) && team.includes(b)) ?? null;
export function settle(B, S, run) { // 끝난 근무를 저장값에 옮기고 무엇이 달라졌는지 알려 준다
  const team = run.team ?? [run.mate], ok = run.log.filter((l) => l.s >= B.pass).length, all = run.log.length, drill = !!run.concept, u = run.sub ? findSub(B, run.sub) : null;
  const n = { ...S, best: Math.max(S.best, run.best), day: S.day + (drill ? 0 : 1), clears: S.clears + (!drill && run.clear ? 1 : 0), run: null, draft: null }, ev = { ok, all, team, star: null, was: null, mate: null, passed: false };
  const pay = (star, was) => { ev.gain = gains(B, run, star, was); n.bond = { ...S.bond }; for (const m of team) n.bond[m] = (S.bond[m] ?? 0) + ev.gain[m]; };
  if (run.crisis) { const k = `b${run.crisis}`; ev.crisis = run.crisis; ev.star = rank(B, run); ev.was = S.star[k] ?? null; n.star = { ...S.star, [k]: Math.max(ev.was ?? 0, ev.star) }; pay(ev.star, S.star[k]); return { S: n, ev }; }
  if (!u) { pay(null); return { S: n, ev }; }
  n.last = { ...S.last, [u.id]: run.log.map((l) => l.id) };
  if (run.clear) {
    ev.star = starOf(B, ok, all); ev.was = S.star[u.id] ?? null; n.star = { ...S.star, [u.id]: Math.max(ev.was ?? 0, ev.star) };
    if (u.mate && ev.was === null) ev.mate = u.mate; ev.passed = !tally(B, S.star, u.stage).pass && tally(B, n.star, u.stage).pass;
  }
  pay(ev.star, S.star[u.id]); return { S: n, ev };
}
