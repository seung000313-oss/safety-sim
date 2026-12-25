// 찾고 잇고 쓰는 놀이 여섯 가지
import { $, $$, esc, icon, anim, keyed, PACE } from './ui.js';
import { VIEW } from './games1.js';
import { essay } from '../core/games.js';
import { fly } from './sets.js';
export { VIEW };

VIEW.wire = (host, x, c) => { // 왼쪽 단자에서 오른쪽 단자로 전선을 끈다
  const n = x.left.length, to = Array(n).fill(null), C = ['#c9503f', '#2f7f9a', '#6d8f3c', '#8a63b8']; let from = null, drag = null, busy = false, picked = null, lit = 0;
  host.innerHTML = `<div class="g-wire"><svg class="wires" aria-hidden="true"></svg><div class="colm">${x.left.map((t, i) => `<button class="term l" data-l="${i}" style="--c:${C[i]}"><span>${esc(t)}</span><i></i></button>`).join('')}</div><div class="colm">${x.right.map((o, i) => `<button class="term r" data-r="${i}"><i></i><span>${esc(o.t)}</span></button>`).join('')}</div><button class="btn pri power" disabled>${icon('ok')}전원 올리기</button></div>`;
  const G = host.firstElementChild, sv = $('.wires', host), btn = $('.power', host), pin = (e) => { const r = $('i', e).getBoundingClientRect(), g = G.getBoundingClientRect(); return [r.left + r.width / 2 - g.left, r.top + r.height / 2 - g.top]; };
  const curve = ([a, b], [p, q]) => { const m = Math.max(30, (p - a) * 0.55); return `M${a} ${b}C${a + m} ${b + 18} ${p - m} ${q + 18} ${p} ${q}`; };
  const draw = () => { sv.setAttribute('viewBox', `0 0 ${G.clientWidth} ${G.clientHeight}`); const L = $$('.l', host), R = $$('.r', host); let o = ''; to.forEach((r, i) => { if (r !== null) { const d = curve(pin(L[i]), pin(R[r])); o += `<path d="${d}" stroke="#22303a" stroke-width="9"/><path d="${d}" stroke="${C[i]}" stroke-width="5.500" class="${busy ? (x.right[r].i !== i ? 'cut' : i < lit ? 'flow' : '') : ''}"/>`; } }); if (drag) o += `<path d="${curve(pin(L[from]), drag)}" stroke="${C[from]}" stroke-width="5.500" opacity=".7"/>`; sv.innerHTML = o; L.forEach((e, i) => e.classList.toggle('sel', picked === i)); btn.disabled = to.some((r) => r === null) || busy; };
  const join = (l, r) => { if (busy) return; to.forEach((v, i) => { if (v === r) to[i] = null; }); to[l] = r; picked = null; c.sfx('click'); draw(); c.dust($('i', $$('.r', host)[r]), 'spark', 5); };
  const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.r');
  G.addEventListener('pointerdown', (e) => { const l = e.target.closest('.l'); if (l && !busy) { from = Number(l.dataset.l); drag = null; } });
  const mv = (e) => { if (from === null || busy) return; const g = G.getBoundingClientRect(); drag = [e.clientX - g.left, e.clientY - g.top]; draw(); }; G.addEventListener('pointermove', mv);
  G.addEventListener('pointerup', (e) => { if (from !== null && drag) { const r = under(e); if (r) join(from, Number(r.dataset.r)); } from = null; drag = null; draw(); }); G.addEventListener('pointercancel', () => { from = drag = null; draw(); });
  G.addEventListener('click', (e) => { const l = e.target.closest('.l'), r = e.target.closest('.r'); if (busy) return; if (l) { picked = Number(l.dataset.l); to[picked] = null; draw(); } else if (r && picked !== null) join(picked, Number(r.dataset.r)); });
  const end = async () => { if (busy) return; busy = true; timer.stop(); draw(); const good = to.every((r, i) => x.right[r]?.i === i); c.sfx('crack'); G.classList.add('on'); for (let i = 0; i < n; i++) { await c.wait(0.16); if (c.dead) return; lit = i + 1; draw(); const e = $$('.r', host)[to[i]], ok = x.right[to[i]]?.i === i; if (!e) continue; e.classList.add(ok ? 'lamp' : 'dead'); c.sfx(ok ? 'tick' : 'miss'); if (!ok) c.dust($('i', e), 'spark', 8); } await c.wait(0.12); if (c.dead) return; if (good) G.classList.add('lit'); $$('.r', host).forEach((e, r) => e.classList.add(to[x.right[r].i] === r ? 'ok' : 'no')); if (good) { sv.classList.add('live'); c.blink('#fff3b8'); }  c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(to.map((v) => v ?? -1)); };
  const timer = c.bar(x.sec + c.read, end); btn.addEventListener('click', end); c.resize(draw); draw();
};

