// 직접 쓰는 놀이: 암호 추리, 십자말풀이, 서류 교정, 수습생 교육, 영상 판독, 작업형 답안
import { $, $$, esc, keyed, anim } from './ui.js';
import { pen } from './games2.js';
import { novice } from './sets.js';
import { VIEW, shake } from './games3.js';
import { film } from './clips.js';
import { clue, covered } from '../core/puzzles.js';
import { norm } from '../core/parts.js';
export { VIEW };

const field = (name, max = 24, extra = '') => `<input autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="${max}" aria-label="${name}"${extra}>`, focus = (e) => { if (matchMedia('(hover: hover)').matches) e.focus({ preventScroll: true }); };
VIEW.cipher = (host, x, c) => { // 넣은 말의 글자마다 단서가 돌아온다
  const n = x.key.length, said = c.draft.filter((t) => norm(t).length === n).slice(0, x.tries - 1); let busy = false;
  host.innerHTML = `<form class="g-cipher">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="rows"></div><ul class="keyl"><li><i class="k2"></i>맞음</li><li><i class="k1"></i>소리 일부</li><li><i class="k0"></i>다른 자리</li></ul><p class="tellme" role="status"></p><div class="put">${field(`${n}글자 답`, 16)}<button class="btn pri">입력</button></div></form>`;
  const f = $('form', host), inp = $('input', host), say = $('.tellme', host);
  const draw = () => { $('.rows', host).innerHTML = Array.from({ length: x.tries }, (_, r) => { const t = said[r] ? [...norm(said[r])] : [], k = t.length ? clue(x.key, said[r]) : []; return `<div class="cr${r === said.length ? ' at' : ''}">${Array.from({ length: n }, (_, i) => `<b class="${k[i] === undefined ? '' : `k${k[i] < 0 ? 'x' : k[i]}`}">${esc(t[i] ?? '')}</b>`).join('')}</div>`; }).join(''); };
  const flip = async () => { const b = $$('.cr', host)[said.length - 1].children; for (const [i, e] of [...b].entries()) { anim(e, [{ transform: 'rotateX(90deg)' }, { transform: 'none' }], 150, { fill: 'backwards', delay: i * 90 }); c.after(i * 0.09, () => c.sfx(e.classList.contains('k2') ? 'high' : 'tick')); } await c.wait(0.12 + b.length * 0.09); }; // 글자 칸을 하나씩 뒤집는다
  const end = async (good, v) => { busy = true; inp.readOnly = true; draw(); await flip(); if (c.dead) return; if (!good) say.textContent = `답: ${x.key}`; c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.2); c.done({ v, tries: said.length }); };
  f.addEventListener('submit', (e) => {
    e.preventDefault(); if (busy) return; const v = norm(inp.value); if (v.length !== n) { say.textContent = `${n}글자로 씁니다.`; shake(inp); return; }
    said.push(v); inp.value = ''; if (v === x.key) return end(true, v); if (said.length >= x.tries) return end(false, v); c.sfx('miss'); c.face('hint'); say.textContent = `${x.tries - said.length}번 남음`; draw(); flip(); c.keep(said);
  }); say.textContent = said.length ? `${x.tries - said.length}번 남음` : `${n}글자`; draw(); focus(inp);
};

