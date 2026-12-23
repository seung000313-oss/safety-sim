// 둘째 스테이지부터 나오는 놀이. 손의 빠르기가 아니라 읽기와 추리로 푼다. 같은 답을 여러 번 고쳐 낼 수 있는 놀이는 낸 횟수(tries)로 점수를 깎는다.
import { foils, near, norm, strip, chosung, canBlank, twin } from './parts.js';
import { essay, says, ratio } from './mark.js';

const cued = (q) => { const a = q.parts.filter((p) => p.key && p.cued && p.key.length <= 16 && (p.num || p.term)); return a.filter((p) => !a.some((o) => o !== p && twin(o, p))); }, 
  fakes = (q) => (q.w ?? []).filter((t) => t.length <= 40), brief = (q) => q.parts.filter((p) => p.text.length <= 40);
const list = (q) => fakes(q).length >= 4 && brief(q).length >= 3, line = (p, key) => strip(p.raw.replace(`[${p.key}]`, key)), pickIn = (a, n, r) => r.shuffle(a).slice(0, n).sort((x, y) => x.i - y.i);
const terms = (q, lo, hi) => q.parts.filter((p) => p.term && norm(p.key).length >= lo && norm(p.key).length <= hi && (p.cued || q.a.length === 1));
const tried = (a, max) => Math.max(1, Math.min(max, Number(a?.tries) || 1));
function lines(bank, q, r, bad, lv) { // 답 몇 줄 가운데 bad개의 값을 바꿔 놓는다
  const out = pickIn(cued(q), 4, r).map((p) => ({ i: p.i, t: line(p, p.key), key: p.key, ok: true, p }));
  for (const o of r.shuffle(out)) { if (!bad) break; const f = foils(bank, q, o.p, 3, r, lv).find((t) => t.length <= 20 && !out.some((x) => x !== o && x.t === line(o.p, t))); if (f) { o.t = line(o.p, f); o.ok = false; o.put = f; bad--; } }
  return out.map(({ p, i, ...o }) => o);
}
export const PUZZLES = {
  permit: { can: (q) => cued(q).length >= 3 || list(q), make(bank, q, r, lv) { // 허가서에서 틀린 줄에 도장을 찍는다
    if (cued(q).length >= 3) return { items: lines(bank, q, r, 1 + r.int(2), lv) };
    const bad = 1 + r.int(2); return { items: r.shuffle([...r.shuffle(brief(q)).slice(0, 4 - bad + 1).map((p) => ({ t: p.text, ok: true })), ...r.shuffle(near(fakes(q), lv)).slice(0, bad).map((t) => ({ t, ok: false }))]) };
  }, valid: (x) => x.items.length >= 3 && x.items.some((o) => !o.ok) && x.items.some((o) => o.ok), grade(x, a) { const hit = new Set(a ?? []), miss = x.items.filter((o, i) => hit.has(i) === o.ok).length; return !miss ? 1 : miss === 1 ? 0.4 : 0; } },
  safe: { can: (q) => cued(q).length >= 2, make(bank, q, r, lv) { // 다이얼마다 답을 맞춘다. 틀리면 맞은 개수만 알려 준다
    return { dials: pickIn(cued(q), 4, r).map((p) => ({ cue: p.cue, opts: r.shuffle([{ t: p.key, ok: true }, ...foils(bank, q, p, lv > 2 ? 3 : 2, r, lv).map((t) => ({ t, ok: false }))]) })).filter((d) => d.opts.length >= 3), tries: 3 };
  }, valid: (x) => x.dials.length >= 2, grade(x, a) { const ok = x.dials.filter((d, i) => d.opts[a?.v?.[i]]?.ok).length; return ok === x.dials.length ? [1, 0.85, 0.7][tried(a, 3) - 1] : ratio(ok, x.dials.length) * 0.5; } },
  report: { can: (q) => cued(q).length >= 2, make(bank, q, r, lv) { // 낱말 조각으로 보고서의 빈칸을 채운다
    const p = pickIn(cued(q), 4, r), keys = p.map((o) => o.key), more = []; for (const o of p) for (const t of foils(bank, q, o, 3, r, lv)) if (more.length < (lv > 2 ? 4 : 3) && !keys.includes(t) && !more.includes(t)) { more.push(t); break; }
    return { lines: p.map((o) => ({ cue: o.cue, key: o.key })), chips: r.shuffle([...keys, ...more]), tries: 2 };
  }, valid: (x) => x.chips.length >= x.lines.length + 2, grade(x, a) { const ok = x.lines.filter((l, i) => a?.v?.[i] === l.key).length; return ok === x.lines.length ? [1, 0.75][tried(a, 2) - 1] : ratio(ok, x.lines.length) * 0.75; } },
  pipe: { can: (q) => q.parts.some((p) => canBlank(q, p) && p.key.length <= 14), make(bank, q, r, lv) { // 배관을 돌려 맞는 탱크로 보낸다
    const p = r.pick(q.parts.filter((o) => canBlank(q, o) && o.key.length <= 14)), opts = r.shuffle([{ t: p.key, ok: true }, ...foils(bank, q, p, 6, r, lv).filter((t) => t.length <= 14).slice(0, 3).map((t) => ({ t, ok: false }))]);
    return { cue: p.cued ? p.cue : '', opts, ...pipes(opts.length, r) };
  }, valid: (x) => x.opts.length >= 3, grade: (x, a) => (x.opts[a]?.ok ? 1 : 0) },
  clip: { can: (q, bank) => list(q) && !!bank.clip[q.c], make: (bank, q, r, lv) => ({ clip: bank.clip[q.c], items: r.shuffle([...r.shuffle(brief(q)).slice(0, 3).map((p) => ({ t: p.text, ok: true })), ...r.shuffle(near(fakes(q), lv)).slice(0, 3).map((t) => ({ t, ok: false }))]) }), // 영상을 보고 맞는 답 셋을 고른다
    grade(x, a) { const hit = new Set(a ?? []), g = x.items.filter((o, i) => o.ok && hit.has(i)).length, b = [...hit].filter((i) => x.items[i] && !x.items[i].ok).length; return ratio(g - b, 3); } },
  cipher: { can: (q) => terms(q, 2, 6).length > 0, make(bank, q, r) { const p = r.pick(terms(q, 2, 6)); return { cue: p.cued ? p.cue : '', key: norm(p.key), tries: 5 }; }, grade: (x, a) => (norm(a?.v ?? '') === x.key ? 1 : 0) }, // 글자마다 돌아오는 단서로 암호를 맞춘다
  cross: { can: (q) => q.p.length <= 90 && terms(q, 2, 7).length > 0, make: cross, valid: (x) => x.words.length >= 3, grade: (x, a) => ratio(x.words.filter((w, i) => norm(a?.[i] ?? '') === w.key).length, x.words.length) },
  fix: { can: (q) => cued(q).length >= 3, make: (bank, q, r, lv) => ({ items: lines(bank, q, r, 1, lv) }), valid: (x) => x.items.filter((o) => !o.ok).length === 1, grade(x, a) { // 틀린 줄을 찾아 바른 값을 써넣는다
    const o = x.items[a?.i]; if (!o || o.ok) return 0; return norm(a.v ?? '').length && says(a.v, { keys: [o.key] }) ? 1 : 0.4; } },
  explain: { can: (q) => q.parts.filter((p) => p.keys.length).length >= 2, make: (bank, q) => ({ need: Math.min(q.n, q.parts.filter((p) => p.keys.length).length, 4) }), grade(x, a, q) { // 수습생에게 말로 설명한다. 빠뜨린 것은 한 번 되묻는다
    if (Array.isArray(a?.fix)) return ratio(a.fix.filter((v) => v === true).length, x.need); return Math.max(0, ratio(covered(q, a?.v).length, x.need) - (tried(a, 2) - 1) * 0.1); } },
  video: { can: (q, bank) => q.parts.some((p) => p.keys.length) && !!bank.clip[q.c], make: (bank, q) => ({ clip: bank.clip[q.c], lines: Math.min(q.n, q.parts.filter((p) => p.keys.length).length, 5) }), grade: (x, a, q) => essay(x, a, q).score }, // 영상을 보고 직접 쓴다
};
export const covered = (q, text) => q.parts.filter((p) => says(text ?? '', p)).map((p) => p.i);
// 암호 한 글자의 단서. 2: 맞음, 1: 첫소리나 가운뎃소리가 같음, 0: 다른 자리에 있음, -1: 없음
const jamo = (c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? [Math.floor(n / 588), Math.floor(n % 588 / 28)] : [c, c]; };
export const clue = (key, guess) => [...norm(guess)].map((c, i) => { const k = key[i]; if (c === k) return 2; if (k) { const a = jamo(c), b = jamo(k); if (a[0] === b[0] || a[1] === b[1]) return 1; } return key.includes(c) ? 0 : -1; });

