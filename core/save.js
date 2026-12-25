// 저장값은 아는 칸만 골라 새로 만든다. 이상한 값은 버리고 나머지는 살린다.
import { IDS, makeRound } from './games.js';
import { FX } from './run.js';
import { findSub, owned } from './stage.js';
import { carry } from './bond.js';
import { cleanTale } from './story.js';
import { crisisOf, spots } from './crisis.js';
export const empty = (B) => ({ v: 1, bv: 2, tick: 0, day: 1, clears: 0, log: {}, bond: Object.fromEntries(Object.keys(B.skill).map((k) => [k, 0])), read: {}, tale: {}, note: [], mate: Object.keys(B.skill)[0], team: [], best: 0, star: {}, last: {}, set: { sound: true, music: true, calm: false }, run: null, draft: null });
const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : d), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export function clean(bank, B, raw) {
  const e = empty(B), a = obj(raw); if (a.v !== 1) return e;
  const tick = num(a.tick, 0, 1e7, 0), log = {}, star = {}, last = {}, ids = (l) => (Array.isArray(l) ? l.filter((id) => typeof id === 'string' && bank.byId.has(id)).slice(0, 40) : []);
  for (const [id, x] of Object.entries(obj(a.log))) if (bank.byId.has(id) && Array.isArray(x)) { const n = num(x[0], 1, 1e5, 1); log[id] = [n, num(x[1], 0, n, 0), num(x[2], 0, tick, 0), x[3] === true]; }
  for (const st of B.stages) for (const u of st.subs) { const v = obj(a.star)[u.id]; if (Number.isFinite(v)) star[u.id] = num(v, 0, 3, 0); const l = ids(obj(a.last)[u.id]); if (l.length) last[u.id] = l; }
  for (const c of B.crisis) { const k = `b${c.stage}`, v = obj(a.star)[k]; if (Number.isFinite(v)) star[k] = num(v, 1, 3, 1); }
  const pick = (src, f) => Object.fromEntries(Object.keys(B.skill).filter((k) => k in obj(src)).map((k) => [k, f(src[k])])), mine = owned(B, star), team = Array.isArray(a.team) ? [...new Set(a.team)].filter((m) => mine.includes(m)).slice(0, 4) : [];
  return { ...e, tick, day: num(a.day, 1, 1e5, 1), clears: num(a.clears, 0, 1e5, 0), best: num(a.best, 0, 1e4, 0), log, star, last, team, bond: { ...e.bond, ...pick(a.bond, (v) => (a.bv === 2 ? num(v, 0, 1e6, 0) : carry(B, num(v, 0, 1e6, 0)))) }, read: pick(a.read, (v) => num(v, 0, 9, 0)), tale: cleanTale(B, obj(a.tale)), note: Array.isArray(a.note) ? [...new Set(a.note)].filter((v) => /^\d-\d\.\d{1,2}$/.test(v)).slice(0, 300) : [], mate: mine.includes(a.mate) ? a.mate : e.mate, set: { sound: obj(a.set).sound !== false, music: obj(a.set).music !== false, calm: obj(a.set).calm === true }, ...live(bank, B, a) };
}
function live(bank, B, a) { const run = cleanRun(bank, B, a.run), d = obj(a.draft), ok = run?.q && d.k === `${run.q.id}:${run.q.seed}` && Array.isArray(d.a) && d.a.length <= 40 && d.a.every((v) => typeof v === 'string' && v.length <= 1200); return { run, draft: ok ? { k: d.k, a: d.a } : null }; } // 쓰던 답안은 같은 문제일 때만 살린다
function cleanRun(bank, B, r) {
  if (!r || r.v !== 1 || !Object.hasOwn(B.skill, r.mate) || !['route', 'rested', 'play', 'judged', ...(r.crisis ? ['act', 'fallen'] : [])].includes(r.phase)) return null;
  const game = (o) => ['work', 'risk'].includes(o?.kind) && IDS.includes(o.game) || ['rest', 'boss', 'drill', ...(r.crisis ? ['crisis'] : [])].includes(o?.kind), int = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi, spot = (z) => z == null || !!findSub(B, z) || Object.values(B.zonesOf).flat().includes(z) || !!spots(B)[z];
  if (!int(r.hp, 9) || !int(r.max, 9) || !int(r.step, B.steps) || !int(r.hints, 9) || !int(r.bond, 1e4) || !int(r.combo, 1e3) || !int(r.best, 1e3) || !int(r.score, 1e6) || !int(r.day, 1e5) || !int(r.seed, 2 ** 32) || !int(r.rnd, 2 ** 32)) return null;
  if (!Array.isArray(r.opts) || !r.opts.every((o) => game(o) && spot(o.zone)) || r.opts.length > 3 || !Array.isArray(r.games) || !r.games.every((g) => IDS.includes(g)) || !Array.isArray(r.log) || !r.log.every((l) => bank.byId.has(l?.id) && IDS.includes(l.g) && l.s >= 0 && l.s <= 1)) return null;
  if (!spot(r.zone) || (r.concept && !bank.byConcept.has(r.concept)) || (r.phase === 'route' && !r.opts.length)) return null;
  if (['play', 'judged'].includes(r.phase) && (!game(r.node) || !spot(r.node.zone) || !int(r.node.left, 9) || !r.q || (r.q.lv !== undefined && !int(r.q.lv, 9)) || !makeRound(bank, r.q.game, r.q.id, r.q.seed, r.q.lv))) return null;
  if (r.sub !== undefined && (!findSub(B, r.sub) || !Array.isArray(r.avoid) || !r.avoid.every((id) => typeof id === 'string'))) return null;
  if (r.sub !== undefined && findSub(B, r.sub).lv > 1 && !r.team) return null;
  if (r.team !== undefined && (!Array.isArray(r.team) || !r.team.length || r.team.length > 4 || r.team[0] !== r.mate || new Set(r.team).size !== r.team.length || !r.team.every((m) => Object.hasOwn(B.skill, m) && int(r.use?.[m], 9)) || !int(r.gauge, B.gauge))) return null;
  if (r.fx !== undefined && !Object.entries(obj(r.fx)).every(([k, v]) => FX.includes(k) && typeof v === 'boolean') || r.used !== undefined && !(Array.isArray(r.used) && r.used.length <= 2 && r.used.every((k) => ['again', 'save'].includes(k)))) return null;
  if (r.crisis !== undefined) { const C = crisisOf(B, r.crisis); if (!C || r.sub || r.node?.kind !== 'crisis' || !C.acts[r.step] || r.node.zone !== `b${r.crisis}-${r.step}` || !int(r.node.left, C.acts[r.step].need) || !int(r.fell, 1e4) || JSON.stringify(r.team) !== JSON.stringify(C.team)) return null; }
  const all = r.team ?? [r.mate], names = (l) => Array.isArray(l) && l.length <= 4 && l.every((m) => all.includes(m)); if (r.own === undefined) r = { ...r, bond: 0, own: {}, act: [], paid: [] }; // 예전 기준으로 하던 근무
  if (!names(r.act) || !names(r.paid) || !Object.entries(obj(r.own)).every(([m, v]) => all.includes(m) && int(v, 1e3))) return null;
  return JSON.parse(JSON.stringify(r));
}
