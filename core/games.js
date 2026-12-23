// 놀이 열두 가지의 출제와 채점. 화면은 여기서 만든 문제를 그리고, 고른 결과를 grade로 돌려준다.
import { rng } from './rng.js';
import { foils, canBlank, chosung, norm, strip } from './parts.js';

const LONG = 40, TAG = 14, brief = (q) => q.parts.filter((p) => p.text.length <= LONG), fake = (q) => q.w.filter((t) => t.length <= LONG);
const list = (q) => !!q.w && brief(q).length >= 3 && fake(q).length >= 4, uniq = (a) => new Set(a).size === a.length;
const terms = (q, lo, hi) => q.parts.filter((p) => p.term && norm(p.key).length >= lo && norm(p.key).length <= hi && (p.cued || q.a.length === 1 || q.w));
const pairs = (q) => { const p = q.parts.filter((x) => x.key && x.cued && x.key.length <= 18 && x.cue.length <= 28); return p.length >= 3 && uniq(p.map((x) => x.key)) && uniq(p.map((x) => x.cue)) ? p : []; };
const goods = (q, n, r) => r.shuffle(brief(q)).slice(0, n).map((p) => p.text), bads = (q, n, r) => r.shuffle(fake(q)).slice(0, n);
const mix = (q, g, b, r) => r.shuffle([...goods(q, g, r).map((t) => ({ t, ok: true })), ...bads(q, b, r).map((t) => ({ t, ok: false }))]);
const blanks = (q) => q.parts.filter((p) => canBlank(q, p) && p.key.length <= TAG), short = (a) => a.filter((t) => t.length <= TAG); // 발판과 화물에는 짧은 말만 적는다
const ratio = (n, of) => Math.max(0, Math.min(1, n / Math.max(1, of)));

