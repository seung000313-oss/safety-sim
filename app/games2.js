// 찾고 잇고 쓰는 놀이 여섯 가지
import { $, $$, esc, icon, anim, keyed } from './ui.js';
import { VIEW } from './games1.js';
import { essay } from '../core/games.js';
export { VIEW };

VIEW.wire = (host, x, c) => { // 왼쪽 단자에서 오른쪽 단자로 전선을 끈다
  const n = x.left.length, to = Array(n).fill(null), C = ['#c9503f', '#2f7f9a', '#6d8f3c', '#8a63b8']; let from = null, drag = null, busy = false, picked = null;
  host.innerHTML = `<div class="g-wire"><svg class="wires" aria-hidden="true"></svg><div class="colm">${x.left.map((t, i) => `<button class="term l" data-l="${i}" style="--c:${C[i]}"><span>${esc(t)}</span><i></i></button>`).join('')}</div><div class="colm">${x.right.map((o, i) => `<button class="term r" data-r="${i}"><i></i><span>${esc(o.t)}</span></button>`).join('')}</div><button class="btn pri power" disabled>${icon('ok')}전원 올리기</button></div>`;
  const G = host.firstElementChild, sv = $('.wires', host), btn = $('.power', host), pin = (e) => { const r = $('i', e).getBoundingClientRect(), g = G.getBoundingClientRect(); return [r.left + r.width / 2 - g.left, r.top + r.height / 2 - g.top]; };
  const curve = ([a, b], [p, q]) => { const m = Math.max(30, (p - a) * 0.55); return `M${a} ${b}C${a + m} ${b + 18} ${p - m} ${q + 18} ${p} ${q}`; };
  const draw = () => { sv.setAttribute('viewBox', `0 0 ${G.clientWidth} ${G.clientHeight}`); const L = $$('.l', host), R = $$('.r', host); let o = ''; to.forEach((r, i) => { if (r !== null) { const d = curve(pin(L[i]), pin(R[r])); o += `<path d="${d}" stroke="#22303a" stroke-width="9"/><path d="${d}" stroke="${C[i]}" stroke-width="5.500" class="${busy ? (x.right[r].i === i ? 'flow' : 'cut') : ''}"/>`; } }); if (drag) o += `<path d="${curve(pin(L[from]), drag)}" stroke="${C[from]}" stroke-width="5.500" opacity=".7"/>`; sv.innerHTML = o; L.forEach((e, i) => e.classList.toggle('sel', picked === i)); btn.disabled = to.some((r) => r === null) || busy; };
  const join = (l, r) => { if (busy) return; to.forEach((v, i) => { if (v === r) to[i] = null; }); to[l] = r; picked = null; c.sfx('tap'); draw(); };
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.r');
  G.addEventListener('pointerdown', (e) => { const l = e.target.closest('.l'); if (l && !busy) { from = Number(l.dataset.l); drag = null; } });
  const mv = (e) => { if (from === null || busy) return; const g = G.getBoundingClientRect(); drag = [e.clientX - g.left, e.clientY - g.top]; draw(); }; G.addEventListener('pointermove', mv);
  G.addEventListener('pointerup', (e) => { if (from !== null && drag) { const r = under(e); if (r) join(from, Number(r.dataset.r)); } from = null; drag = null; draw(); }); G.addEventListener('pointercancel', () => { from = drag = null; draw(); });
  G.addEventListener('click', (e) => { const l = e.target.closest('.l'), r = e.target.closest('.r'); if (busy) return; if (l) { picked = Number(l.dataset.l); to[picked] = null; draw(); } else if (r && picked !== null) join(picked, Number(r.dataset.r)); });
  const end = async () => { if (busy) return; busy = true; timer.stop(); draw(); const good = to.every((r, i) => x.right[r]?.i === i); $$('.r', host).forEach((e, r) => e.classList.add(to[x.right[r].i] === r ? 'ok' : 'no')); if (good) { sv.classList.add('live'); c.blink(); } else $$('.r.no', host).forEach((e) => c.dust(e, 'spark', 8)); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(to.map((v) => v ?? -1)); };
  const timer = c.bar(x.sec + c.read, end); btn.addEventListener('click', end); c.resize(draw); draw();
};

