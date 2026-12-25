// 한 번의 근무. 갈림길 다섯 번과 종합 점검으로 끝난다. 상태는 저장할 수 있는 값으로만 이루어진다.
import { rng } from './rng.js';
import { FIRST, WRITE, makeRound, grade } from './games.js';
import { pickOne, stock } from './deck.js';
import { findSub, inField, need, pairOf } from './stage.js';
import { earn, bondLevel } from './bond.js';
import { crisisOf, node, pickAct } from './crisis.js';

const perk = (B, s, k) => (s.team ?? [s.mate]).reduce((a, m) => a || (B.skill[m]?.[k] ?? 0), 0); // 함께 간 사람의 특성. 사람마다 다르므로 겹치지 않는다
export const FX = ['veil', 'cut', 'guard', 'retry', 'stop'];
export const paceOf = (B, s) => perk(B, s, 'time') || 1; // 제한 시간 배율
export const fields = (B, s, c) => (s.team ?? []).filter((m) => inField(B.field[m], c)); // 이 문제를 맡은 팀원
export function newRun(bank, B, log, tick, { seed, mate, team = null, sub = null, zone = null, concept = null, day = 1, avoid = [], choice = false, crisis = null }) {
  const u = sub ? findSub(B, sub) : null, crew = crisis || (u && u.lv > 1) ? team ?? [mate] : null, me = { mate, team: crew }, max = B.hp + perk(B, me, 'hp');
  const s = { v: 1, seed: seed >>> 0, rnd: seed >>> 0, mate, zone: sub ?? zone, concept, day, hp: max, max, hints: (crew ? 0 : B.hints) + perk(B, me, 'hints'), combo: 0, best: 0, bond: 0, own: {}, act: [], paid: [], score: 0, step: 0, phase: 'route', opts: [], node: null, log: [], games: [], ...(sub ? { sub, avoid } : {}), ...(choice ? { choice } : {}), ...(crew ? { team: crew, use: Object.fromEntries(crew.map((m) => [m, 2])), gauge: 0 } : {}) };
  return concept ? deal(B, log, { ...s, phase: 'play', node: { kind: 'drill', left: 5 }, q: next(bank, B, log, tick, { ...s, node: { kind: 'drill' } }) }) : { ...s, opts: route(bank, B, log, tick, s) };
}
const plays = (B, s) => (s.sub ? findSub(B, s.sub).games : s.choice ? FIRST.filter((g) => !WRITE.includes(g)) : FIRST), asks = (B, s) => (s.sub ? findSub(B, s.sub).q : B.questions), level = (B, s) => (s.sub ? findSub(B, s.sub).lv : 1);
// 갈림길에 놀이 두 개와, 두 번째·네 번째에는 휴게소나 위험 작업을 놓는다
function route(bank, B, log, tick, s) {
  const PLAY = plays(B, s), Q = asks(B, s), lv = level(B, s), r = rng(s.seed + s.step * 7919 + 1), zones = Object.values(B.zonesOf).flat(), fresh = PLAY.filter((g) => !s.games.includes(g) && stock(bank, log, tick, g, s.zone, lv) >= Q), any = PLAY.filter((g) => g !== s.games.at(-1) && stock(bank, {}, 0, g, s.zone, lv) >= Q), games = r.shuffle(fresh.length >= 3 ? fresh : any.length >= 2 ? any : PLAY);
  if (!s.zone) games.sort((a, b) => stock(bank, log, tick, b) * (0.4 + r.next()) - stock(bank, log, tick, a) * (0.4 + r.next())); // 안 푼 문제가 많은 놀이를 조금 더 자주 낸다
  const spot = (g) => { const ok = r.shuffle(zones).filter((z) => stock(bank, log, tick, g, z, lv) >= Q); return s.zone ?? ok[0] ?? null; };
  const out = games.slice(0, 2).map((g) => ({ kind: 'work', game: g, zone: spot(g) }));
  if (s.step % 2 === 1) out.push({ kind: 'rest' }); else if (games[2]) out.push({ kind: 'risk', game: games[2], zone: spot(games[2]) });
  return out;
}
export function newCrisis(bank, B, log, tick, { seed, n, day }) { // 대형 이슈. 함께할 사람은 이야기가 정한다
  const C = crisisOf(B, n), s = newRun(bank, B, log, tick, { seed, mate: C.team[0], team: C.team, day, crisis: n }); return { ...s, crisis: n, fell: 0, phase: 'act', node: node(C, 0), opts: [] };
}
function next(bank, B, log, tick, s, skip = []) { // 지난번에 나온 문제는 다른 문제가 다 떨어졌을 때만 낸다
  const r = rng(s.rnd + s.log.length * 104729 + s.step * 31 + 5 + skip.length * 13), used = [...s.log.map((l) => l.id), ...skip], recent = used.slice(-3).map((id) => bank.byId.get(id)?.c), n = s.node, lv = level(B, s), PLAY = plays(B, s), boss = s.sub ? findSub(B, s.sub).boss : ['essay'], wide = !!s.sub; // 구역 근무는 그 스테이지의 놀이 안에서만 고른다
  if (s.crisis) return pickAct(bank, B, log, tick, s, r, used);
  const games = n.kind === 'boss' ? r.shuffle(boss) : n.kind === 'drill' ? r.shuffle(PLAY) : [n.game], more = wide ? r.shuffle([...PLAY, ...boss].filter((g) => !games.includes(g))) : ['essay'], areas = [...new Set([n.zone ?? s.zone, s.zone, s.concept ? undefined : null])].filter((z) => z !== undefined);
  for (const old of s.avoid?.length ? [s.avoid, []] : [[]]) for (const zone of wide ? areas : [undefined]) for (const game of [...games, ...more]) for (const z of zone === undefined ? areas : [zone]) {
    if (old.length && z === null && s.zone) continue; const got = pickOne(bank, log, tick, { game, zone: z, concept: s.concept, used: [...used, ...old], recent: s.concept ? [] : recent, r, lv }); if (got) return { game, ...got, ...(lv > 1 ? { lv } : {}) };
  }
  return null;
}
function deal(B, log, s) { // 새 문제를 받을 때 저절로 나오는 귀띔
  if (!s.q) return s; const old = log[s.q.id];
  const veil = (perk(B, s, 'review') && old && !old[3]) || s.hp <= perk(B, s, 'low') || (perk(B, s, 'exam') && s.node.kind === 'boss'), cut = perk(B, s, 'scan') && s.node.kind === 'risk';
  return { ...s, fx: { ...(veil ? { veil: true } : {}), ...(cut ? { cut: true } : {}) } };
}
export const round = (bank, s) => (s.q ? makeRound(bank, s.q.game, s.q.id, s.q.seed, s.q.lv) : null);
export function choose(bank, B, log, tick, s, i) {
  const o = s.opts[i]; if (s.phase !== 'route' || !o) return s;
  if (o.kind === 'rest') return { ...s, hp: perk(B, s, 'rest') ? s.max : Math.min(s.max, s.hp + B.rest), hints: Math.min(9, s.hints + perk(B, s, 'pack')), phase: 'rested', node: o };
  const t = { ...s, node: { ...o, left: asks(B, s) }, phase: 'play', games: [...s.games, o.game] }; return deal(B, log, { ...t, q: next(bank, B, log, tick, t) });
}
export function hint(s) { return s.phase === 'play' && s.hints > 0 && !s.hinted ? { ...s, hints: s.hints - 1, hinted: true } : s; }
export const ready = (bank, B, s, who) => s.phase === 'play' && (s.use?.[who] === 2 || (s.use?.[who] === 1 && fields(B, s, bank.byId.get(s.q.id).c).includes(who))); // 근무마다 한 번, 담당 문제에서는 두 번까지 쓴다
export function useSkill(bank, B, log, tick, s, who) {
  if (!ready(bank, B, s, who)) return s; const act = B.act[who], fx = s.fx ?? {}, bonus = fields(B, s, bank.byId.get(s.q.id).c).includes(who) ? 2 : 0;
  const t = { ...s, act: [...new Set([...(s.act ?? []), who])], use: { ...s.use, [who]: s.use[who] - 1 }, gauge: Math.min(B.gauge, s.gauge + bonus) };
  const add = Object.fromEntries(FX.filter((k) => act[k]).map((k) => [k, true])), hp = Math.min(s.max, s.hp + (act.heal ?? 0)), hints = Math.min(9, s.hints + (act.hint ?? 0)), gauge = Math.min(B.gauge, t.gauge + (act.gauge ?? 0));
  if (act.swap) { const q = next(bank, B, log, tick, s, [s.q.id]); if (!q) return s; const n = deal(B, log, { ...t, hp, q, hinted: false }); return { ...n, fx: { ...n.fx, ...add } }; }
  if (!Object.keys(add).some((k) => !fx[k]) && hp === s.hp) return s; // 달라지는 것이 없으면 쓰지 않는다
  return { ...t, hp, hints, gauge, fx: { ...fx, ...add } };
}
export function coop(B, s) { // 두 사람이 함께 쓰는 기술. 짝이 맞으면 틀려도 한 번 더 볼 수 있다
  if (s.phase !== 'play' || (s.team?.length ?? 0) < 2 || s.gauge < B.gauge) return s; const pair = pairOf(B, s.team);
  return { ...s, gauge: 0, fx: { ...s.fx, veil: true, cut: true, guard: true, ...(pair ? { retry: true } : {}) } };
}
// 답을 내면 채점하고 기록을 남긴다. 기록은 새 log와 tick으로 돌려준다
export function answer(bank, B, log, tick, s, a) {
  if (s.phase !== 'play' || !s.q) return { s, log, tick, result: null };
  const x = round(bank, s), score = grade(bank, x, a), ok = score >= B.pass, old = log[s.q.id] ?? [0, 0, 0, false], T = tick + 1, fx = s.fx ?? {};
  const last = s.crisis && s.step === crisisOf(B, s.crisis).acts.length - 1, drill = s.node.kind === 'drill', risk = s.node.kind === 'risk', used = s.used ?? [], again = !ok && !drill && !fx.retry && perk(B, s, 'again') && !used.includes('again');
  if (!ok && (fx.retry || again)) { const seed = [1, 2, 3, 4].map((k) => s.q.seed + k).find((v) => makeRound(bank, s.q.game, s.q.id, v, s.q.lv)) ?? s.q.seed; return { s: { ...s, fx: { ...fx, retry: false }, ...(again ? { used: [...used, 'again'] } : {}), q: { ...s.q, seed } }, log, tick, result: { ok: false, score, retry: true, hurt: 0 } }; }
  const mine = fields(B, s, bank.byId.get(s.q.id).c).length > 0; let { hp, combo, best, hints } = s, hurt = 0, got = {}, held = false; const row = (k) => { const n = perk(B, s, k); return n && combo % n === 0 ? 1 : 0; };
  if (ok) { combo++; best = Math.max(best, combo); got = earn(B, s, bank.byId.get(s.q.id).c, old[0] > 0 && !old[3]); if (!drill) { hp += row('chain') + (risk ? perk(B, s, 'douse') : 0); hints = Math.min(9, hints + row('spark')); } } else {
    const net = perk(B, s, 'net'), safe = fx.guard || (net && combo >= net) || (s.node.kind === 'boss' && perk(B, s, 'boss')); combo = 0;
    if (!drill && !safe) { hurt = last || (risk && !perk(B, s, 'risk') && !mine) ? B.riskHurt : 1; if (s.hp > 0 && hp - hurt <= 0 && perk(B, s, 'save') && !used.includes('save')) { hurt = hp - 1; held = true; } }
  }
  hp = Math.max(0, Math.min(s.max, hp - hurt));
  const n = { ...s, hp, hints, combo, best, ...(held ? { used: [...used, 'save'] } : {}), ...got, act: [], score: s.score + Math.round(score * 100), node: { ...s.node, left: s.node.left - (s.crisis && !ok ? 0 : 1) }, log: [...s.log, { id: s.q.id, g: s.q.game, s: score }], phase: 'judged', hinted: false, fx: {}, ...(s.team ? { gauge: ok ? Math.min(B.gauge, s.gauge + 1 + (mine ? 1 : 0) + (risk ? 1 : 0)) : s.gauge } : {}) };
  return { s: n, log: { ...log, [s.q.id]: [old[0] + 1, old[1] + (ok ? 1 : 0), T, ok] }, tick: T, result: { ok, score, hurt } };
}
const hits = (B, s) => s.log.filter((l) => l.s >= B.pass).length;
export function alive(B, s) { // 남은 문제를 모두 맞히면 최저 통과 기준에 닿는가. 닿으면 체력이 0이어도 근무를 잇는다
  const left = s.node.left + (s.node.kind === 'boss' ? 0 : (B.steps - 1 - s.step) * asks(B, s) + B.boss); return hits(B, s) + left >= need(B, s.log.length + left, 0);
}
function march(bank, B, log, tick, s) { // 대형 이슈의 흐름: 국면 안내(act) → 문제 → 다음 국면. 체력이 다하면 물러났다가(fallen) 그 국면을 다시 한다
  const C = crisisOf(B, s.crisis), open = (t) => deal(B, log, { ...t, phase: 'play', q: next(bank, B, log, tick, t) });
  if (s.phase === 'act') return open(s);
  if (s.phase === 'fallen') return open({ ...s, hp: s.max, use: Object.fromEntries(s.team.map((m) => [m, 2])) });
  if (s.phase !== 'judged') return s;
  if (s.node.left <= 0) { const step = s.step + 1; return step >= C.acts.length ? { ...s, phase: 'end', q: null, clear: true } : { ...s, step, phase: 'act', q: null, node: node(C, step) }; }
  return s.hp <= 0 ? { ...s, phase: 'fallen', q: null, fell: s.fell + 1, node: node(C, s.step) } : open(s);
}
export function advance(bank, B, log, tick, s) {
  if (s.crisis) return march(bank, B, log, tick, s);
  if (s.phase === 'judged') {
    if (s.hp <= 0 && !alive(B, s)) return { ...s, phase: 'end', q: null, clear: false };
    if (s.node.left > 0) { const q = next(bank, B, log, tick, s); if (q) return deal(B, log, { ...s, phase: 'play', q }); }
    if (s.node.kind === 'boss' || s.node.kind === 'drill') return { ...s, phase: 'end', q: null, clear: s.node.kind === 'drill' || hits(B, s) >= need(B, s.log.length, 0) };
  } else if (s.phase !== 'rested') return s;
  const cool = perk(B, s, 'shade'), t = { ...s, step: s.step + 1, q: null, node: null }; if (cool && t.step % cool === 0) t.hp = Math.min(t.max, t.hp + 1);
  if (t.step >= B.steps) { const u = { ...t, node: { kind: 'boss', left: B.boss }, phase: 'play' }; return deal(B, log, { ...u, q: next(bank, B, log, tick, u) }); }
  return { ...t, phase: 'route', opts: route(bank, B, log, tick, t) };
}
export const faceOf = (B, star, bond) => (star < 3 ? star + 1 : 4 + B.warm.filter((v) => bondLevel(B, bond) >= v).length); // 클리어 창의 표정 1~6. 별 3개부터는 호감도를 본다