VIEW.cross = (host, x, c) => { // 낱말을 고르고 답을 넣는다. 겹치는 글자는 함께 채워진다
  const cell = new Map(), id = (a, b) => `${a},${b}`, spots = x.words.map((w) => [...w.key].map((_, i) => id(w.x + (w.dir ? 0 : i), w.y + (w.dir ? i : 0)))), head = new Map(); let at = 0, busy = false; x.words.forEach((w, i) => head.set(id(w.x, w.y), [...(head.get(id(w.x, w.y)) ?? []), i + 1]));
  c.draft.forEach((t) => { const [k, ch] = t.split('='); if (spots.some((s) => s.includes(k)) && ch) cell.set(k, [...ch][0]); });
  const all = new Set(spots.flat()), word = (i) => spots[i].map((k) => cell.get(k) ?? ' ').join(''), full = (i) => spots[i].every((k) => cell.has(k));
  host.innerHTML = `<form class="g-cross"><div class="cg" style="--w:${x.W};--h:${x.H}">${[...all].map((k) => { const [a, b] = k.split(',').map(Number); return `<span class="cc" data-k="${k}" style="grid-area:${b + 1}/${a + 1}">${head.has(k) ? `<small>${head.get(k).join('·')}</small>` : ''}<b></b></span>`; }).join('')}</div><div class="side"><div class="tabs">${x.words.map((w, i) => `<button type="button" class="tab" data-i="${i}">${i + 1} ${w.dir ? '세로' : '가로'}</button>`).join('')}</div><div class="q2"></div><p class="tellme" role="status"></p><div class="put">${field('낱말', 16)}<button class="btn put2">넣기</button><button type="button" class="btn pri send">제출</button></div></div></form>`;
  const f = $('form', host), inp = $('input', host), say = $('.tellme', host);
  const draw = () => { $$('.cc', host).forEach((e) => { $('b', e).textContent = cell.get(e.dataset.k) ?? ''; e.classList.toggle('at', spots[at].includes(e.dataset.k)); }); $$('.tab', host).forEach((t, i) => { t.setAttribute('aria-pressed', i === at); t.classList.toggle('full', full(i)); }); const w = x.words[at], q = c.bank.byId.get(w.id); $('.q2', host).innerHTML = `${at ? `<p>${esc(q.p)}</p>` : '<p>위 문제의 답</p>'}${w.cue ? `<p class="cu">${esc(w.cue)}</p>` : ''}`; inp.setAttribute('aria-label', `${at + 1}번 낱말, ${w.key.length}글자`); inp.placeholder = `${w.key.length}글자`; const d = x.words.filter((_, i) => full(i)).length; $('.send', host).textContent = `제출 ${d} / ${x.words.length}`; $('.send', host).disabled = busy || !d; };
  const pick = (i) => { at = i; inp.value = full(i) ? word(i) : ''; say.textContent = ''; draw(); focus(inp); };
  const put = () => { const v = norm(inp.value), w = x.words[at]; if ([...v].length !== w.key.length) { say.textContent = `${w.key.length}글자로 씁니다.`; shake(inp); return false; } [...v].forEach((ch, i) => cell.set(spots[at][i], ch)); c.sfx('thud'); $$('.cc', host).forEach((e) => { const i = spots[at].indexOf(e.dataset.k); if (i >= 0) anim(e, [{ transform: 'scale(.7)' }, { transform: 'scale(1.1)', offset: 0.6 }, { transform: 'none' }], 130 + i * 45, { fill: 'none' }); }); c.keep([...cell].map(([k, ch]) => `${k}=${ch}`)); return true; };
  f.addEventListener('submit', (e) => { e.preventDefault(); if (busy || !put()) return; const n = x.words.findIndex((_, i) => !full(i)); if (n >= 0) pick(n); else { inp.value = ''; draw(); } });
  host.addEventListener('click', async (e) => {
    if (busy) return; const t = e.target.closest('.tab'), k = e.target.closest('.cc')?.dataset.k; if (t) return pick(Number(t.dataset.i)); if (k) { const l = spots.flatMap((s, i) => (s.includes(k) ? [i] : [])); return pick(l.find((i) => i > at) ?? l[0]); }
    if (!e.target.closest('.send')) return; if (norm(inp.value) && !full(at) && !put()) return; busy = true; inp.readOnly = true; const got = x.words.map((_, i) => word(i)), good = got.every((v, i) => v === x.words[i].key); draw();
    x.words.forEach((w, i) => { if (got[i] !== w.key) spots[i].forEach((s, j) => { if (cell.get(s) !== w.key[j]) { const b = $(`.cc[data-k="${s}"]`, host); $('b', b).textContent = w.key[j]; b.classList.add('no'); } }); }); if (good) for (const w of spots) { c.sfx('tick'); w.forEach((k) => $(`.cc[data-k="${k}"]`, host).classList.add('on')); await c.wait(0.12); if (c.dead) return; } $$('.cc:not(.no)', host).forEach((b) => b.classList.add('ok')); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.6); c.done(got);
  }); draw();
};