VIEW.letters = (host, x, c) => { // 글자판을 명판에 순서대로 끼운다
  const slot = []; let busy = false;
  host.innerHTML = `<div class="g-letters">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="plate">${[...x.key].map((_, i) => `<button class="slot" data-s="${i}" aria-label="${i + 1}번째 칸">${i ? '' : `<small>${x.hint}</small>`}</button>`).join('')}</div><div class="tiles">${x.tiles.map((t, i) => `<button class="tile" data-t="${i}">${esc(t)}</button>`).join('')}</div><button class="btn pri fixit" disabled>확정</button></div>`;
  const S = $$('.slot', host), T = $$('.tile', host), draw = () => { S.forEach((s, i) => { s.innerHTML = slot[i] === undefined ? (i ? '' : `<small>${x.hint}</small>`) : esc(x.tiles[slot[i]]); s.classList.toggle('full', slot[i] !== undefined); }); T.forEach((t, i) => { t.disabled = slot.includes(i); }); $('.fixit', host).disabled = busy || ![...x.key].every((_, k) => slot[k] !== undefined); };
  const end = async () => { if (busy) return; busy = true; timer.stop(); const w = [...x.key].map((_, i) => x.tiles[slot[i]] ?? '').join(''), good = w === x.key; await c.wait(0.2); if (c.dead) return; const P = $('.plate', host); if (good) { P.classList.add('fixed'); c.sfx('boom'); c.quake(); await anim(P, [{ transform: 'scale(1.22) translateY(-14px)' }, { transform: 'none' }], 150, { easing: 'ease-in', fill: 'none' }); if (c.dead) return; } S.forEach((s, i) => s.classList.add(x.tiles[slot[i]] === x.key[i] ? 'ok' : 'no')); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done(w); };
  host.addEventListener('click', (e) => { if (busy) return; const t = e.target.closest('.tile'), s = e.target.closest('.slot'); if (t) { let i = 0; while (slot[i] !== undefined) i++; if (i >= x.key.length) return; slot[i] = Number(t.dataset.t); c.sfx('tap'); draw(); S[i].innerHTML = `<span>${S[i].innerHTML}</span>`; fly(t, S[i]).then(() => { if (c.dead) return; c.sfx('thud'); c.dust(S[i], 'dust', 5); anim(S[i], [{ transform: 'scale(1.250)' }, { transform: 'none' }], 120); }); if ([...x.key].every((_, k) => slot[k] !== undefined)) { if ([...x.key].every((ch, k) => x.tiles[slot[k]] === ch)) end(); else { c.sfx('miss'); anim($('.plate', host), [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 220); $('.plate', host).classList.add('bad'); } } } else if (s && slot[s.dataset.s] !== undefined) { slot[s.dataset.s] = undefined; $('.plate', host).classList.remove('bad'); c.sfx('tick'); draw(); } });
  const timer = c.bar(x.sec + c.read, end); $('.fixit', host).addEventListener('click', end); draw();
};

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], head = (ch) => { const n = (ch ?? '').charCodeAt(0) - 44032; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : ch; };
VIEW.radio = (host, x, c) => { // 첫소리만 들리는 무전을 듣고 말을 완성한다. 쓰는 대로 칸이 채워지고 첫소리가 맞는지 보인다
  let busy = false; const at = [...x.cho].map((k, i) => (k === ' ' ? -1 : [...x.cho].slice(0, i).filter((v) => v !== ' ').length)), key = [...x.key].filter((k) => k !== ' ');
  host.innerHTML = `<form class="g-radio" style="--len:${x.cho.length * 1.3}">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="set"><i class="ant"></i><div class="scr"><div class="wave" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="animation-delay:${-(i * 37 % 11) / 10}s"></i>`).join('')}</div><p class="cho"></p></div><div class="grill" aria-hidden="true"><i class="led"></i><b></b><i class="knob"></i></div></div><div class="say"><input id="say" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" aria-label="답"><button class="btn pri">송신</button></div></form>`;
  const f = $('form', host), inp = $('input', host); let last = 0;
  const draw = (all) => { const v = [...(all ?? inp.value)].filter((k) => k !== ' '); $('.cho', host).innerHTML = [...x.cho].map((k, i) => { if (k === ' ') return '<i class="gap"></i>'; const ch = v[at[i]]; return `<b class="${ch === undefined ? '' : head(ch) === k ? 'in' : 'off'}">${esc(ch ?? k)}</b>`; }).join(''); f.style.setProperty('--turn', v.length * 32 + 'deg'); return v.length; };
  inp.addEventListener('input', () => { const n = draw(); if (n !== last) c.sfx('tick'); last = n; });
  const end = async () => { if (busy) return; busy = true; timer.stop(); inp.readOnly = true; f.classList.add('send'); c.sfx('crack'); await c.wait(0.3); if (c.dead) return; const good = inp.value.replace(/[^가-힣]/g, '') === x.key.replace(/[^가-힣]/g, ''); f.classList.add(good ? 'ok' : 'no'); if (!good) draw(key.join('')); if (good) c.sfx('high'); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(inp.value); };
  f.addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) end(); }); const timer = c.bar(x.sec + c.read, end); draw(); if (matchMedia('(hover: hover)').matches) inp.focus();
};