VIEW.letters = (host, x, c) => { // 글자판을 명판에 순서대로 끼운다
  const slot = []; let busy = false;
  host.innerHTML = `<div class="g-letters">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="plate">${[...x.key].map((_, i) => `<button class="slot" data-s="${i}" aria-label="${i + 1}번째 칸">${i ? '' : `<small>${x.hint}</small>`}</button>`).join('')}</div><div class="tiles">${x.tiles.map((t, i) => `<button class="tile" data-t="${i}">${esc(t)}</button>`).join('')}</div><button class="btn pri fixit" disabled>확정</button></div>`;
  const S = $$('.slot', host), T = $$('.tile', host), draw = () => { S.forEach((s, i) => { s.innerHTML = slot[i] === undefined ? (i ? '' : `<small>${x.hint}</small>`) : esc(x.tiles[slot[i]]); s.classList.toggle('full', slot[i] !== undefined); }); T.forEach((t, i) => { t.disabled = slot.includes(i); }); $('.fixit', host).disabled = busy || ![...x.key].every((_, k) => slot[k] !== undefined); };
  const end = async () => { if (busy) return; busy = true; timer.stop(); const w = [...x.key].map((_, i) => x.tiles[slot[i]] ?? '').join(''), good = w === x.key; S.forEach((s, i) => s.classList.add(x.tiles[slot[i]] === x.key[i] ? 'ok' : 'no')); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done(w); };
  host.addEventListener('click', (e) => { if (busy) return; const t = e.target.closest('.tile'), s = e.target.closest('.slot'); if (t) { let i = 0; while (slot[i] !== undefined) i++; if (i >= x.key.length) return; slot[i] = Number(t.dataset.t); c.sfx('thud'); draw(); c.dust(S[i], 'dust', 5); anim(S[i], [{ transform: 'scale(1.250)' }, { transform: 'none' }], 160); if ([...x.key].every((_, k) => slot[k] !== undefined)) { if ([...x.key].every((ch, k) => x.tiles[slot[k]] === ch)) end(); else { c.sfx('miss'); anim($('.plate', host), [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 220); $('.plate', host).classList.add('bad'); } } } else if (s && slot[s.dataset.s] !== undefined) { slot[s.dataset.s] = undefined; $('.plate', host).classList.remove('bad'); c.sfx('tick'); draw(); } });
  const timer = c.bar(x.sec + c.read, end); $('.fixit', host).addEventListener('click', end); draw();
};

const sound = (t) => [...t].map((c) => (c === ' ' ? '<i class="gap"></i>' : `<b>${esc(c)}</b>`)).join('');
VIEW.radio = (host, x, c) => { // 첫소리만 들리는 무전을 듣고 말을 완성한다
  let busy = false; host.innerHTML = `<form class="g-radio">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="wave" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="animation-delay:${-(i * 37 % 11) / 10}s"></i>`).join('')}</div><p class="cho">${sound(x.cho)}</p><div class="say"><input id="say" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" aria-label="답"><button class="btn pri">송신</button></div></form>`;
  const f = $('form', host), inp = $('input', host);
  const end = async () => { if (busy) return; busy = true; timer.stop(); inp.readOnly = true; const good = inp.value.replace(/[^가-힣]/g, '') === x.key.replace(/[^가-힣]/g, ''); f.classList.add(good ? 'ok' : 'no'); if (!good) $('.cho', host).innerHTML = sound(x.key); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(inp.value); };
  f.addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) end(); }); const timer = c.bar(x.sec + c.read, end); if (matchMedia('(hover: hover)').matches) inp.focus();
};

VIEW.flash = (host, x, c) => { // 어두운 게시판을 비춰 가짜 하나를 찾는다
  let sel = -1, busy = false; host.innerHTML = `<div class="g-flash"><div class="board">${x.items.map((o, i) => `<button class="memo" data-i="${i}" style="--r:${[-2, 1.5, -1, 2, -1.5][i % 5]}deg">${esc(o.t)}</button>`).join('')}<div class="dark"></div></div><button class="btn pri tell" disabled>가짜로 신고</button></div>`;
  const b = $('.board', host), d = $('.dark', host), M = $$('.memo', host), btn = $('.tell', host), light = (px, py) => { d.style.setProperty('--x', px + 'px'); d.style.setProperty('--y', py + 'px'); }, at = (e) => { const r = b.getBoundingClientRect(); light(e.clientX - r.left, e.clientY - r.top); };
  light(60, 40); b.addEventListener('pointermove', at); b.addEventListener('pointerdown', at); b.addEventListener('focusin', (e) => { const m = e.target.closest('.memo'); if (m) light(m.offsetLeft + m.offsetWidth / 2, m.offsetTop + m.offsetHeight / 2); });
  b.addEventListener('click', (e) => { const m = e.target.closest('.memo'); if (!m || busy) return; sel = Number(m.dataset.i); M.forEach((k, i) => k.setAttribute('aria-pressed', i === sel)); btn.disabled = false; c.sfx('tap'); });
  const end = async () => { if (busy) return; busy = true; timer.stop(); d.classList.add('off'); c.sfx('turn'); c.blink('#fff3b8'); const good = x.items[sel] && !x.items[sel].ok; M.forEach((m, i) => { if (!x.items[i].ok) m.classList.add('no'); }); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(sel); };
  const timer = c.bar(x.sec + c.read, end); btn.addEventListener('click', end);
};