VIEW.fix = (host, x, c) => { // 틀린 줄을 고르고 바른 값을 쓴다
  let at = x.items[c.draft[0]] ? Number(c.draft[0]) : -1, busy = false; host.innerHTML = `<form class="g-fix"><div class="form2"><p class="fh">점검 서류</p>${x.items.map((o, i) => `<button type="button" class="ln" data-i="${i}" aria-pressed="false"><b>${i + 1}</b><span>${esc(o.t)}</span><u></u></button>`).join('')}</div><div class="put">${field('바른 값', 40)}<button class="btn pri" disabled>교정</button></div></form>`;
  const f = $('form', host), inp = $('input', host), L = $$('.ln', host), btn = $('.put .btn', host); inp.value = c.draft[1] ?? '';
  const draw = () => { L.forEach((l, i) => { l.setAttribute('aria-pressed', i === at); $('u', l).textContent = i === at ? inp.value : ''; }); inp.placeholder = at < 0 ? '틀린 줄을 고릅니다' : `${at + 1}번 줄의 바른 값`; inp.disabled = at < 0; btn.disabled = busy || at < 0 || !norm(inp.value); }, keep = () => c.keep([at, inp.value]);
  f.addEventListener('click', (e) => { const l = e.target.closest('.ln'); if (!l || busy) return; at = Number(l.dataset.i); c.sfx('pull'); draw(); focus(inp); keep(); }); inp.addEventListener('input', () => { draw(); keep(); });
  f.addEventListener('submit', async (e) => { e.preventDefault(); if (busy || btn.disabled) return; busy = true; inp.readOnly = true; draw(); const bad = x.items.findIndex((o) => !o.ok), good = c.grade({ i: at, v: inp.value }) === 1; $$('u', host).forEach((u) => { u.textContent = ''; }); L[bad].classList.add(at === bad ? 'ok' : 'no'); if (at !== bad) L[at].classList.add('miss'); $('span', L[bad]).insertAdjacentHTML('beforeend', `<em>${esc(x.items[bad].key)}</em>`); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.3); c.done({ i: at, v: inp.value }); }); draw();
};