const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위, 오른쪽, 아래, 왼쪽
export const SHAPE = { line: [0, 2], bend: [0, 1], tee: [0, 1, 3] };
export function pipes(n, r) { // 위쪽 밸브에서 어느 탱크로도 갈 수 있는 배관판. 관 조각은 돌릴 수 있다
  const W = n + 1, H = 4, start = r.int(W), need = Array.from({ length: W * H }, () => new Set()), at = (x, y) => y * W + x;
  for (let k = 0; k < n; k++) { // 탱크 k의 자리까지 내려가는 길을 하나씩 만들고 지나는 칸의 모양을 모은다
    const goal = k + (k >= n / 2 ? 1 : 0); let x = start, y = 0, from = 0; const turn = r.int(H);
    while (y < H) { let to = 2; if (y === turn && x !== goal) to = x < goal ? 1 : 3; need[at(x, y)].add((from + 2) % 4 === to ? 'line' : 'bend'); x += DIR[to][0]; y += DIR[to][1]; from = (to + 2) % 4; }
  }
  const cells = need.map((s) => ({ k: s.size > 1 ? 'tee' : [...s][0] ?? r.pick(['line', 'bend', 'bend']), r: r.int(4) }));
  return { W, H, start, ends: Array.from({ length: n }, (_, k) => k + (k >= n / 2 ? 1 : 0)), cells };
}
export function flow(x, rot) { // 물이 닿는 칸과 탱크를 찾는다
  const open = (i) => SHAPE[x.cells[i].k].map((d) => (d + rot[i]) % 4), wet = new Set(), out = new Set(), q = [[x.start, 0, 0]];
  while (q.length) {
    const [cx, cy, from] = q.pop(), i = cy * x.W + cx; if (cx < 0 || cx >= x.W || cy < 0) continue;
    if (cy >= x.H) { const e = x.ends.indexOf(cx); if (e >= 0) out.add(e); continue; }
    const o = open(i); if (!o.includes(from) || wet.has(i)) continue; wet.add(i); for (const d of o) if (d !== from) q.push([cx + DIR[d][0], cy + DIR[d][1], (d + 2) % 4]);
  }
  return { wet, out: [...out].sort() };
}
function cross(bank, q, r) { // 글자가 겹치는 낱말을 엮는다. 첫 낱말이 이번 문제의 답이다
  const main = r.pick(terms(q, 2, 7)), words = [], grid = new Map(), id = (x, y) => x + ',' + y, clueOf = (o, p) => ({ p: o.p, cue: p.cued ? p.cue : '', id: o.id });
  const put = (key, x, y, dir, c) => { [...key].forEach((ch, i) => grid.set(id(x + (dir ? 0 : i), y + (dir ? i : 0)), ch)); words.push({ key, x, y, dir, ...c }); };
  put(norm(main.key), 0, 0, 0, clueOf(q, main));
  const z = q.c.split('.')[0], pool = r.shuffle(bank.terms.filter((t) => t.id !== q.id && norm(t.t).length <= 6 && (bank.byId.get(t.id).p.length <= 90))).sort((a, b) => (b.z === z) - (a.z === z));
  for (const t of pool) {
    if (words.length >= 4) break; const key = norm(t.t), o = bank.byId.get(t.id), p = o.parts[t.i]; if (words.some((w) => w.key.includes(key) || key.includes(w.key) || w.id === t.id) || !(p.cued || o.a.length === 1)) continue;
    spot: for (const w of [...words]) for (let i = 0; i < w.key.length; i++) for (let j = 0; j < key.length; j++) {
      if (w.key[i] !== key[j]) continue; const dir = 1 - w.dir, x = w.x + (w.dir ? 0 : i) - (dir ? 0 : j), y = w.y + (w.dir ? i : 0) - (dir ? j : 0), dx = dir ? 0 : 1, dy = dir ? 1 : 0;
      if (grid.has(id(x - dx, y - dy)) || grid.has(id(x + dx * key.length, y + dy * key.length))) continue;
      const xs = [...words.flatMap((v) => [v.x, v.x + (v.dir ? 0 : v.key.length - 1)]), x, x + dx * (key.length - 1)], ys = [...words.flatMap((v) => [v.y, v.y + (v.dir ? v.key.length - 1 : 0)]), y, y + dy * (key.length - 1)]; if (Math.max(...xs) - Math.min(...xs) > 7 || Math.max(...ys) - Math.min(...ys) > 6) continue;
      if (![...key].every((ch, k) => { const a = x + dx * k, b = y + dy * k, was = grid.get(id(a, b)); return was ? was === ch : !grid.has(id(a + dy, b + dx)) && !grid.has(id(a - dy, b - dx)); })) continue;
      put(key, x, y, dir, clueOf(o, p)); break spot;
    }
  }
  const mx = Math.min(...words.map((w) => w.x)), my = Math.min(...words.map((w) => w.y)); for (const w of words) { w.x -= mx; w.y -= my; }
  return { words, W: Math.max(...words.map((w) => w.x + (w.dir ? 1 : w.key.length))), H: Math.max(...words.map((w) => w.y + (w.dir ? w.key.length : 1))) };
}
export function tipOf(q, x, veil) { // 첫소리 귀띔
  switch (x.game) {
    case 'permit': return `틀린 줄은 ${x.items.filter((o) => !o.ok).length}개`;
    case 'safe': return x.dials.map((d) => veil(d.opts.find((o) => o.ok).t)).join(' / '); case 'report': return x.lines.map((l) => veil(l.key)).join(' / ');
    case 'pipe': return veil(x.opts.find((o) => o.ok).t); case 'cipher': return chosung(x.key); case 'cross': return x.words.map((w) => chosung(w.key)).join(', ');
    case 'fix': return `맞는 값: ${veil(x.items.find((o) => !o.ok).key)}`; case 'video': case 'explain': return q.parts.filter((p) => p.keys.length).slice(0, x.lines ?? x.need).map((p) => veil(p.keys[0])).join(', ');
    default: return null;
  }
}
export function cutOf(q, x) { // 보기를 줄이거나 답 하나를 그대로 알려 준다
  const no = (a) => `답이 아님: ${a.filter((o) => !o.ok).slice(0, a.length > 3 ? 2 : 1).map((o) => o.t).join(', ')}`;
  switch (x.game) {
    case 'permit': return `${x.items.findIndex((o) => !o.ok) + 1}번째 줄이 틀림`; case 'fix': return `${x.items.findIndex((o) => !o.ok) + 1}번째 줄이 틀림`;
    case 'safe': return `첫 다이얼: ${x.dials[0].opts.find((o) => o.ok).t}`; case 'report': return `첫 빈칸: ${x.lines[0].key}`; case 'cipher': return `첫 글자: ${x.key[0]}`; case 'cross': return `1번: ${x.words[0].key}`;
    case 'climb': return `첫 발판: ${x.steps[0].opts.find((o) => o.ok).t}`; case 'wire': return `${x.left[0]} : ${x.right.find((o) => o.i === 0).t}`; case 'letters': case 'radio': return `첫 글자: ${x.key[0]}`;
    case 'essay': case 'video': case 'explain': return `핵심어: ${q.parts.find((p) => p.keys.length).keys.join(', ')}`;
    default: return no(x.opts ?? x.items);
  }
}