VIEW.flash = (host, x, c) => { // 어두운 게시판을 비춰 가짜 하나를 찾는다
  let sel = -1, busy = false; host.innerHTML = `<div class="g-flash"><div class="board">${x.items.map((o, i) => `<button class="memo" data-i="${i}" style="--r:${[-2, 1.5, -1, 2, -1.5][i % 5]}deg">${esc(o.t)}</button>`).join('')}<div class="dark"></div></div><button class="btn pri tell" disabled>가짜로 신고</button></div>`;
  const b = $('.board', host), d = $('.dark', host), M = $$('.memo', host), btn = $('.tell', host), pos = [60, 40], want = [60, 40], light = (px, py) => { want[0] = px; want[1] = py; if (c.calm) aim(1); }, aim = (k) => { pos[0] += (want[0] - pos[0]) * k; pos[1] += (want[1] - pos[1]) * k; d.style.setProperty('--x', pos[0].toFixed(1) + 'px'); d.style.setProperty('--y', pos[1].toFixed(1) + 'px'); }, at = (e) => { const r = b.getBoundingClientRect(); light(e.clientX - r.left, e.clientY - r.top); };
  aim(1); c.loop((dt) => { if (!busy) aim(Math.min(1, dt * 16)); }); b.addEventListener('pointermove', at); b.addEventListener('pointerdown', at); b.addEventListener('focusin', (e) => { const m = e.target.closest('.memo'); if (m) light(m.offsetLeft + m.offsetWidth / 2, m.offsetTop + m.offsetHeight / 2); });
  b.addEventListener('click', (e) => { const m = e.target.closest('.memo'); if (!m || busy) return; sel = Number(m.dataset.i); M.forEach((k, i) => k.setAttribute('aria-pressed', i === sel)); btn.disabled = false; c.sfx('tap'); });
  const end = async () => { if (busy) return; busy = true; timer.stop(); d.classList.add('off'); c.sfx('turn'); c.blink('#fff3b8'); const good = x.items[sel] && !x.items[sel].ok; M.forEach((m, i) => { if (!x.items[i].ok) { m.classList.add('no'); anim(m, [{ transform: 'rotate(var(--r))' }, { transform: 'rotate(14deg)', transformOrigin: '6px 6px' }, { transform: 'rotate(9deg)', transformOrigin: '6px 6px' }], 420); } }); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1); c.done(sel); };
  const timer = c.bar(x.sec + c.read, end); btn.addEventListener('click', end);
};

