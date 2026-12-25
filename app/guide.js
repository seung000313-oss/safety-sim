// 개념서 화면: 목차, 장, 항목, 인쇄본. 원고 해석과 찾기는 core/guide.js가 맡는다
import { $, $$, esc, keyed, icon, live, loop, toast, top } from './ui.js';
import { portrait } from './art.js';
import { film } from './clips.js';
import { model } from './book.js';
import { PARTS, parse, flat, findItem, related, search } from '../core/guide.js';
let book = null, media = {}, veil = false, off = null, dl; const ready = new Map();
export const stop = () => { off?.(); off = null; };
export const chapters = async () => { if (!book) { const [m, ...t] = await Promise.all(['media.json', ...PARTS.map((_, i) => `${i + 1}.txt`)].map(async (f) => { const r = await fetch(`data/guide/${f}`); if (!r.ok) throw Error(f); return r.text(); })); media = JSON.parse(m); book = t.flatMap(parse); } return book; };
const cell = (r, i, t, n, tag) => `<${tag}${n > 1 ? ` rowspan="${n}"` : ''}${tag === 'th' && i === 0 && r ? ' scope="row"' : ''}>${keyed(t).replaceAll(' / ', '<br>')}</${tag}>`;
function table(v) { // 첫 칸이 비면 윗줄과 같은 갈래라서 칸을 합친다
  const [h, ...rows] = v, span = (i) => { let n = 1; while (rows[i + n]?.[0] === '') n++; return n; };
  return `<div class="tw" tabindex="0" role="group" aria-label="${esc(h[0].replace(/[[\]]/g, '') || '표')}"><table class="c${h.length}"><thead><tr>${h.map((t) => `<th scope="col">${keyed(t)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr>${r.map((t, k) => (k ? cell(1, k, t, 1, 'td') : t === '' && i ? '' : cell(1, 0, t, span(i), 'th'))).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const SHOW = {
  p: (v) => `<p class="gp">${keyed(v)}</p>`, ul: (v) => `<ul class="gl">${v.map((t) => `<li>${keyed(t)}</li>`).join('')}</ul>`, ol: (v) => `<ol class="gl">${v.map((t) => `<li>${keyed(t)}</li>`).join('')}</ol>`, table,
  key: (v) => `<p class="gkey"><b>외우기</b>${keyed(v)}</p>`, mix: (v) => `<p class="gmix"><b>헷갈림</b>${keyed(v)}</p>`, law: (v) => `<p class="glaw">${esc(v)}</p>`,
};
const say = (D, v) => `<div class="gsay"><div class="gf">${portrait(v.who, { mood: 3, face: true, name: D.cast[v.who].name })}</div><div><p>${esc(v.scene)}</p><p class="bub"><b>${esc(D.cast[v.who].name)}</b>${esc(v.line)}</p></div></div>`;
const body = (D, it) => it.body.map((b) => (b.t === 'say' ? say(D, b.v) : SHOW[b.t](b.v))).join('');
const real = (k) => { const m = media[k]; return m ? `<figure class="real"><video src="media/${m.file}" poster="media/${m.poster}" controls loop muted playsinline preload="none" aria-label="${esc(m.title)}"></video><figcaption>${esc(m.title)}<small>${esc(m.by)} · ${esc(m.license)} · <a href="${esc(m.page)}" target="_blank" rel="noopener">출처</a></small></figcaption></figure>` : ''; };
const row = (S, it) => `<button class="row gi" data-go="guide:${it.id}"><span class="gno">${it.id.split('.')[1]}</span><b>${esc(it.name)}</b>${it.clip ? icon('clip') : ''}${S.note.includes(it.id) ? `${icon('ok', 'rd')}<span class="sr">읽음</span>` : ''}</button>`;

const pdfName = (id) => `산안기 실기 개념서 ${id === 'all' ? '전체' : id.startsWith('part-') ? `Part ${id[5]} ${PARTS[id[5] - 1]}` : `${id} ${book.find((c) => c.id === id).name}`}.pdf`;
const pdfLink = (id, label, cls = '') => { const t = `${icon('down')}${label}`, a = `class="btn ${cls}" aria-label="${esc(pdfName(id))} 내려받기"`; return globalThis.claude || navigator.standalone === true ? `<button ${a} data-act="pdf" data-id="${id}"${globalThis.claude ? ' hidden' : ''}>${t}</button>` : `<a ${a} href="pdf/${id}.pdf" download="${esc(pdfName(id))}">${t}</a>`; };
function shelf(S) {
  top('<h1>개념서</h1>'); const all = flat(book), last = findItem(book, S.note.at(-1)), next = last?.next && !S.note.includes(last.next.id) ? last.next : all.find((v) => !S.note.includes(v.id));
  return `<div class="find"><input id="gfind" type="search" placeholder="개념 찾기" aria-label="개념 찾기" autocomplete="off"><span>${S.note.length} / ${all.length}</span></div><div id="gfound"></div><div id="gshelf">${next ? `<button class="btn pri wide" data-go="guide:${next.id}">${icon('play')}${S.note.length ? '이어 읽기' : '처음부터'}: ${esc(next.name)}</button>` : ''}${pdfLink('all', '전체 PDF 내려받기', 'wide gall')}${PARTS.map((n, i) => `<section class="gpart"><div class="gph"><h2><small>Part ${i + 1}</small>${esc(n)}</h2>${book.filter((c) => c.id[0] === String(i + 1)).length > 1 ? pdfLink(`part-${i + 1}`, 'PDF', 'sm') : ''}</div>${book.filter((c) => c.id[0] === String(i + 1)).map((c) => `<button class="row" data-go="guide:${c.id}"><span class="gno">${c.id}</span><b>${esc(c.name)}</b><small>${c.items.filter((v) => S.note.includes(v.id)).length} / ${c.items.length}</small></button>`).join('')}</section>`).join('')}</div>`;
}
function chapter(S, c) {
  top(`<h1>개념서 ${c.id}</h1>`);
  return `<h2 class="gname">${esc(c.name)}</h2><p class="gintro">${esc(c.intro)}</p>${pdfLink(c.id, 'PDF 내려받기')}<nav class="glist" aria-label="항목">${c.items.map((it) => row(S, it)).join('')}</nav>`;
}
function item(D, S, f) {
  const { it, ch, prev, next } = f, qs = related(D.bank, it), con = D.zones.flatMap((z) => z.concepts), turn = (v, k, t) => (v ? `<button class="btn${k === 'next' ? ' pri' : ''}" data-act="turn" data-id="${v.id}"${k === 'next' ? ` data-done="${it.id}"` : ''} aria-label="${t}: ${esc(v.name)}">${k === 'prev' ? icon('left') : ''}${t}${k === 'next' ? icon('right') : ''}</button>` : k === 'next' ? `<button class="btn pri" data-act="turn" data-id="" data-done="${it.id}">다 읽음</button>` : '<span></span>');
  top(`<h1>${ch.id} <small>${ch.items.indexOf(it) + 1} / ${ch.items.length}</small></h1>`);
  return `<article class="gart${veil ? ' veil' : ''}"><h2>${esc(it.name)}</h2><p class="easy">${keyed(it.easy)}</p><button class="chipb" data-act="veil" aria-pressed="${veil}">${icon('veil')}핵심어 가리기</button>${real(it.clip)}${it.clip ? film(it.clip) : ''}${body(D, it)}</article>
  <section class="gq"><h3>${qs.length ? '관련 문제' : '문제 풀기'}</h3>${qs.map((q) => `<details class="qcard gqc"><summary><span class="qp">${esc(q.p)}</span>${icon('down')}</summary>${model(q)}</details>`).join('')}<div class="gdr">${it.concepts.map((c) => `<button class="btn sm" data-drill="${c}">${esc(con.find((v) => v.id === c).name)} 5문제</button>`).join('')}</div></section><nav class="gturn">${turn(prev, 'prev', '이전')}${turn(next, 'next', '다음')}</nav>`;
}
const hide = (r) => { for (const m of $$('.gart mark', r)) { m.classList.remove('on'); if (veil) { m.tabIndex = 0; m.setAttribute('role', 'button'); m.setAttribute('aria-label', '가린 핵심어'); } else for (const k of ['tabindex', 'role', 'aria-label']) m.removeAttribute(k); } };
export function open(app, D, S, v) {
  const f = v && findItem(book, v), c = book.find((x) => x.id === v); app.innerHTML = `<main class="page p-guide">${f ? item(D, S, f) : c ? chapter(S, c) : shelf(S)}</main>`;
  if (f) { hide(app); if (f.it.clip) film.play($('.film', app), { loop: (fn) => { off = loop(fn); } }); }
  if (!f && globalThis.claude) (dl ??= globalThis.claude.use('downloads')).then((d) => { if (d) for (const b of $$('[data-act=pdf]', app)) b.hidden = false; }).catch(() => {});
}
export function veiled(app) { veil = !veil; $('.gart', app).classList.toggle('veil', veil); $('[data-act=veil]', app).setAttribute('aria-pressed', veil); hide(app); }
export function peek(m) { if (!veil) return; const on = m.classList.toggle('on'); if (on) { m.removeAttribute('aria-label'); live(m.textContent); } else m.setAttribute('aria-label', '가린 핵심어'); }
export function find(S, w) { const l = search(book, w); return w.trim().length < 2 ? '' : l.length ? l.map((it) => row(S, it)).join('') : '<p class="cnt">없음</p>'; }
export async function pdf(b) { // 아티팩트는 저장 창, 아이폰 홈 화면 앱은 공유 창으로 넘긴다
  const id = b.dataset.id, name = pdfName(id); b.disabled = true;
  try {
    if (!ready.has(id)) { const r = await fetch(`pdf/${id}.pdf`); if (!r.ok) throw Error('pdf'); ready.set(id, new File([await r.blob()], name, { type: 'application/pdf' })); }
    const file = ready.get(id), d = globalThis.claude && await dl;
    if (d) { await d.save({ filename: name, data: file }); toast('PDF를 저장했습니다.'); } else await navigator.share({ files: [file] });
  } catch (e) { if (e.name === 'NotAllowedError') toast('PDF를 받았습니다. 한 번 더 누르면 저장 창이 열립니다.'); else if (e.name !== 'AbortError') toast('저장하지 않았습니다.'); }
  b.disabled = false;
}
export const print = (D, c) => `<header class="ph"><p>산안기 실기 개념서 · Part ${c.id[0]} ${esc(PARTS[c.id[0] - 1])}</p><h1>${c.id} ${esc(c.name)}</h1><p>${esc(c.intro)}</p><ol>${c.items.map((it) => `<li>${esc(it.name)}</li>`).join('')}</ol></header>${c.items.map((it, i) => `<article class="gart"><h2><span>${i + 1}</span>${esc(it.name)}</h2><p class="easy">${keyed(it.easy)}</p>${it.clip ? film(it.clip) : ''}${body(D, it)}</article>`).join('')}`; // PDF용. tools/pdf.mjs가 부른다
export const cover = (name, l) => `<section class="cover1"><h1>산안기 실기 개념서<br>${esc(name)}</h1><ul>${l.map((c) => `<li><b>${c.id}</b>${esc(c.name)}</li>`).join('')}</ul></section>`; // 묶음 PDF의 첫 쪽