VIEW.explain = (host, x, c) => { // 수습생에게 설명한다. 빠뜨린 것은 한 번 되묻는다
  let tries = Number(c.draft[0]) === 2 ? 2 : 1, fix = null, touched = false; const parts = c.q.parts.filter((p) => p.keys.length);
  host.innerHTML = `<form class="g-explain"><div class="pupil"></div><div class="chat"><p class="bub"><b>수습생</b>${x.need > 1 ? `${x.need}가지로 설명해 주세요.` : '설명해 주세요.'}</p></div><textarea rows="5" maxlength="900" spellcheck="false" aria-label="설명"></textarea><button class="btn pri">설명하기</button></form>`;
  const f = $('form', host), t = $('textarea', host), chat = $('.chat', host), look = (m) => { $('.pupil', host).innerHTML = novice(m); if (m !== 'calm') anim($('.pupil', host), [{ transform: 'none' }, { transform: `translateY(${m === 'happy' ? -8 : 3}px)`, offset: 0.4 }, { transform: 'none' }], 240, { fill: 'none' }); }; look('calm'); t.value = c.draft[1] ?? ''; t.addEventListener('input', () => c.keep([tries, t.value]));
  const ask = (got) => { look('ask'); const miss = parts.filter((p) => !got.includes(p.i)).slice(0, x.need - got.length); chat.insertAdjacentHTML('beforeend', `<p class="bub"><b>수습생</b>${got.length ? `${got.length}가지는 알겠어요. ` : ''}${miss[0]?.cued && miss[0].cue ? `'${esc(miss[0].cue)}' 부분은 무엇인가요?` : `${x.need - got.length}가지가 더 있지 않나요?`}</p>`); }; if (tries === 2) ask(covered(c.q, t.value));
  f.addEventListener('submit', (e) => {
    e.preventDefault(); if (fix) return c.done(touched ? { fix } : { v: t.value, tries }); if (!norm(t.value)) return shake(t); const got = covered(c.q, t.value), good = got.length >= x.need;
    if (!good && tries === 1) { tries = 2; c.sfx('miss'); c.face('hint'); ask(got); c.keep([tries, t.value]); return focus(t); }
    fix = parts.map((p) => got.includes(p.i)); t.readOnly = true; look(good ? 'happy' : 'calm'); chat.insertAdjacentHTML('beforeend', `<p class="bub"><b>수습생</b>${good ? '이제 알겠어요. 적어 둘게요.' : '남은 건 답안을 보고 외울게요.'}</p>`); t.insertAdjacentHTML('afterend', `<div class="sheet marks">${parts.map((p, i) => `<div class="line"><b>${i + 1}</b><span>${keyed(p.raw)}</span><button type="button" class="mk" data-i="${i}"></button></div>`).join('')}</div>`);
    const paint = () => $$('.mk', f).forEach((b, i) => { b.setAttribute('aria-pressed', fix[i]); b.setAttribute('aria-label', `${i + 1}번 ${fix[i] ? '말함' : '빠짐'}`); b.innerHTML = pen(fix[i]); }); paint(); $('.marks', f).addEventListener('click', (ev) => { const b = ev.target.closest('.mk'); if (b) { fix[b.dataset.i] = !fix[b.dataset.i]; touched = true; paint(); } });
    c.sfx(good ? 'good' : 'miss'); c.face(good ? 'happy' : 'hurt'); f.lastElementChild.textContent = '확정'; $('.marks', f).scrollIntoView({ block: 'nearest' });
  }); focus(t);
};

VIEW.clip = (host, x, c) => { // 작업 영상을 보고 답 셋을 고른다
  const on = new Set(c.draft.map(Number).filter((i) => x.items[i])); let busy = false; host.innerHTML = `<div class="g-clip">${film(x.clip)}<div class="form2">${x.items.map((o, i) => `<button class="ln" data-i="${i}" aria-pressed="false"><b>${i + 1}</b><span>${esc(o.t)}</span></button>`).join('')}</div><button class="btn pri send" disabled></button></div>`;
  film.play(host, c); const L = $$('.ln', host), btn = $('.send', host), draw = () => { L.forEach((l, i) => l.setAttribute('aria-pressed', on.has(i))); btn.disabled = busy || on.size !== 3; btn.textContent = `제출 ${on.size} / 3`; };
  host.addEventListener('click', async (e) => { const l = e.target.closest('.ln'); if (busy) return; if (l) { const i = Number(l.dataset.i); if (on.has(i)) on.delete(i); else if (on.size < 3) on.add(i); else return shake(btn); c.sfx('tap'); c.keep([...on]); return draw(); } if (!e.target.closest('.send') || btn.disabled) return; busy = true; draw(); const good = [...on].every((i) => x.items[i].ok); L.forEach((k, i) => { if (x.items[i].ok) k.classList.add('ok'); else if (on.has(i)) k.classList.add('no'); }); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(1.2); c.done([...on]); }); draw();
};

VIEW.video = (host, x, c) => { host.innerHTML = `<div class="g-video">${film(x.clip)}<div class="write"></div></div>`; film.play(host, c); VIEW.essay($('.write', host), x, c); }; // 작업형: 영상을 보며 답안지에 쓴다
