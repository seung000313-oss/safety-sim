// 하루 근무. 갈림길 다섯 번과 종합 점검 한 번으로 끝난다. 상태는 저장할 수 있는 값으로만 이루어진다.
import { rng } from './rng.js';
import { IDS, makeRound, grade } from './games.js';
import { pickOne, stock } from './deck.js';

const PLAY = IDS.filter((g) => g !== 'essay');
export function newRun(bank, B, log, tick, { seed, mate, zone = null, concept = null, day = 1 }) {
  const skill = B.skill[mate] ?? null, max = B.hp + (skill === 'armor' ? 1 : 0);
  const s = { v: 1, seed: seed >>> 0, rnd: seed >>> 0, mate, skill, zone, concept, day, hp: max, max, hints: B.hints + (skill === 'hint' ? 2 : 0), combo: 0, best: 0, bond: 0, score: 0, step: 0, phase: 'route', opts: [], node: null, log: [], games: [] };
  return concept ? { ...s, phase: 'play', node: { kind: 'drill', left: 5 }, q: next(bank, B, log, tick, { ...s, node: { kind: 'drill' } }) } : { ...s, opts: route(bank, B, log, tick, s) };
}
// 갈림길에 놀이 두 개와, 두 번째·네 번째에는 휴게소나 위험 작업을 놓는다
function route(bank, B, log, tick, s) {
  const r = rng(s.seed + s.step * 7919 + 1), zones = Object.values(B.zonesOf).flat(), fresh = PLAY.filter((g) => !s.games.includes(g) && stock(bank, log, tick, g, s.zone) >= B.questions), games = r.shuffle(fresh.length >= 3 ? fresh : PLAY.filter((g) => stock(bank, {}, 0, g, s.zone) >= B.questions));
  if (!s.zone) games.sort((a, b) => stock(bank, log, tick, b) * (0.4 + r.next()) - stock(bank, log, tick, a) * (0.4 + r.next())); // 안 푼 문제가 많은 놀이를 조금 더 자주 낸다
  const spot = (g) => { const ok = r.shuffle(zones).filter((z) => stock(bank, log, tick, g, z) >= B.questions); return s.zone ?? ok[0] ?? null; };
  const out = games.slice(0, 2).map((g) => ({ kind: 'work', game: g, zone: spot(g) }));
  if (s.step % 2 === 1) out.push({ kind: 'rest' }); else if (games[2]) out.push({ kind: 'risk', game: games[2], zone: spot(games[2]) });
  return out;
}
function next(bank, B, log, tick, s) {
  const r = rng(s.rnd + s.log.length * 104729 + s.step * 31 + 5), used = s.log.map((l) => l.id), recent = used.slice(-3).map((id) => bank.byId.get(id)?.c), n = s.node;
  const games = n.kind === 'boss' ? ['essay'] : n.kind === 'drill' ? r.shuffle(PLAY) : [n.game];
  for (const game of [...games, 'essay']) for (const zone of [...new Set([n.zone ?? s.zone, s.zone, s.concept ? undefined : null])]) {
    if (zone === undefined) continue;
    const got = pickOne(bank, log, tick, { game, zone, concept: s.concept, used, recent: s.concept ? [] : recent, r }); if (got) return { game, ...got };
  }
  return null;
}
export const round = (bank, s) => (s.q ? makeRound(bank, s.q.game, s.q.id, s.q.seed) : null);
export function choose(bank, B, log, tick, s, i) {
  const o = s.opts[i]; if (s.phase !== 'route' || !o) return s;
  if (o.kind === 'rest') return { ...s, hp: Math.min(s.max, s.hp + B.rest), phase: 'rested', node: o };
  const t = { ...s, node: { ...o, left: B.questions }, phase: 'play', games: [...s.games, o.game] }; return { ...t, q: next(bank, B, log, tick, t) };
}
export function hint(s) { return s.phase === 'play' && s.hints > 0 && !s.hinted ? { ...s, hints: s.hints - 1, hinted: true } : s; }
// 답을 내면 채점하고 기록을 남긴다. 기록은 새 log와 tick으로 돌려준다
export function answer(bank, B, log, tick, s, a) {
  if (s.phase !== 'play' || !s.q) return { s, log, tick, result: null };
  const x = round(bank, s), score = grade(bank, x, a), ok = score >= B.pass, old = log[s.q.id] ?? [0, 0, 0, false], T = tick + 1;
  const drill = s.node.kind === 'drill', risk = s.node.kind === 'risk'; let { hp, combo, best, bond } = s, hurt = 0;
  if (ok) { combo++; best = Math.max(best, combo); bond += (score === 1 ? 3 : 2) * (risk ? B.riskGain : 1); } else {
    combo = 0;
    if (!drill) { hurt = risk && s.skill !== 'risky' ? B.riskHurt : 1; }
  }
  hp = Math.max(0, Math.min(s.max, hp - hurt));
  const n = { ...s, hp, combo, best, bond, score: s.score + Math.round(score * 100), node: { ...s.node, left: s.node.left - 1 }, log: [...s.log, { id: s.q.id, g: s.q.game, s: score }], phase: 'judged', hinted: false };
  return { s: n, log: { ...log, [s.q.id]: [old[0] + 1, old[1] + (ok ? 1 : 0), T, ok] }, tick: T, result: { ok, score, hurt } };
}
export function advance(bank, B, log, tick, s) {
  if (s.phase === 'judged') {
    if (s.hp <= 0) return { ...s, phase: 'end', q: null, clear: false };
    if (s.node.left > 0) { const q = next(bank, B, log, tick, s); if (q) return { ...s, phase: 'play', q }; }
    if (s.node.kind === 'boss' || s.node.kind === 'drill') return { ...s, phase: 'end', q: null, clear: true };
  } else if (s.phase !== 'rested') return s;
  const t = { ...s, step: s.step + 1, q: null, node: null };
  if (t.step >= B.steps) { const u = { ...t, node: { kind: 'boss', left: B.boss }, phase: 'play' }; return { ...u, q: next(bank, B, log, tick, u) }; }
  return { ...t, phase: 'route', opts: route(bank, B, log, tick, t) };
}
export const bondLevel = (B, n) => B.bond.filter((b) => n >= b).length;
