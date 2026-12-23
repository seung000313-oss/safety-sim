// 문항 하나를 게임에 쓸 수 있는 조각으로 나눈다. 답의 [대괄호]는 채점 핵심어다.
export const strip = (s) => s.replace(/[[\]]/g, '');
export const norm = (s) => String(s).toLowerCase().replace(/[^가-힣a-z0-9.%①-⑳]/g, '');
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const chosung = (s) => [...s].map((c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
export const similar = (a, b) => { // 두 글자씩 끊어 겹치는 비율
  const g = (s) => { const n = norm(s); return new Set(Array.from({ length: Math.max(1, n.length - 1) }, (_, i) => n.slice(i, i + 2))); }, x = g(a), y = g(b);
  let n = 0; for (const t of x) if (y.has(t)) n++; return n / Math.max(1, Math.min(x.size, y.size));
};
const NUM = /\d[\d,]*(?:\.\d+)?/g, WHOLE = /^(명|회|개|년|단계|대|종|차|인|가지|층|배|도|dB|V|초|분|일|개월|세|위|조)/;
export function parts(q) {
  return q.a.map((raw, i) => {
    const keys = [...raw.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]), text = strip(raw), one = keys.length === 1 ? keys[0] : null;
    const cue = one ? raw.replace(`[${one}]`, '◯◯') : '', label = cue.replace(/◯◯|[()\s.,:·①-⑩]/g, '');
    const nums = one ? one.match(NUM) ?? [] : [];
    return { i, raw, text, keys, key: one, cue, cued: label.length >= 2, num: nums.length === 1 && one.length <= 14, term: !!one && /^[가-힣 ]{2,9}$/.test(one) && norm(one).length >= 2 };
  });
}
export function numberFoils(key, n, r) { // 단위는 두고 숫자만 바꾼 값
  const raw = key.match(NUM)[0], v = Number(raw.replaceAll(',', '')), dot = (raw.split('.')[1] ?? '').length, unit = key.slice(key.indexOf(raw) + raw.length).trim();
  const comma = raw.includes(','), whole = !dot && (WHOLE.test(unit) || v >= 10), out = new Map([[v, key]]);
  const show = (x) => { const d = whole ? 0 : Math.max(dot, x % 1 ? 1 : 0), t = x.toFixed(d); return key.replace(raw, comma || (x >= 1000 && whole) ? Number(t).toLocaleString('en-US') : t); };
  const muls = r.shuffle([0.5, 2, 1.5, 0.6, 3, 0.75, 1.25, 1.2, 0.8, 2.5, 4, 5]);
  for (const m of muls) {
    if (out.size > n) break;
    let x = v * m; if (whole) x = v >= 100 ? Math.round(x / 10) * 10 : v >= 20 ? Math.round(x / 5) * 5 : Math.round(x); else x = Number(x.toFixed(Math.max(dot, 1)));
    if (x <= 0 || (unit.startsWith('%') && x > 100) || (/^(도|°)/.test(unit) && x > 360) || [...out.keys()].some((k) => Math.abs(k - x) < v * 0.04) || out.has(x)) continue;
    out.set(x, show(x));
  }
  return [...out.values()].filter((t) => t !== key);
}
export function index(items) { // 문제은행을 한 번 훑어 찾아보기를 만든다
  const byId = new Map(), terms = [], byConcept = new Map();
  for (const q of items) {
    const p = parts(q); byId.set(q.id, { ...q, parts: p });
    (byConcept.get(q.c) ?? byConcept.set(q.c, []).get(q.c)).push(q.id);
    for (const x of p) if (x.term) terms.push({ t: x.key, c: q.c, z: q.c.split('.')[0] });
  }
  return { items: [...byId.values()], byId, terms, byConcept };
}
// 빈칸 하나에 넣을 틀린 보기. 이 문제의 답이 될 수 있는 말은 넣지 않는다
export function foils(bank, q, p, n, r) {
  if (p.num) return numberFoils(p.key, n, r).slice(0, n);
  const own = q.parts.flatMap((x) => [x.text, ...x.keys]), out = [], z = q.c.split('.')[0];
  const add = (t) => { if (out.length < n && t !== p.key && similar(t, p.key) < 0.5 && !out.some((o) => similar(o, t) > 0.6)) out.push(t); };
  if (p.cued) for (const x of r.shuffle(q.parts.filter((x) => x.i !== p.i && x.cued && x.key && !x.num))) add(x.key);
  const free = (t) => !own.some((o) => similar(o, t) >= 0.5);
  if (p.cued && p.term) {
    const near = r.shuffle(bank.terms.filter((x) => x.z === z && x.c !== q.c && free(x.t))).map((x) => [Math.abs(x.t.length - p.key.length) - (x.t.at(-1) === p.key.at(-1) ? 3 : 0), x.t]).sort((a, b) => a[0] - b[0]);
    for (const [, t] of near) { if (out.length >= n) break; add(t); }
  } else for (const t of r.shuffle(q.w ?? [])) add(t);
  return out;
}
export const canBlank = (q, p) => !!p.key && p.key.length <= 24 && (p.num || (p.cued && p.term) || (!p.cued && !!q.w));
