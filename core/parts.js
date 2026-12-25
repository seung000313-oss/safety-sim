// 문항 하나를 게임에 쓸 수 있는 조각으로 나눈다. 답의 [대괄호]는 채점 핵심어다.
export const strip = (s) => s.replace(/[[\]]/g, '');
export const norm = (s) => String(s).toLowerCase().replace(/[^가-힣a-z0-9.%①-⑳]/g, '');
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const chosung = (s) => [...s].map((c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
const seen = new Map(), pairs = (s) => { let v = seen.get(s); if (!v) { const n = norm(s); v = new Set(Array.from({ length: Math.max(1, n.length - 1) }, (_, i) => n.slice(i, i + 2))); if (seen.size > 9000) seen.clear(); seen.set(s, v); } return v; };
export const similar = (a, b) => { // 두 글자씩 끊어 겹치는 비율
  const x = pairs(a), y = pairs(b);
  let n = 0; for (const t of x) if (y.has(t)) n++; return n / Math.max(1, Math.min(x.size, y.size));
};
const NUM = /\d[\d,]*(?:\.\d+)?/g, WHOLE = /^(명|회|개|년|단계|대|종|차|인|가지|층|배|도|dB|V|초|분|일|개월|세|위|조|부|건|급|단|형식|줄|방향|주|류|석유류|안식|상|축)/, CODE = /^(제|EP|A-|호)/;
export function parts(q) {
  return q.a.map((raw, i) => {
    const keys = [...raw.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]), text = strip(raw), one = keys.length === 1 ? keys[0] : null;
    const cue = one ? raw.replace(`[${one}]`, '◯◯') : '', label = cue.replace(/◯◯|[()\s.,:·①-⑩]/g, '');
    const nums = one ? one.match(NUM) ?? [] : [];
    return { i, raw, text, keys, key: one, cue, cued: label.length >= 2, num: nums.length === 1 && one.length <= 14, term: !!one && /^[가-힣 ]{2,9}$/.test(one) && norm(one).length >= 2 };
  });
}
export const sums = (q) => !!q.f || (/구하|계산|산출/.test(q.p) && q.a.some((t) => /\d/.test(t)) && (q.p.match(/\d[\d,.]*/g) ?? []).length > 1); // 계산해야 답이 나오는 문제
const nums = (s) => (s.match(NUM) ?? []).map((t) => t.replaceAll(',', ''));
export function hush(q, ps) { // 계산 문제의 단서에서 다른 칸의 답을 그 칸의 이름으로 바꾼다. 문제에 이미 나온 숫자는 그대로 둔다
  if (!sums(q)) return ps; const told = nums(q.p), names = new Map(); for (const p of ps) { const name = p.text.split(/[=≈]/)[0].replace(p.key ?? '', '').replace(/\d.*/, '').trim(); if (p.key && name) for (const v of nums(p.key)) if (!told.includes(v)) names.set(v, { i: p.i, name }); }
  return ps.map((p) => ({ ...p, cue: p.cue.replace(/[=≈]\s*[\d.,]+\s*[A-Za-zΩ%가-힣]*\s*([=≈]\s*◯◯)/, '$1').replace(NUM, (t) => { const n = names.get(t.replaceAll(',', '')); return n && n.i !== p.i ? n.name : t; }) }));
}
export const twin = (a, b) => similar(a.cue.replace(/◯◯/g, ' '), b.cue.replace(/◯◯/g, ' ')) >= 0.6; // 앞뒤 말이 비슷해 답을 서로 바꿔도 말이 되는 빈칸
export const unitOf = (key) => key.replace(NUM, '').replace(/\s/g, '');
export function numberFoils(key, n, r, lv = 1, tail = '') { // 단위는 두고 숫자만 바꾼 값
  const raw = key.match(NUM)[0], v = Number(raw.replaceAll(',', '')), dot = (raw.split('.')[1] ?? '').length, unit = key.slice(key.indexOf(raw) + raw.length).trim();
  const comma = raw.includes(','), whole = !dot && (WHOLE.test(unit || tail) || CODE.test(key) || v >= 10), out = new Map([[v, key]]);
  const show = (x) => { const d = whole ? 0 : Math.max(dot, x % 1 ? 1 : 0), t = x.toFixed(d); return key.replace(raw, comma || (x >= 1000 && whole) ? Number(t).toLocaleString('en-US') : t); };
  const muls = lv > 1 ? [...r.shuffle([0.8, 1.2, 1.25, 0.75, 0.9, 1.1]), ...r.shuffle([1.5, 0.5, 2, 0.6, 3])] : r.shuffle([0.5, 2, 1.5, 0.6, 3, 0.75, 1.25, 1.2, 0.8, 2.5, 4, 5]); // 둘째 스테이지부터는 가까운 값을 먼저 낸다
  for (const m of muls) {
    if (out.size > n) break;
    let x = v * m; if (whole) x = v >= 100 ? Math.round(x / 10) * 10 : v >= 20 ? Math.round(x / 5) * 5 : Math.round(x); else x = Number(x.toFixed(Math.max(dot, 1)));
    if (x <= 0 || (unit.startsWith('%') && x > 100) || (/^(도|°)/.test(unit) && x > 360) || [...out.keys()].some((k) => Math.abs(k - x) < v * 0.04) || out.has(x)) continue;
    out.set(x, show(x));
  }
  return [...out.values()].filter((t) => t !== key);
}
export const MADE = ['기출 변형', '신유형']; // 회차가 없는 문제의 출처. 빌드할 때 번호로 줄이고 index가 되돌린다
export function index(items, clip = {}) { // clip: 개념마다 보여 줄 작업 영상. 문제은행을 한 번 훑어 찾아보기를 만든다
  const byId = new Map(), terms = [], byConcept = new Map();
  items = items.map((q) => (typeof q.y === 'number' ? { ...q, y: [MADE[q.y]] } : q));
  for (const q of items) {
    const p = hush(q, parts(q)); byId.set(q.id, { ...q, parts: p });
    (byConcept.get(q.c) ?? byConcept.set(q.c, []).get(q.c)).push(q.id);
    for (const x of p) if (x.term) terms.push({ t: x.key, c: q.c, z: q.c.split('.')[0], id: q.id, i: x.i });
  }
  return { items: [...byId.values()], byId, terms, byConcept, clip };
}
// 빈칸에 넣을 수 있는 틀린 말. 정답과 같은 종류로 문제은행에 적어 둔 것(d는 빈칸마다, w는 목록 문제마다)만 쓰고, 이 문제의 다른 답이 되는 말은 뺀다
export function pool(q, p) {
  const k = norm(p.key), same = (t, x) => { const a = norm(t), b = norm(x.key ?? ''); return a === norm(x.text) || (!!b && (a === b || (Math.min(a.length, b.length) > 2 && (a.includes(b) || b.includes(a))))); };
  return ((p.cued ? q.d?.[p.i] : q.w) ?? []).filter((t) => norm(t) !== k && !q.parts.some((x) => x.i !== p.i && same(t, x) && !(p.cued && x.cued && x.key && !twin(x, p))));
}
// 빈칸 하나에 넣을 틀린 보기
export function foils(bank, q, p, n, r, lv = 1) {
  if (p.num) { const tail = p.raw.slice(p.raw.indexOf(']') + 1).trim(), kin = lv > 1 ? r.shuffle([...new Set(q.parts.filter((x) => x.i !== p.i && x.num && !twin(x, p) && unitOf(x.key) === unitOf(p.key) && x.key !== p.key).map((x) => x.key))]).slice(0, 1) : []; return [...new Set([...kin, ...numberFoils(p.key, n, r, lv, tail)])].slice(0, n); } // 같은 문제의 다른 숫자는 좋은 함정이다
  const l = pool(q, p), h = p.cued || lv < 2 ? l.length : Math.ceil(l.length / 2);
  return [...r.shuffle(l.slice(0, h)), ...r.shuffle(l.slice(h))].slice(0, n);
}
export const near = (w, lv = 1) => (lv > 1 ? w.slice(0, Math.max(4, Math.ceil(w.length / 2))) : w); // 가짜 답은 헷갈리는 것이 앞에 있다. 둘째 스테이지부터는 앞쪽만 쓴다
export const canBlank = (q, p) => !!p.key && p.key.length <= 24 && (p.num || (pool(q, p).length >= 2 && (!p.cued || p.term)));
