// 읽고 판단하는 놀이: 허가서 심사, 잠금 다이얼, 사고 보고서, 배관 잇기. 시간제한이 없고 낸 횟수로 점수가 갈린다
import { $, $$, esc, icon, anim } from './ui.js';
import { VIEW } from './games2.js';
import { flow, SHAPE } from '../core/puzzles.js';
export { VIEW };

const shake = (e) => anim(e, [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 220, { fill: 'none' });
export { shake };

VIEW.permit = (host, x, c) => { // 허가서의 틀린 줄에 반려 표시를 한다
  const on = new Set(c.draft.map(Number).filter((i) => x.items[i])); let busy = false;
  host.innerHTML = `<div class="g-permit"><div class="form2"><p class="fh">작업 허가서</p>${x.items.map((o, i) => `<button class="ln" data-i="${i}" aria-pressed="false"><b>${i + 1}</b><span>${esc(o.t)}</span><i>반려</i></button>`).join('')}</div><button class="btn pri send" disabled>반려하기</button></div>`;
  const L = $$('.ln', host), btn = $('.send', host), draw = () => { L.forEach((l, i) => l.setAttribute('aria-pressed', on.has(i))); btn.disabled = busy || !on.size || on.size === x.items.length; btn.textContent = on.size ? `${on.size}줄 반려하기` : '반려하기'; };
  host.addEventListener('click', async (e) => {
    const l = e.target.closest('.ln'); if (busy) return;
    if (l) { const i = Number(l.dataset.i); if (on.has(i)) on.delete(i); else on.add(i); c.sfx('thud'); c.keep([...on]); return draw(); }
    if (!e.target.closest('.send') || btn.disabled) return; busy = true; draw(); c.sfx('boom'); c.quake(); const good = x.items.every((o, i) => on.has(i) !== o.ok); L.forEach((k, i) => k.classList.add(x.items[i].ok ? (on.has(i) ? 'no' : 'pass') : on.has(i) ? 'ok' : 'no')); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.1); c.done([...on]);
  }); draw();
};

