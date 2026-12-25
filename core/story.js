// 이야기. 대본은 data/story.json에 있고, 어디까지 봤는지는 장면 번호(n)와 고른 답(p)만 적는다.
// 대사 한 줄은 [누구, 말, 표정, 연출(+로 여럿), 상 단계에서만], 장면 전환은 {bg, sky, on}, 선택지는 {ask, give, to, note, opts}
import { bondLevel } from './bond.js';
import { owned, starSum } from './stage.js';
import { reachable } from './crisis.js';
export const episode = (B, id) => B.story.find((e) => e.id === id) ?? B.meet.find((e) => e.id === id) ?? B.scenes.find((e) => e.id === id) ?? null; // meet은 합류 장면(m-인물), scenes는 대형 이슈의 앞(b1-o)과 뒤(b1-c)
export const main = (ep) => ep.who.length > 1 && !ep.stage; // 여럿이 나오는 메인 이야기는 앞 장을 끝내야 이어진다
export const met = (B, S, ep) => main(ep) || !!ep.stage || rec(S, ep.id).ends > 0 || owned(B, S.star).includes(ep.who[0]);
export const asks = (ep) => ep.beats.filter((b) => b.ask);
export const acts = (b) => (Array.isArray(b) && b[3] ? b[3].split('+') : []); // 연출은 '+'로 여러 개 붙인다. 목록은 docs/GAME.md '이야기 연출'
const sum = starSum, rec = (S, id) => S.tale[id] ?? { paid: 0, ends: 0, now: null };
export function gate(B, S, id) { // 열리는 조건과 지금 값. 하나라도 모자라면 잠긴다
  const ep = episode(B, id); if (ep.stage) return [{ k: 'stage', ok: reachable(B, S.star, ep.stage) && (!id.endsWith('c') || !!S.star[`b${ep.stage}`]) }]; // 뒷이야기는 해결한 뒤에 열린다
  const line = B.story.filter(main), before = main(ep) ? line[line.indexOf(ep) - 1] : line[0], out = [];
  if (!met(B, S, ep)) out.push({ k: 'mate', who: ep.who[0], ok: false });
  if (B.meet.includes(ep)) return out;
  if (before) out.push({ k: 'after', id: before.id, ok: rec(S, before.id).ends > 0 });
  if (ep.star) out.push({ k: 'star', now: sum(S.star), need: ep.star, ok: sum(S.star) >= ep.star });
  if (ep.bond) for (const m of ep.who) out.push({ k: 'bond', who: m, now: S.bond[m] ?? 0, need: ep.bond, ok: (S.bond[m] ?? 0) >= ep.bond });
  return out;
}
export const opened = (B, S, id) => !!episode(B, id) && (rec(S, id).ends > 0 || gate(B, S, id).every((g) => g.ok)); // 한 번 끝까지 본 이야기는 다시 잠기지 않는다
export function beats(ep, now) { // 고른 답을 펼친 장면. 아직 고르지 않은 선택지가 있으면 거기서 끝난다
  const out = [], put = (l) => { for (const b of l) if (!Array.isArray(b) || !b[4] || now.h) out.push(b); }; let k = 0;
  for (const b of ep.beats) { if (!b.ask) { put([b]); continue; } const i = now.p[k]; out.push({ ...b, k, pick: i }); if (i === undefined) break; put(b.opts[i].say); k++; }
  return out;
}
const save = (S, id, r) => ({ ...S, tale: { ...S.tale, [id]: { ...rec(S, id), ...r } } });
export function begin(B, S, id) { const ep = episode(B, id), h = ep.who.length === 1 && bondLevel(B, S.bond[ep.who[0]] ?? 0) >= B.warm[1]; return save(S, id, { now: { n: 0, p: [], h } }); } // 보는 동안 단계가 올라도 대본은 바뀌지 않는다
export function look(B, S, id) { // 지금 줄까지 반영한 무대. 새로고침해도 같은 장면이 나온다
  const ep = episode(B, id), now = S.tale[id]?.now; if (!ep || !now) return null; const l = beats(ep, now), v = { ep, bg: '', sky: 'day', on: [], mood: {}, cg: '', beat: l[now.n], i: now.n, last: now.n === l.length - 1 };
  for (const b of l.slice(0, now.n + 1)) { if (b.bg) Object.assign(v, { bg: b.bg, sky: b.sky, on: b.on, cg: '' }); else if (Array.isArray(b)) { if (b[0]) v.mood[b[0]] = b[2]; for (const t of acts(b)) if (t.startsWith('cg:')) v.cg = t.slice(3); } }
  return v;
}
export function next(B, S, id) { // 한 줄 넘긴다. 선택지에서는 고르기 전까지 멈추고, 마지막 줄 다음은 끝이다
  const v = look(B, S, id); if (!v || (v.beat.ask && v.beat.pick === undefined)) return S; const r = rec(S, id);
  return save(S, id, v.last ? { now: null, ends: r.ends + 1 } : { now: { ...r.now, n: r.now.n + 1 } });
}
export function choose(B, S, id, i) { // 고르면 호감도가 오른다. 답이 맞았는지는 따지지 않고, 선택지마다 한 번만 준다
  const v = look(B, S, id), b = v?.beat, o = b?.opts?.[i]; if (!o || b.pick !== undefined) return S;
  const r = rec(S, id), who = o.to ?? b.to, pay = b.k >= r.paid, n = save(S, id, { paid: Math.max(r.paid, b.k + 1), now: { ...r.now, p: [...r.now.p, i], n: r.now.n + 1 } });
  return pay ? { ...n, bond: { ...S.bond, [who]: (S.bond[who] ?? 0) + b.give } } : n;
}
export function skip(B, S, id) { let v = look(B, S, id); while (v && !v.last && !(v.beat.ask && v.beat.pick === undefined)) { S = next(B, S, id); v = look(B, S, id); } return S; } // 다음 선택지나 마지막 줄까지
export const notes = (ep) => asks(ep).filter((a) => a.note).map((a) => ({ q: a.ask, a: a.opts.find((o) => o.ok).t, note: a.note }));
export function cleanTale(B, raw) { // 저장값에서 말이 되는 것만 남긴다
  const out = {}, int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
  for (const ep of [...B.story, ...B.meet, ...B.scenes]) {
    const r = raw?.[ep.id], a = asks(ep), w = r?.now; if (!r || typeof r !== 'object') continue; const t = { paid: int(r.paid, a.length) ? r.paid : 0, ends: int(r.ends, 1e5) ? r.ends : 0, now: null };
    if (w && Array.isArray(w.p) && w.p.length <= a.length && w.p.every((v, i) => int(v, a[i].opts.length - 1))) { const now = { n: w.n, p: [...w.p], h: w.h === true }; if (int(w.n, beats(ep, now).length - 1)) { t.now = now; t.paid = Math.max(t.paid, w.p.length); } }
    if (t.paid || t.ends || t.now) out[ep.id] = t;
  }
  return out;
}