export const GAMES = {
  climb: { can: (q) => blanks(q).length >= 2, make(bank, q, r) { // 층마다 맞는 발판을 고른다
    const steps = [];
    for (const p of r.shuffle(blanks(q)).slice(0, 4).sort((a, b) => a.i - b.i)) { const f = short(foils(bank, q, p, 5, r)).slice(0, 2); if (f.length) steps.push({ cue: p.cued ? p.cue : '', opts: r.shuffle([{ t: p.key, ok: true }, ...f.map((t) => ({ t, ok: false }))]) }); }
    return { steps, sec: 9 };
  }, valid: (x) => x.steps.length >= 2, grade: (x, a) => ratio(x.steps.filter((s, i) => s.opts[a?.[i]]?.ok).length, x.steps.length) },
  crane: { can: (q) => blanks(q).length >= 1, make(bank, q, r) { // 알맞은 화물 위에서 훅을 내린다
    const p = r.pick(blanks(q)); return { cue: p.cued ? p.cue : '', opts: r.shuffle([{ t: p.key, ok: true }, ...short(foils(bank, q, p, 6, r)).slice(0, 3).map((t) => ({ t, ok: false }))]), sec: 26 };
  }, valid: (x) => x.opts.length >= 3, grade: (x, a) => (x.opts[a]?.ok ? 1 : 0) },
  gauge: { can: (q) => q.parts.some((p) => p.num), make(bank, q, r) { // 바늘을 기준값에 맞춘다
    const p = r.pick(q.parts.filter((x) => x.num)), val = (t) => Number(t.match(/\d[\d,]*(?:\.\d+)?/)[0].replaceAll(',', ''));
    return { cue: p.cued ? p.cue : '', opts: [{ t: p.key, ok: true }, ...foils(bank, q, p, 4, r).map((t) => ({ t, ok: false }))].sort((a, b) => val(a.t) - val(b.t)), sec: 24 };
  }, valid: (x) => x.opts.length >= 4, grade: (x, a) => (x.opts[a]?.ok ? 1 : 0) },
  belt: { can: list, make: (bank, q, r) => ({ items: mix(q, 3, 3, r), sec: 5.5 }), grade: (x, a) => ratio(x.items.filter((t, i) => a?.[i] === t.ok).length, x.items.length) },
  wire: { can: (q) => pairs(q).length >= 3, make(bank, q, r) { const p = r.shuffle(pairs(q)).slice(0, 4); return { left: p.map((x) => x.cue), right: r.shuffle(p.map((x, i) => ({ t: x.key, i }))), sec: 40 }; },
    grade: (x, a) => ratio(x.left.filter((_, i) => x.right[a?.[i]]?.i === i).length, x.left.length) },
  letters: { can: (q) => terms(q, 3, 8).length > 0, make(bank, q, r) { // 글자판을 순서대로 끼운다
    const p = r.pick(terms(q, 3, 8)), key = norm(p.key), have = new Set(key), more = r.shuffle([...new Set(bank.terms.filter((t) => t.z === q.c.split('.')[0]).flatMap((t) => [...norm(t.t)]))].filter((c) => !have.has(c))).slice(0, key.length > 5 ? 3 : 4);
    return { cue: p.cued ? p.cue : '', hint: chosung(key)[0], key, tiles: r.shuffle([...key, ...more]), sec: 40 };
  }, grade: (x, a) => (norm(a ?? '') === x.key ? 1 : 0) },
  radio: { can: (q) => terms(q, 2, 9).length > 0, make(bank, q, r) { const p = r.pick(terms(q, 2, 9)); return { cue: p.cued ? p.cue : '', cho: chosung(p.key), key: p.key, sec: 45 }; }, grade: (x, a) => (norm(a ?? '') === norm(x.key) ? 1 : 0) },
  flash: { can: list, make: (bank, q, r) => ({ items: mix(q, Math.min(4, brief(q).length), 1, r), sec: 28 }), grade: (x, a) => (x.items[a] && !x.items[a].ok ? 1 : 0) },
  recall: { can: (q) => list(q) && brief(q).length >= 4, make(bank, q, r) { // 본 목록에서 빠진 것을 찾는다
    const g = goods(q, 4, r), hole = r.int(4); return { show: g, hole, opts: r.shuffle([{ t: g[hole], ok: true }, ...bads(q, 2, r).map((t) => ({ t, ok: false }))]), look: 7, sec: 14 };
  }, grade: (x, a) => (x.opts[a]?.ok ? 1 : 0) },
  patrol: { can: list, make(bank, q, r) { // 순찰하며 맞는 서류만 줍는다
    const items = mix(q, 3, 3, r), cells = r.shuffle(Array.from({ length: 48 }, (_, i) => [i % 8, Math.floor(i / 8)]).filter(([x, y]) => !(x < 2 && y > 3) && x % 2 === 1)), at = [];
    for (const c of cells) if (at.length < 6 && at.every((o) => Math.abs(o[0] - c[0]) + Math.abs(o[1] - c[1]) >= 3)) at.push(c);
    for (const c of cells) if (at.length < 6 && !at.includes(c)) at.push(c);
    return { items: items.map((t, i) => ({ ...t, x: at[i][0], y: at[i][1] })), carts: [r.int(3), 3 + r.int(3)], sec: 45 };
  }, grade: (x, a) => { const got = new Set(a ?? []), g = x.items.filter((t, i) => t.ok && got.has(i)).length, b = x.items.filter((t, i) => !t.ok && got.has(i)).length; return ratio(g - b, 3); } },
  fire: { can: list, make(bank, q, r) { const lane = r.shuffle([0, 1, 2]); return { items: mix(q, 3, 4, r).map((t, i) => ({ ...t, lane: lane[i % 3], at: i * 1.9 })), rise: 7.5 }; }, // 틀린 말에 붙은 불만 끈다
    grade: (x, a) => { const hit = new Set(a ?? []); return ratio(x.items.filter((t, i) => hit.has(i) !== t.ok).length, x.items.length); } },
  essay: { can: (q) => q.parts.some((p) => p.keys.length), make: (bank, q) => ({ lines: Math.min(q.n, q.parts.filter((p) => p.keys.length).length, 5), order: /①|순서|각각/.test(q.p), sec: 0 }), grade: (x, a, q) => essay(x, a, q).score },
};
export const IDS = Object.keys(GAMES), memo = new WeakMap();
export function fit(bank, game) { // 놀이마다 낼 수 있는 문제. 문제은행이 바뀌지 않으므로 한 번만 고른다
  const m = memo.get(bank) ?? memo.set(bank, {}).get(bank); return (m[game] ??= bank.items.filter((q) => GAMES[game].can(q)));
}
// 답안지 채점. 줄마다 핵심어가 들어 있는지 보고, 같은 답을 두 번 세지 않는다
export function essay(x, a, q) {
  if (Array.isArray(a?.fix)) return { marks: [], used: [], score: ratio(a.fix.slice(0, x.lines).filter((v) => v === true).length, x.lines) }; // 스스로 고친 채점
  const lines = Array.isArray(a) ? a : a?.lines;
  const used = new Set(), marks = (lines ?? []).slice(0, x.lines).map((l) => {
    const n = norm(l), nums = String(l).replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) ?? [], hit = n.length < 1 ? -1 : q.parts.findIndex((p) => !used.has(p.i) && p.keys.length && p.keys.every((k) => k.split(/\(|\)| 또는 |\/(?!\d)|~/).filter((v) => norm(v)).some((v) => match(n, nums, v))));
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
export function makeRound(bank, game, id, seed) {
  const q = bank.byId.get(id), G = GAMES[game]; if (!q || !G?.can(q)) return null;
  const x = G.make(bank, q, rng(seed)); return G.valid && !G.valid(x) ? null : { game, id, ...x };
}
export const grade = (bank, x, a) => { try { return GAMES[x.game].grade(x, a, bank.byId.get(x.id)) || 0; } catch { return 0; } };
export const answersOf = (q) => q.a.map(strip);
// 귀띔. 답을 다 보여 주지 않고 첫소리나 첫 숫자만 알려 준다
export function hintOf(bank, x) {
  const q = bank.byId.get(x.id), veil = (t) => (/\d/.test(t) ? t.replace(/\d[\d,.]*/g, (n) => n[0] + '◯'.repeat(Math.max(0, n.replace(/\D/g, '').length - 1))) : chosung(t)), good = (a) => a.filter((o) => o.ok).map((o) => veil(o.t)).join(', ');
  switch (x.game) {
    case 'climb': return x.steps.map((s) => veil(s.opts.find((o) => o.ok).t)).join(' → ');
    case 'crane': case 'gauge': case 'recall': return good(x.opts);
    case 'flash': return '가짜는 ' + veil(x.items.find((o) => !o.ok).t);
    case 'wire': return `${x.left[0]} : ${x.right.find((o) => o.i === 0).t}`;
    case 'letters': return chosung(x.key); case 'radio': return x.key.slice(0, Math.ceil(x.key.length / 3)) + '…';
    case 'essay': return q.parts.filter((p) => p.keys.length).slice(0, x.lines).map((p) => veil(p.keys[0])).join(', ');
    default: return good(x.items);
  }
}