VIEW.safe = (host, x, c) => { // 다이얼을 돌려 답을 맞춘다. 틀리면 맞은 개수만 알려 준다
  let tries = Math.min(x.tries, Math.max(1, Number(c.draft[0]) || 1)), busy = false; const v = x.dials.map((d, i) => Math.min(d.opts.length - 1, Math.max(0, Number(c.draft[i + 1]) || 0)));
  host.innerHTML = `<div class="g-safe"><div class="door">${x.dials.map((d, i) => `<div class="dl"><p>${esc(d.cue)}</p><div class="dv"><button data-i="${i}" data-d="-1" aria-label="${i + 1}번 다이얼 앞으로">${icon('left')}</button><output aria-live="polite"></output><button data-i="${i}" data-d="1" aria-label="${i + 1}번 다이얼 뒤로">${icon('right')}</button></div></div>`).join('')}</div><p class="tellme" role="status"></p><button class="btn pri open">열기</button></div>`;
  const O = $$('output', host), say = $('.tellme', host), draw = () => { O.forEach((o, i) => { o.textContent = x.dials[i].opts[v[i]].t; }); }, left = () => `열 기회 ${x.tries - tries + 1}번`; say.textContent = left(); draw();
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-d]'); if (busy) return;
    if (b) { const i = Number(b.dataset.i), n = x.dials[i].opts.length; v[i] = (v[i] + Number(b.dataset.d) + n) % n; c.sfx('tick'); draw(); anim(O[i], [{ transform: `translateX(${Number(b.dataset.d) * 14}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], 120, { fill: 'none' }); return c.keep([tries, ...v]); }
    if (!e.target.closest('.open')) return; const ok = x.dials.filter((d, i) => d.opts[v[i]].ok).length, good = ok === x.dials.length;
    if (!good && tries < x.tries) { tries++; c.sfx('miss'); c.face('hint'); say.textContent = `${x.dials.length}개 가운데 ${ok}개 맞음. ${left()}`; shake($('.door', host)); return c.keep([tries, ...v]); }
    busy = true; $$('.dl', host).forEach((d, i) => { const r = x.dials[i].opts; d.classList.add(r[v[i]].ok ? 'ok' : 'no'); if (!r[v[i]].ok) O[i].textContent = r.find((o) => o.ok).t; }); $('.door', host).classList.toggle('opened', good); if (good) c.dust($('.door', host), 'steam', 18); say.textContent = good ? '열림' : `${ok}개 맞음`; c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.1); c.done({ v, tries });
  });
};

VIEW.report = (host, x, c) => { // 낱말 조각을 골라 보고서의 빈칸에 넣는다
  let tries = Math.min(x.tries, Math.max(1, Number(c.draft[0]) || 1)), busy = false, at = 0; const v = x.lines.map((_, i) => { const n = c.draft[i + 1]; return n && x.chips[n] !== undefined ? Number(n) : null; });
  host.innerHTML = `<div class="g-report"><div class="form2"><p class="fh">사고 보고서</p>${x.lines.map((l, i) => `<button class="ln gap" data-i="${i}"><b>${i + 1}</b><span>${esc(l.cue)}</span><i></i></button>`).join('')}</div><p class="tellme" role="status"></p><div class="chips">${x.chips.map((t, i) => `<button class="chip" data-c="${i}">${esc(t)}</button>`).join('')}</div><button class="btn pri send" disabled>제출</button></div>`;
  const L = $$('.ln', host), C = $$('.chip', host), btn = $('.send', host), say = $('.tellme', host), free = () => { const n = v.indexOf(null); if (v[at] !== null && n >= 0) at = n; };
  const draw = () => { L.forEach((l, i) => { $('i', l).textContent = v[i] === null ? '' : x.chips[v[i]]; l.classList.toggle('at', i === at && !busy); l.setAttribute('aria-label', `${i + 1}번 빈칸, ${v[i] === null ? '비어 있음' : x.chips[v[i]]}`); }); C.forEach((b, i) => { b.disabled = busy || v.includes(i); }); btn.disabled = busy || v.includes(null); };
  host.addEventListener('click', async (e) => {
    const l = e.target.closest('.ln'), b = e.target.closest('.chip'); if (busy) return;
    if (l) { const i = Number(l.dataset.i); if (at === i || v[i] !== null) v[i] = null; at = i; c.sfx('tick'); l.classList.remove('no'); draw(); return c.keep([tries, ...v.map((n) => n ?? '')]); }
    if (b && !b.disabled) { v[at] = Number(b.dataset.c); L[at].classList.remove('no'); free(); c.sfx('thud'); draw(); return c.keep([tries, ...v.map((n) => n ?? '')]); }
    if (!e.target.closest('.send') || btn.disabled) return; const ok = x.lines.map((k, i) => x.chips[v[i]] === k.key), good = ok.every(Boolean);
    if (!good && tries < x.tries) { tries++; c.sfx('miss'); c.face('hint'); say.textContent = `틀린 칸 ${ok.filter((k) => !k).length}개. 한 번 더 고칠 수 있습니다.`; shake($('.form2', host)); return c.keep([tries, ...v]); }
    busy = true; draw(); L.forEach((k, i) => { k.classList.add(ok[i] ? 'ok' : 'no'); if (!ok[i]) $('i', k).textContent = x.lines[i].key; }); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.1); c.done({ v: v.map((n) => x.chips[n]), tries });
  }); free(); draw();
};

const ARM = ['M20 20V-1', 'M20 20H41', 'M20 20V41', 'M20 20H-1']; // 위, 오른쪽, 아래, 왼쪽
VIEW.pipe = (host, x, c) => { // 관을 돌려 밸브에서 답 탱크까지 잇는다. 이어진 관은 바로 파랗게 보인다
  const rot = x.cells.map((o, i) => (c.draft.length === x.cells.length ? Number(c.draft[i]) || 0 : o.r)); let busy = false, F;
  host.innerHTML = `<div class="g-pipe" style="--w:${x.W}">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="rig"><div class="valve"><span style="grid-column:${x.start + 1}">밸브</span></div><div class="grid2">${x.cells.map((o, i) => `<button class="pc" data-i="${i}" aria-label="${Math.floor(i / x.W) + 1}줄 ${i % x.W + 1}칸 관 돌리기"><svg viewBox="0 0 40 40" aria-hidden="true"><g>${['a', 'b'].map((k) => `<path class="${k}" d="${SHAPE[o.k].map((d) => ARM[d]).join('')}"/>`).join('')}</g></svg></button>`).join('')}</div><div class="ends">${x.ends.map((e, k) => `<span style="grid-column:${e + 1}" data-k="${k}"><b>${k + 1}</b></span>`).join('')}</div></div><ol class="tanks">${x.opts.map((o, k) => `<li data-k="${k}"><b>${k + 1}</b><span>${esc(o.t)}</span></li>`).join('')}</ol><button class="btn pri open" disabled>밸브 열기</button></div>`;
  const P = $$('.pc', host), btn = $('.open', host), turn = [...rot];
  const draw = () => { F = flow(x, rot.map((r) => r % 4)); P.forEach((p, i) => { $('g', p).style.transform = `rotate(${turn[i] * 90}deg)`; p.classList.toggle('wet', F.wet.has(i)); }); $$('.ends span,.tanks li', host).forEach((e) => e.classList.toggle('on', F.out.includes(Number(e.dataset.k)))); btn.disabled = busy || F.out.length !== 1; btn.textContent = F.out.length > 1 ? '한 탱크에만 이으세요' : F.out.length ? `${F.out[0] + 1}번 탱크로 밸브 열기` : '밸브 열기'; };
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('.pc'); if (busy) return; if (b) { const i = Number(b.dataset.i); rot[i] = (rot[i] + 1) % 4; turn[i]++; c.sfx('tick'); draw(); return c.keep(rot); }
    if (!e.target.closest('.open') || btn.disabled) return; busy = true; const k = F.out[0], good = x.opts[k].ok; draw(); $('.g-pipe', host).classList.add('run'); c.sfx('high'); await c.wait(0.7); c.dust($(`.ends [data-k="${k}"]`, host), 'drop'); c.quake(); $$('.tanks li', host).forEach((l, i) => { if (x.opts[i].ok) l.classList.add('ok'); else if (i === k) l.classList.add('no'); }); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done(k);
  }); draw();
};
