// 문제 고르기. 안 푼 문제를 먼저 내고, 틀린 문제는 한참 뒤에 다시 낸다.
import { fit, makeRound } from './games.js';
export const GAP = { wrong: 60 };
export const seen = (log, id) => log[id] ?? null; // [푼 횟수, 맞힌 횟수, 마지막 차례, 마지막에 맞혔는지]
const weight = (q) => 1 + Math.min(4, q.y.length);
export function pickOne(bank, log, tick, { game, zone, concept, used = [], recent = [], r }) {
  let all = fit(bank, game).filter((q) => !used.includes(q.id) && (!zone || q.c.startsWith(zone + '.')) && (!concept || q.c === concept));
  for (let tries = 0; tries < 12 && all.length; tries++) {
    const fresh = all.filter((q) => !log[q.id]), wrong = all.filter((q) => log[q.id] && !log[q.id][3] && tick - log[q.id][2] >= GAP.wrong);
    let from = wrong.length && (!fresh.length || r.next() < 0.25) ? wrong : fresh.length ? fresh : null;
    if (!from) { const old = [...all].sort((a, b) => log[a.id][2] - log[b.id][2]); from = old.slice(0, Math.max(1, Math.ceil(old.length * 0.15))); }
    const spread = from.filter((q) => !recent.includes(q.c)), pool = spread.length ? spread : from;
    let w = r.next() * pool.reduce((s, q) => s + weight(q), 0), q = pool.at(-1); for (const x of pool) if ((w -= weight(x)) < 0) { q = x; break; }
    const seed = Math.floor(r.next() * 2 ** 31); if (makeRound(bank, game, q.id, seed)) return { id: q.id, seed };
    all = all.filter((x) => x !== q);
  }
  return null;
}
export const stock = (bank, log, tick, game, zone) => fit(bank, game).filter((q) => (!zone || q.c.startsWith(zone + '.')) && (!log[q.id] || (!log[q.id][3] && tick - log[q.id][2] >= GAP.wrong))).length;
export function stars(bank, log, c) { // 개념 별: 하나라도 풀면 1, 절반을 맞히면 2, 열에 아홉을 맞히면 3
  const ids = bank.byConcept.get(c) ?? [], got = ids.filter((id) => log[id]).length, ok = ids.filter((id) => log[id]?.[3]).length;
  return { all: ids.length, got, ok, star: !got ? 0 : ok >= ids.length * 0.9 ? 3 : ok >= ids.length * 0.5 ? 2 : 1 };
}
