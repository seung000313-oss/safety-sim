// 호감도. 함께 끝낸 근무, 별, 담당 문제, 기술, 다시 맞힌 문제로 쌓인다. 틀려도 깎지 않는다
import { inField } from './stage.js';
const crew = (s) => s.team ?? [s.mate];
export const bondLevel = (B, n, at = B.bond) => at.filter((b) => n >= b).length;
export function earn(B, s, c, mend) { // 맞힌 문제 하나. 담당과 기술은 그 인물만, 전에 틀린 문제는 모두가 받는다
  const G = B.gain, own = { ...s.own }, fresh = (s.act ?? []).filter((m) => !(s.paid ?? []).includes(m));
  for (const m of crew(s)) { const v = (inField(B.field[m], c) ? G.field : 0) + (fresh.includes(m) ? G.skill : 0); if (v) own[m] = (own[m] ?? 0) + v; }
  return { own, paid: [...(s.paid ?? []), ...fresh], bond: s.bond + (mend ? G.mend : 0) };
}
export function gains(B, run, star, was) { // 근무가 끝났을 때 인물마다 받는 점수. 이미 통과한 구역은 별 기록을 넘겨야 다 받는다
  const G = B.gain, base = star === null ? 0 : G.clear + G.star * star, rate = run.concept || (was != null && !(star > was)) ? G.again : 1;
  return Object.fromEntries(crew(run).map((m) => [m, Math.ceil((base + run.bond + (run.own?.[m] ?? 0)) * rate)]));
}
export function carry(B, v) { // 예전 기준의 점수를 단계가 내려가지 않게 옮긴다
  const n = bondLevel(B, v, B.bondWas), a = B.bondWas[n - 1], b = B.bondWas[n], x = B.bond[n - 1]; return b === undefined ? x + v - a : x + Math.floor((v - a) / (b - a) * (B.bond[n] - x));
}
