// 개념서 원고를 읽는다. 원고는 data/guide/*.txt이고 문법은 docs/GAME.md의 '개념서'에 있다
export const PARTS = ['산업재해 예방과 안전교육', '기계 안전', '전기·화학 안전', '건설 안전', '보호구와 안전보건표지', '위험성평가'];
const NOISE = /[[\]\s·,()]/g, cells = (l) => l.slice(1, l.endsWith('|') ? -1 : undefined).split('|').map((c) => c.trim());
export function parse(text) {
  const out = []; let ch = null, it = null, last = null;
  const push = (t, v) => { last = { t, v }; it.body.push(last); }, more = (t, v) => { if (last?.t === t) last.v.push(v); else push(t, [v]); };
  text.split('\n').forEach((raw, n) => {
    const l = raw.trim(), bad = (m) => { throw Error(`${n + 1}줄: ${m}`); };
    if (!l) { last = null; return; }
    if (l.startsWith('# ')) { const [id, name] = l.slice(2).split(' | '); if (!/^\d-\d+$/.test(id) || !name) bad('장 제목'); ch = { id, name, intro: '', items: [] }; out.push(ch); it = null; return; }
    if (!ch) bad('장이 없다');
    if (l.startsWith('> ')) { ch.intro = l.slice(2); return; }
    if (l.startsWith('## ')) { const [name, cs = '', clip = ''] = l.slice(3).split(' | '); it = { id: `${ch.id}.${ch.items.length + 1}`, name, concepts: cs.split(' ').filter(Boolean), clip: clip || null, easy: '', body: [] }; ch.items.push(it); last = null; return; }
    if (!it) bad('항목이 없다');
    if (l.startsWith('= ')) it.easy = l.slice(2);
    else if (l.startsWith('- ')) more('ul', l.slice(2));
    else if (/^\d+\. /.test(l)) more('ol', l.replace(/^\d+\. /, ''));
    else if (l[0] === '|') more('table', cells(l));
    else if (l.startsWith('! ')) push('key', l.slice(2));
    else if (l.startsWith('? ')) push('mix', l.slice(2));
    else if (l.startsWith('& ')) push('law', l.slice(2));
    else if (l[0] === '@') { const m = l.match(/^@(\w+) (.+?) \|\| (.+)$/); if (!m) bad('인물 줄'); push('say', { who: m[1], scene: m[2], line: m[3] }); }
    else push('p', l);
  });
  return out;
}
export const plain = (it) => [it.name, it.easy, ...it.body.flatMap((b) => (b.t === 'say' ? [b.v.scene, b.v.line] : b.t === 'table' ? b.v.flat() : [].concat(b.v)))].join('\n').replace(/[[\]]/g, '');
export const words = (it) => [...new Set(it.body.flatMap((b) => (typeof b.v === 'string' ? [b.v] : b.t === 'say' ? [] : b.v.flat())).flatMap((s) => [...s.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].replace(NOISE, ''))).filter((w) => w.length > 1))];
export const flat = (book) => book.flatMap((c) => c.items);
export function findItem(book, id) { const l = flat(book), i = l.findIndex((v) => v.id === id); return i < 0 ? null : { it: l[i], ch: book.find((c) => c.items.includes(l[i])), prev: l[i - 1] ?? null, next: l[i + 1] ?? null }; }
export function related(bank, it, max = 3) { // 항목의 핵심어가 많이 나오는 문제 순서. 겹친 글자가 네 자는 돼야 한다
  const w = words(it), seen = new Set();
  return it.concepts.flatMap((c) => bank.byConcept.get(c) ?? []).filter((id) => !seen.has(id) && seen.add(id)).map((id) => { const q = bank.byId.get(id), t = (q.p + q.a.join('')).replace(NOISE, ''); return { q, n: w.reduce((a, k) => a + (t.includes(k) ? Math.min(k.length, 5) : 0), 0) }; })
    .filter((v) => v.n >= 4).sort((a, b) => b.n - a.n || b.q.y.length - a.q.y.length).slice(0, max).map((v) => v.q);
}
export function search(book, text, max = 30) { const w = text.trim().replace(/\s/g, ''); return w.length < 2 ? [] : flat(book).map((it) => ({ it, at: it.name.replace(/\s/g, '').includes(w) ? 0 : plain(it).replace(/\s/g, '').includes(w) ? 1 : 2 })).filter((v) => v.at < 2).sort((a, b) => a.at - b.at).slice(0, max).map((v) => v.it); }
