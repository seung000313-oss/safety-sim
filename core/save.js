// 저장값은 아는 칸만 골라 새로 만든다. 이상한 값은 버리고 나머지는 살린다.
import { IDS, makeRound } from './games.js';
export const empty = (B) => ({ v: 1, tick: 0, day: 1, clears: 0, log: {}, bond: Object.fromEntries(Object.keys(B.skill).map((k) => [k, 0])), read: {}, mate: Object.keys(B.skill)[0], best: 0, set: { sound: true, calm: false }, run: null });
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export function clean(bank, B, raw) {
  const e = empty(B), a = obj(raw); if (a.v !== 1) return e;
  const tick = num(a.tick, 0, 1e7, 0), log = {};
  for (const [id, x] of Object.entries(obj(a.log))) if (bank.byId.has(id) && Array.isArray(x)) { const n = num(x[0], 1, 1e5, 1); log[id] = [n, num(x[1], 0, n, 0), num(x[2], 0, tick, 0), x[3] === true]; }
  const pick = (src, f) => Object.fromEntries(Object.keys(B.skill).filter((k) => k in obj(src)).map((k) => [k, f(src[k])]));
  return { ...e, tick, day: num(a.day, 1, 1e5, 1), clears: num(a.clears, 0, 1e5, 0), best: num(a.best, 0, 1e4, 0), log, bond: { ...e.bond, ...pick(a.bond, (v) => num(v, 0, 1e6, 0)) }, read: pick(a.read, (v) => num(v, 0, 9, 0)), mate: a.mate in B.skill ? a.mate : e.mate, set: { sound: obj(a.set).sound !== false, calm: obj(a.set).calm === true }, run: cleanRun(bank, B, a.run) };
}
function cleanRun(bank, B, r) {
  if (!r || r.v !== 1 || !(r.mate in B.skill) || !['route', 'rested', 'play', 'judged'].includes(r.phase)) return null;
  const game = (o) => ['work', 'risk'].includes(o?.kind) && IDS.includes(o.game) || ['rest', 'boss', 'drill'].includes(o?.kind), int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi;
  if (!int(r.hp, 9) || !r.hp && r.phase !== 'judged' || !int(r.max, 9) || !int(r.step, B.steps) || !int(r.hints, 9) || !int(r.bond, 1e4) || !int(r.combo, 1e3) || !int(r.best, 1e3) || !int(r.score, 1e6) || !int(r.day, 1e5) || !int(r.seed, 2 ** 32) || !int(r.rnd, 2 ** 32)) return null;
  if (!Array.isArray(r.opts) || !r.opts.every(game) || r.opts.length > 3 || !Array.isArray(r.games) || !r.games.every((g) => IDS.includes(g)) || !Array.isArray(r.log) || !r.log.every((l) => bank.byId.has(l?.id) && IDS.includes(l.g) && l.s >= 0 && l.s <= 1)) return null;
  if (r.skill !== B.skill[r.mate] || (r.zone && !Object.values(B.zonesOf).flat().includes(r.zone)) || (r.concept && !bank.byConcept.has(r.concept)) || (r.phase === 'route' && !r.opts.length)) return null;
  if (['play', 'judged'].includes(r.phase) && (!game(r.node) || !int(r.node.left, 9) || !r.q || !makeRound(bank, r.q.game, r.q.id, r.q.seed))) return null;
  return JSON.parse(JSON.stringify(r));
}
