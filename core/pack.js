// 진행 상황을 짧은 글자로 줄인다. 문제 기록은 문제은행의 순서로 적고, 압축은 app에서 한다
const marks = (bank) => { let h = 7; return bank.items.map((q) => { for (const c of q.id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h.toString(36); }); }, mark = (bank) => marks(bank).at(-1);
export function pack(bank, S) {
  const at = new Map(bank.items.map((q, i) => [q.id, i])), l = Object.entries(S.log).map(([id, x]) => [at.get(id), ...x]).sort((a, b) => a[0] - b[0]), num = (id) => at.get(id); let was = -1;
  const log = l.map(([i, n, ok, t, y]) => { const d = i - was; was = i; return `${d === 1 ? '' : d.toString(36)},${(S.tick - t).toString(36)}${n === 1 && ok === (y ? 1 : 0) ? '' : `,${n.toString(36)},${ok.toString(36)}`}${y ? '' : '!'}`; }).join(';');
  const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)), run = S.run && { ...S.run, log: S.run.log.map((x) => [num(x.id), x.g, x.s]), avoid: S.run.avoid?.map(num) };
  return JSON.stringify({ p: 1, k: mark(bank), t: S.tick, d: S.day, c: S.clears, b: S.best, m: S.mate, e: S.team, s: S.star, o: S.set, n: keep(S.bond), bv: S.bv, r: keep(S.read), y: S.tale, g: S.note.join(' '), z: Object.fromEntries(Object.entries(S.last).map(([k, v]) => [k, v.map(num)])), l: log, u: run, f: S.draft });
}
export function unpack(bank, text) { // 뒤에 문제가 늘어난 것은 괜찮고, 앞 순서가 바뀌었으면 번호가 어긋나므로 문제 기록만 버린다. 결과는 clean을 거친다
  const a = JSON.parse(text); if (a?.v === 1) return a; if (a?.p !== 1) throw Error('기록이 아님');
  const same = marks(bank).includes(a.k), id = (i) => bank.items[i]?.id, log = {}; let at = -1;
  if (same) for (const w of a.l ? a.l.split(';') : []) { const bad = w.endsWith('!'), [d, t, n, ok] = (bad ? w.slice(0, -1) : w).split(','); at += d === '' ? 1 : parseInt(d, 36); if (id(at)) log[id(at)] = [n ? parseInt(n, 36) : 1, ok ? parseInt(ok, 36) : bad ? 0 : 1, a.t - parseInt(t, 36), !bad]; }
  const run = same && a.u ? { ...a.u, log: a.u.log.map(([i, g, s]) => ({ id: id(i), g, s })), ...(a.u.avoid ? { avoid: a.u.avoid.map(id) } : {}) } : null; if (run && !run.avoid) delete run.avoid;
  return { v: 1, tick: a.t, day: a.d, clears: a.c, best: a.b, mate: a.m, team: a.e, star: a.s, set: a.o, bond: a.n, bv: a.bv, read: a.r, tale: a.y, note: a.g ? a.g.split(' ') : [], last: same ? Object.fromEntries(Object.entries(a.z ?? {}).map(([k, v]) => [k, v.map(id)])) : {}, log, run, draft: a.f };
}
