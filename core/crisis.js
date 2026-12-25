// 대형 이슈. 스테이지를 통과하면 그곳에서 만난 세 사람과 네 국면을 넘긴다. 해결해야 다음 장소로 간다.
// 해결한 기록은 별과 같은 칸에 'b1'처럼 남긴다. 값은 3(실수 없음), 2(물러난 적 없음), 1(해결)
import { pickOne } from './deck.js';
import { tally, stageOpen } from './stage.js';
export const crisisOf = (B, n) => B.crisis.find((c) => c.stage === n) ?? null;
export const spots = (B) => Object.fromEntries(B.crisis.flatMap((c) => [[`b${c.stage}`, [...new Set(c.acts.flatMap((a) => a.c))]], ...c.acts.map((a, i) => [`b${c.stage}-${i}`, a.c])])); // 문제를 고를 때 쓰는 구역 이름
export const stageNo = (id) => Number(id.slice(1, 2)); // 'b2-o' → 2
export const node = (C, step) => ({ kind: 'crisis', zone: `b${C.stage}-${step}`, left: C.acts[step].need });
export function pickAct(bank, B, log, tick, s, r, used) { // 국면의 놀이와 개념에서 고른다. 다 떨어지면 이슈 전체로 넓힌다
  const C = crisisOf(B, s.crisis), games = r.shuffle(C.acts[s.step].games), last = s.log.at(-1)?.g; if (games.length > 1 && games[0] === last) games.push(games.shift());
  for (const zone of [s.node.zone, `b${s.crisis}`, null]) for (const game of games) { const got = pickOne(bank, log, tick, { game, zone, concept: null, used, recent: [], r, lv: s.crisis }); if (got) return { game, ...got, ...(s.crisis > 1 ? { lv: s.crisis } : {}) }; }
  return null;
}
export function danger(B, s) { // 남은 위기 0~1. 맞힐 때마다 줄고, 물러나면 그 국면만큼 다시 오른다
  const l = crisisOf(B, s.crisis).acts, all = l.reduce((a, v) => a + v.need, 0); if (s.phase === 'end') return 0;
  return (s.node.left + l.slice(s.step + 1).reduce((a, v) => a + v.need, 0)) / all;
}
export const rank = (B, s) => (s.fell ? 1 : s.log.some((l) => l.s < B.pass) ? 2 : 3);
export function pending(B, star) { // 지금 막고 있는 대형 이슈. 예전 기록으로 이미 다음 장소에 간 사람에게는 없다
  for (const st of B.stages) if (stageOpen(B, star, st.id) && tally(B, star, st.id).pass && star[`b${st.id}`] === undefined && (st.id === B.stages.length || !stageOpen(B, star, st.id + 1))) return st.id;
  return null;
}
export const reachable = (B, star, n) => !!crisisOf(B, n) && stageOpen(B, star, n) && tally(B, star, n).pass; // 다시 해 볼 수 있는 이슈
export const crisis = (list) => ({ crisis: list, scenes: list.flatMap((c) => ['open', 'close'].map((k) => ({ id: `b${c.stage}-${k[0]}`, stage: c.stage, title: c.title, who: c.who, face: 3, cover: c.cover, beats: c[k] }))) }); // 자료 한 묶음을 규칙과 이야기가 쓰는 모양으로 나눈다
