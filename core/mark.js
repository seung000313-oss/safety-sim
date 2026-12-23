// 글로 쓴 답의 채점. 답안지, 영상 판독, 설명이 함께 쓴다
import { norm } from './parts.js';
export const ratio = (n, of) => Math.max(0, Math.min(1, n / Math.max(1, of)));
const variants = (k) => k.split(/\(|\)| 또는 |\/(?!\d)|~/).filter((v) => norm(v)), numbers = (t) => String(t).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? [];
export const says = (text, p) => p.keys.length > 0 && p.keys.every((k) => variants(k).some((v) => match(norm(text), numbers(text), v))); // 글 안에 핵심어가 모두 있는지
// 답안지 채점. 줄마다 핵심어가 들어 있는지 보고, 같은 답을 두 번 세지 않는다
export function essay(x, a, q) {
  if (Array.isArray(a?.fix)) return { marks: [], used: [], score: ratio(a.fix.slice(0, x.lines).filter((v) => v === true).length, x.lines) }; // 스스로 고친 채점
  const lines = Array.isArray(a) ? a : a?.lines;
  const used = new Set(), marks = (lines ?? []).slice(0, x.lines).map((l) => {
    const hit = norm(l).length < 1 ? -1 : q.parts.findIndex((p) => !used.has(p.i) && says(l, p));
    if (hit >= 0) used.add(hit); return hit;
  });
  return { marks, used: [...used], score: ratio(used.size, x.lines) };
}
function match(line, nums, raw) {
  const key = norm(raw), need = raw.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g); if (need) return need.every((v) => nums.some((x) => Number(x) === Number(v)));
  if (line.includes(key)) return true;
  if (key.length < 5) return false; // 긴 답은 띄어쓰기와 조사가 달라도 두 글자 조각의 70%가 맞으면 인정한다
  let n = 0; for (let i = 0; i < key.length - 1; i++) if (line.includes(key.slice(i, i + 2))) n++; return n / (key.length - 1) >= 0.7;
}