VIEW.recall = (host, x, c) => { // 네 장을 외운 뒤 사라진 한 장을 찾는다
  let busy = true, timer; host.innerHTML = `<div class="g-recall"><div class="quad">${x.show.map((t) => `<div class="pic"><span>${esc(t)}</span></div>`).join('')}</div><div class="opts"></div><button class="btn known">외웠습니다</button></div>`;
  const pics = $$('.pic', host), opts = $('.opts', host);
  const hide = async () => { const known = $('.known', host); if (!known) return; timer.stop(); known.remove(); await anim($('.quad', host), [{ transform: 'none' }, { transform: 'rotateX(90deg)' }], 220, { fill: 'none' }); if (c.dead) return; pics[x.hole].classList.add('hole'); pics[x.hole].innerHTML = '<span>?</span>'; c.sfx('shutter'); c.blink(); await anim($('.quad', host), [{ transform: 'rotateX(90deg)' }, { transform: 'none' }], 220, { fill: 'none' }); if (c.dead) return; opts.innerHTML = x.opts.map((o, i) => `<button class="opt" data-k="${i}">${esc(o.t)}</button>`).join(''); busy = false; timer = c.bar(x.sec, () => pick(-1)); };
  const pick = async (k) => { if (busy) return; busy = true; timer.stop(); const good = x.opts[k]?.ok, O = $$('.opt', host); O[x.opts.findIndex((o) => o.ok)].classList.add('ok'); if (!good && k >= 0) O[k].classList.add('no'); pics[x.hole].innerHTML = `<span>${esc(x.show[x.hole])}</span>`; pics[x.hole].classList.remove('hole'); pics[x.hole].classList.add('ok'); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done(k); };
  opts.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b) pick(Number(b.dataset.k)); }); $('.known', host).addEventListener('click', () => hide()); timer = c.bar(x.look + c.read, hide);
};

VIEW.essay = (host, x, c) => { // 답안지에 직접 쓰고, 채점 결과는 스스로 고칠 수 있다
  let fix = null; const q = c.q; host.innerHTML = `<form class="g-essay"><div class="sheet">${Array.from({ length: x.lines }, (_, i) => `<label><b>${i + 1}</b><input data-i="${i}" autocomplete="off" spellcheck="false" maxlength="120" aria-label="${i + 1}번 답" value="${esc(c.draft[i] ?? '')}"></label>`).join('')}</div><button class="btn pri">채점</button></form>`;
  const f = $('form', host), ins = $$('input', host); f.addEventListener('input', () => c.keep(ins.map((i) => i.value)));
  f.addEventListener('submit', (e) => {
    e.preventDefault(); if (fix) return c.done({ fix });
    const m = essay(x, ins.map((i) => i.value), q).marks; fix = m.map((v) => v >= 0); f.classList.add('marked'); ins.forEach((i) => { i.readOnly = true; i.blur(); });
    $$('label', f).forEach((l, i) => { l.outerHTML = `<div class="line"><b>${i + 1}</b><span>${esc(ins[i].value) || '빈칸'}</span><button type="button" class="mk" data-i="${i}" aria-pressed="${fix[i]}" aria-label="${i + 1}번 채점"></button></div>`; });
    const paint = () => $$('.mk', f).forEach((b, i) => { b.setAttribute('aria-pressed', fix[i]); b.innerHTML = icon(fix[i] ? 'ok' : 'no'); }); paint(); $('.sheet', f).insertAdjacentHTML('beforeend', `<ul class="model">${q.a.map((t) => `<li>${keyed(t)}</li>`).join('')}</ul>`); $('.sheet', f).addEventListener('click', (ev) => { const b = ev.target.closest('.mk'); if (b) { fix[b.dataset.i] = !fix[b.dataset.i]; paint(); } });
    const n = fix.filter(Boolean).length; c.sfx(n >= x.lines * 0.6 ? 'good' : 'miss'); c.face(n >= x.lines * 0.6 ? 'happy' : 'hurt'); $('.btn', f).textContent = '확정'; c.scroll();
  });
};