VIEW.recall = (host, x, c) => { // 네 장을 외운 뒤 사라진 한 장을 찾는다
  let busy = true, timer; host.innerHTML = `<div class="g-recall"><div class="quad">${x.show.map((t, i) => `<div class="pic"><b>${i + 1}</b><span>${esc(t)}</span></div>`).join('')}</div><div class="picks"></div><button class="btn known">외웠습니다</button></div>`;
  const pics = $$('.pic', host), opts = $('.picks', host), flip = async (p, body, cls, ms = 130) => { c.sfx('shutter'); await anim(p, [{ transform: 'none' }, { transform: 'rotateY(90deg)' }], ms, { fill: 'none', easing: 'ease-in' }); p.className = 'pic ' + cls; p.innerHTML = body; await anim(p, [{ transform: 'rotateY(-90deg)' }, { transform: 'none' }], ms, { fill: 'none' }); }, open = (i) => `<b>${i + 1}</b><span>${esc(x.show[i])}</span>`; // 한 장씩 뒤집는다
  pics.forEach((p, i) => anim(p, [{ transform: 'translateY(-24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160 + i * 90));
  const hide = async () => {
    const known = $('.known', host); if (!known) return; timer.stop(); known.remove(); for (const p of pics) { flip(p, '', 'shut'); await c.wait(0.09); if (c.dead) return; } await c.wait(0.4); if (c.dead) return;
    for (const [i, p] of pics.entries()) if (i !== x.hole) { flip(p, open(i), ''); await c.wait(0.1); if (c.dead) return; } pics[x.hole].className = 'pic shut hole'; pics[x.hole].innerHTML = '<span>?</span>'; await c.wait(0.18); if (c.dead) return;
    opts.innerHTML = x.opts.map((o, i) => `<button class="opt" data-k="${i}">${esc(o.t)}</button>`).join(''); $$('.opt', opts).forEach((o, i) => anim(o, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 100 + i * 60)); busy = false; timer = c.bar(x.sec, () => pick(-1));
  };
  const pick = async (k) => { if (busy) return; busy = true; timer.stop(); const good = x.opts[k]?.ok, O = $$('.opt', host); O[x.opts.findIndex((o) => o.ok)].classList.add('ok'); if (!good && k >= 0) O[k].classList.add('no'); await flip(pics[x.hole], open(x.hole), 'ok'); if (c.dead) return; c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done(k); };
  opts.addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b) pick(Number(b.dataset.k)); }); $('.known', host).addEventListener('click', () => hide()); timer = c.bar(x.look + c.read, hide);
};

export const pen = (ok) => `<svg class="pen" viewBox="0 0 40 40" aria-hidden="true"><path pathLength="1" d="${ok ? 'M27 7C14 3 5 12 6 22s12 14 21 9 9-19-2-25' : 'M31 6C24 15 16 25 8 34'}"/></svg>`; // 빨간 펜 채점: 동그라미와 빗금
VIEW.essay = (host, x, c) => { // 답안지에 직접 쓰고, 채점 결과는 스스로 고칠 수 있다
  let fix = null; const q = c.q; host.innerHTML = `<form class="g-essay"><div class="sheet">${Array.from({ length: x.lines }, (_, i) => `<label><b>${i + 1}</b><input data-i="${i}" autocomplete="off" spellcheck="false" maxlength="120" aria-label="${i + 1}번 답" value="${esc(c.draft[i] ?? '')}"></label>`).join('')}</div><button class="btn pri">채점</button></form>`;
  const f = $('form', host), ins = $$('input', host); f.addEventListener('input', () => c.keep(ins.map((i) => i.value)));
  f.addEventListener('submit', (e) => {
    e.preventDefault(); if (fix) return c.done({ fix });
    const m = essay(x, ins.map((i) => i.value), q).marks; fix = m.map((v) => v >= 0); f.classList.add('marked'); ins.forEach((i) => { i.readOnly = true; i.blur(); });
    $$('label', f).forEach((l, i) => { l.outerHTML = `<div class="line"><b>${i + 1}</b><span>${esc(ins[i].value) || '빈칸'}</span><button type="button" class="mk" data-i="${i}" aria-pressed="${fix[i]}" aria-label="${i + 1}번 채점"></button></div>`; });
    const paint = (now) => $$('.mk', f).forEach((b, i) => { if (now !== undefined && now !== i) return; b.setAttribute('aria-pressed', fix[i]); b.innerHTML = pen(fix[i]); }); paint(); $$('.mk path', f).forEach((p, i) => { p.style.animationDelay = i * 0.16 / PACE + 's'; c.after(i * 0.16, () => c.sfx(fix[i] ? 'tick' : 'low')); }); $('.sheet', f).insertAdjacentHTML('beforeend', `<ul class="model">${q.a.map((t) => `<li>${keyed(t)}</li>`).join('')}</ul>`); $('.sheet', f).addEventListener('click', (ev) => { const b = ev.target.closest('.mk'); if (b) { fix[b.dataset.i] = !fix[b.dataset.i]; paint(Number(b.dataset.i)); c.sfx('tick'); } });
    const n = fix.filter(Boolean).length; c.sfx(n >= x.lines * 0.6 ? 'good' : 'miss'); c.face(n >= x.lines * 0.6 ? 'happy' : 'hurt'); $('.btn', f).textContent = '확정'; c.scroll();
  });
};
