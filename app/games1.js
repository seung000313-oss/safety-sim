// 움직임으로 고르는 놀이 여섯 가지. host에 그리고 c.done(답)을 한 번 부른다
import { $, $$, esc, icon, anim } from './ui.js';
import { chibi } from './art.js';
import { F } from './fx.js';
const pct = (v) => v + '%';
export const VIEW = {};
const ready = (host, fn) => { const b = document.createElement('button'); b.className = 'btn skip'; b.textContent = '다 읽었습니다'; b.addEventListener('click', fn); host.firstElementChild.append(b); return b; }; // 읽는 시간을 건너뛴다

VIEW.climb = (host, x, c) => { // 발판을 골라 뛰어오른다. 맞으면 화면이 한 층 올라가고, 틀리면 발판이 무너지고 방망이 받아 준다
  const picks = []; let i = 0, busy = false, timer, up = 0;
  host.innerHTML = `<div class="g-climb"><div class="poles"></div><p class="cue"></p><div class="planks"></div><div class="ledge" hidden></div><div class="net"></div><div class="base"></div><div class="hero">${chibi(c.mate)}</div><ol class="floors" aria-hidden="true">${x.steps.map((_, k) => `<li>${k + 1}</li>`).join('')}</ol></div>`;
  const hero = $('.hero', host), body = $('.chibi', hero), planks = $('.planks', host), poles = $('.poles', host), ledge = $('.ledge', host), base = $('.base', host), floors = $$('.floors li', host);
  const show = () => {
    const s = x.steps[i]; busy = false; $('.cue', host).textContent = s.cue || '맞는 발판'; host.dataset.step = i; planks.getAnimations().forEach((a) => a.cancel()); floors.forEach((f, k) => f.classList.toggle('at', k === i));
    planks.innerHTML = s.opts.map((o, k) => `<button class="plank" data-k="${k}"><span>${esc(o.t)}</span></button>`).join(''); planks.style.setProperty('--n', s.opts.length);
    $$('.plank', planks).forEach((b, k) => { anim(b, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'translateY(5px)', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 1 }], 220 + k * 70); }); for (const n of [hero, body]) n.getAnimations().forEach((a) => a.cancel());
    timer = c.bar(x.sec + (i ? 0 : c.read), () => pick(-1));
  };
  const pick = async (k) => {
    if (busy) return; busy = true; timer.stop(); picks[i] = k;
    const s = x.steps[i], good = s.opts[k]?.ok, b = $$('.plank', host), right = b[s.opts.findIndex((o) => o.ok)], to = b[k] ?? null, H = hero.getBoundingClientRect(), at = (n) => { const r = n.getBoundingClientRect(), tr = getComputedStyle(n).transform, lift = tr === 'none' ? 0 : new DOMMatrixReadOnly(tr).f; return [r.left + r.width / 2 - H.left - H.width / 2, r.top - lift - H.bottom + 1]; }, [dx, dy] = to ? at(to) : [0, 0];
    if (to) { c.sfx('hop'); hero.classList.toggle('flip', dx < -8); await anim(body, [{ scale: '1 1' }, { scale: '1.035 .94' }], 80); if (c.dead) return; body.getAnimations().forEach((a) => a.cancel());
      anim(body, [{ scale: '1.035 .94' }, { scale: '.985 1.035', offset: 0.17 }, { scale: '1 1', offset: 0.72 }, { scale: '1.025 .96' }], 330);
      const apex = Math.max(30, Math.abs(dy) * 0.42); await anim(hero, Array.from({ length: 9 }, (_, j) => { const t = j / 8; return { offset: t, transform: `translate(${dx * t}px,${dy * t - 4 * apex * t * (1 - t)}px)` }; }), 330, { easing: 'linear' }); if (c.dead) return; // 포물선으로 뛴다
      body.getAnimations().forEach((a) => a.cancel()); anim(body, [{ scale: '1.025 .96' }, { scale: '.997 1.015', offset: 0.55 }, { scale: '1 1' }], 150, { fill: 'none' }); }
    if (good) {
      to.classList.add('ok'); c.hit(true); c.dust(to); floors[i].className = 'ok'; c.face('happy'); b.forEach((p) => { if (p !== to) anim(p, [{ opacity: 1 }, { opacity: 0 }], 160); }); await c.wait(0.28); if (c.dead) return;
      const D = -dy; up += D; c.cam(0, (i + 1) / x.steps.length); poles.style.backgroundPositionY = up + 'px'; c.sfx('turn'); anim(base, [{ transform: getComputedStyle(base).transform }, { transform: `translateY(${up}px)` }], 420, { easing: 'ease-in-out' }); if (!ledge.hidden) anim(ledge, [{ transform: 'none' }, { transform: `translateY(${D}px)` }], 420, { easing: 'ease-in-out' }); // 화면이 올라간다
      anim(planks, [{ transform: 'none' }, { transform: `translateY(${D}px)` }], 420, { easing: 'ease-in-out' }); await anim(hero, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx}px,0)` }], 420, { easing: 'ease-in-out' }); if (c.dead) return;
      ledge.getAnimations().forEach((a) => a.cancel()); ledge.hidden = false; if (i + 1 < x.steps.length) { hero.classList.toggle('flip', dx > 8); await anim(hero, [{ transform: `translate(${dx}px,0)` }, { transform: `translate(${dx / 2}px,-7px)`, offset: 0.5 }, { transform: 'none' }], 170, { easing: 'linear' }); if (c.dead) return; hero.classList.remove('flip'); }
    } else {
      c.face('hurt'); floors[i].className = 'no'; right.classList.add('ok');
      if (to) to.classList.add('no'); c.hit(false); if (to) { anim(to, [{ transform: 'none' }, { transform: 'translateY(16px) rotate(9deg)', offset: 0.25 }, { transform: 'translateY(420px) rotate(80deg)', opacity: 0 }], 700, { easing: 'ease-in' }); c.dust(to, 'chip', 8); c.after(0.72, () => c.dust($('.net', host), 'dust', 8)); await anim(hero, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx}px,${dy}px) rotate(-10deg)`, offset: 0.2 }, { transform: `translate(${dx * 0.8}px,14px) rotate(24deg)`, offset: 0.7 }, { transform: `translate(${dx * 0.5}px,-26px) rotate(0)`, offset: 0.86 }, { transform: 'none' }], 1000, { easing: 'ease-in' }); hero.classList.remove('flip'); }
      await c.wait(0.7); if (c.dead) return;
    }
    if (++i >= x.steps.length) { await c.wait(0.35); return c.done(picks); }
    c.face('calm'); show();
  };
  planks.addEventListener('click', (e) => { const b = e.target.closest('.plank'); if (b) pick(Number(b.dataset.k)); }); show();
};

VIEW.crane = (host, x, c) => { // 트롤리를 끌거나 화물을 눌러 옮기고, 멈춘 자리에서 훅을 내린다. 훅은 끄는 만큼 흔들린다
  const n = x.opts.length, mid = (i) => (i + 0.5) / n * 100;
  host.innerHTML = `<div class="g-crane"><div class="rail"></div><div class="trolley"><i class="rope"><b class="hook"></b></i></div><p class="cue"${x.cue ? '' : ' hidden'}>${esc(x.cue)}</p><div class="crates" style="--n:${n}">${x.opts.map((o, i) => `<div class="crate" data-k="${i}"><span>${esc(o.t)}</span></div>`).join('')}</div><button class="btn pri drop">${icon('down')}내리기</button></div>`;
  const tr = $('.trolley', host), rope = $('.rope', host), box = $$('.crate', host), G = host.firstElementChild; let u = 50, v = 0, goal = 50, a = 0, w = 0, busy = false, held = false, was = -1;
  const near = () => Math.max(0, Math.min(n - 1, Math.floor(u / 100 * n))), place = () => { tr.style.left = pct(u); rope.style.rotate = a.toFixed(3) + 'rad'; host.dataset.x = u.toFixed(1); c.cam((u - 50) / 50); const k = near(); if (k !== was) { if (was >= 0) c.sfx('tick'); was = k; box.forEach((b, i) => b.classList.toggle('aim', i === k)); } };
  const tick = (dt) => { const v0 = v; if (!busy) { v = Math.max(-150, Math.min(150, (goal - u) * 9)); u = Math.max(3, Math.min(97, u + v * dt)); } else v = 0; w += (-46 * a - 3.2 * w - (v - v0) * 0.055 / Math.max(dt, 0.004) * 0.12) * dt; a = Math.max(-0.7, Math.min(0.7, a + w * dt)); place(); };
  c.loop((dt) => { for (let s = Math.min(dt, 0.4); s > 0; s -= 0.016) tick(Math.min(s, 0.016)); }); place();
  const timer = c.bar(x.sec + c.read, () => { if (!busy) { busy = true; c.done(-1); } });
  const drop = async () => {
    if (busy) return; busy = true; held = false; timer.stop(); const k = near(), good = x.opts[k].ok, deep = Math.max(60, (box[0].getBoundingClientRect().top - tr.getBoundingClientRect().top) - 22); goal = u = mid(k); a = w = 0; place(); c.sfx('pull');
    await anim(rope, [{ height: '26px' }, { height: '16px', offset: 0.2 }, { height: deep + 'px' }], 460, { easing: 'ease-in' }); if (c.dead) return;
    c.sfx('thud'); c.quake(); c.dust(box[k]); await c.wait(0.12); if (c.dead) return; const up = -deep * 0.72; c.face(good ? 'happy' : 'hurt'); c.sfx('crack');
    anim(rope, [{ height: deep + 'px' }, { height: deep * 0.28 + 'px' }], 620, { easing: 'ease-in-out' }); box[k].classList.add('up');
    await anim(box[k], [{ transform: 'none' }, { transform: `translateY(${up * 0.1}px) rotate(1.5deg)`, offset: 0.2 }, { transform: `translateY(${up * 0.6}px) rotate(-1.2deg)`, offset: 0.65 }, { transform: `translateY(${up}px)` }], 620, { easing: 'ease-in-out' }); if (c.dead) return; box[k].classList.add(good ? 'ok' : 'no'); c.hit(good);
    if (good) { const far = G.clientWidth * (k < n / 2 ? 1 : -1); c.after(0.35, () => { anim(box[k], [{ transform: `translateY(${up}px)` }, { transform: `translate(${far}px,${up}px)` }], 620, { easing: 'ease-in' }); anim(tr, [{ transform: 'none' }, { transform: `translateX(${far}px)` }], 620, { easing: 'ease-in' }); }); } // 맞는 화물은 옮겨 간다
    else { c.after(0.2, () => { c.sfx('thud'); c.quake(); c.dust(box[k]); }); anim(rope, [{ rotate: '0rad' }, { rotate: '-.4rad', offset: 0.3 }, { rotate: '.25rad', offset: 0.65 }, { rotate: '0rad' }], 800, { fill: 'none' }); anim(box[k], [{ transform: `translateY(${up}px)` }, { transform: 'translateY(4px) rotate(5deg)' }], 340, { easing: 'ease-in' }); box[x.opts.findIndex((o) => o.ok)].classList.add('ok'); }
    await c.wait(1); c.done(k);
  };
  const to = (e) => { const r = G.getBoundingClientRect(); goal = Math.max(3, Math.min(97, (e.clientX - r.left) / r.width * 100)); };
  G.addEventListener('pointerdown', (e) => { if (busy || e.target.closest('button')) return; held = true; G.setPointerCapture?.(e.pointerId); to(e); }); G.addEventListener('pointermove', (e) => { if (held && !busy) to(e); });
  for (const ev of ['pointerup', 'pointercancel']) G.addEventListener(ev, () => { if (!held) return; held = false; goal = mid(Math.max(0, Math.min(n - 1, Math.floor(goal / 100 * n)))); });
  $('.drop', host).addEventListener('click', drop); c.key((e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && !busy) { goal = mid(Math.max(0, Math.min(n - 1, Math.floor(goal / 100 * n) + d))); return true; } return e.key === ' ' && !e.target.closest?.('button') && (drop(), true); });
};

VIEW.gauge = (host, x, c) => { // 바늘을 끌어 기준값에 맞춘다
  const n = x.opts.length, ang = (i) => -78 + 156 * i / (n - 1), long = x.opts.some((o) => o.t.length > 6); const lockit = `<button class="btn pri lockit" disabled>${icon('lock')}고정</button>`; let k = -1, a = -100, v = 0, goal = -100, busy = false;
  host.innerHTML = `<div class="g-gauge${long ? ' long' : ''}">${x.cue ? `<p class="cue">${esc(x.cue)}</p>` : ''}<div class="dial"><svg viewBox="-110 -112 220 136" aria-hidden="true"><path d="M-92 14A93 93 0 1 1 92 14" fill="#fbfcfb" stroke="#2b3a42" stroke-width="5"/><path d="M-76 6A76 76 0 0 1 76 6" fill="none" stroke="#d5dedb" stroke-width="9"/>${x.opts.map((_, i) => `<path d="M0 -84V-68" stroke="#2b3a42" stroke-width="3" transform="rotate(${ang(i)})"/>`).join('')}<g class="needle"><path d="M-4 0L0 -78L4 0Z" fill="#c9503f"/></g><g class="wheel">${[0, 60, 120].map((r) => `<path d="M-17 0H17" stroke="#8d2f2a" stroke-width="5" transform="rotate(${r})"/>`).join('')}<circle r="17" fill="none" stroke="#1b1a3a" stroke-width="10"/><circle r="17" fill="none" stroke="#d3121f" stroke-width="6"/><circle r="6" fill="#1b1a3a"/></g></svg>${x.opts.map((o, i) => { const r = ang(i) * Math.PI / 180; return `<button class="mark${long ? ' pinm' : ''}" data-k="${i}"${long ? ' tabindex="-1" aria-hidden="true"' : ''} style="left:${50 + Math.sin(r) * 41}%;top:${82 - Math.cos(r) * 74}%">${long ? i + 1 : esc(o.t)}</button>`; }).join('')}</div>${long ? `<div class="scale">${x.opts.map((o, i) => `<button class="mark" data-k="${i}"><b>${i + 1}</b><span>${esc(o.t)}</span></button>`).join('')}${lockit}</div>` : lockit}</div>`;
  const nd = $('.needle', host), wheel = $('.wheel', host), dial = $('.dial', host), btn = $('.lockit', host), marks = $$('.mark', host), paint = (i, c2) => marks.forEach((m) => { if (Number(m.dataset.k) === i) m.classList.add(c2); });
  c.loop((dt) => { v += ((goal - a) * 90 - v * 11) * dt; a += v * dt; nd.setAttribute('transform', `rotate(${(a + (busy ? 0 : Math.sin(performance.now() / 90) * 0.7)).toFixed(2)})`); wheel.setAttribute('transform', `rotate(${(a * 2.4).toFixed(1)})`); });
  const set = (i) => { if (busy || i === k) return; k = i; goal = ang(i); btn.disabled = false; marks.forEach((m) => m.setAttribute('aria-pressed', Number(m.dataset.k) === i)); c.sfx('tick'); };
  const near = (e) => { const r = dial.getBoundingClientRect(), d = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height * 0.82 - e.clientY) * 180 / Math.PI; let b = 0; for (let i = 1; i < n; i++) if (Math.abs(ang(i) - d) < Math.abs(ang(b) - d)) b = i; set(b); };
  let down = false; dial.addEventListener('pointerdown', (e) => { if (e.target.closest('.mark')) return; down = true; dial.setPointerCapture?.(e.pointerId); near(e); }); dial.addEventListener('pointermove', (e) => down && near(e)); for (const ev of ['pointerup', 'pointercancel']) dial.addEventListener(ev, () => { down = false; });
  host.firstElementChild.addEventListener('click', (e) => { const m = e.target.closest('.mark'); if (m) set(Number(m.dataset.k)); });
  const end = async () => { if (busy) return; busy = true; timer.stop(); const good = x.opts[k]?.ok; paint(x.opts.findIndex((o) => o.ok), 'ok'); if (!good && k >= 0) paint(k, 'no'); c.face(good ? 'happy' : 'hurt'); c.sfx('crack'); dial.classList.add(good ? 'good' : 'leak'); if (!good) { for (let j = 0; j < 4; j++) c.after(j * 0.18, () => { c.sfx('steam'); c.dust(wheel, 'steam', 14); }); } c.hit(good); await c.wait(good ? 0.9 : 1.1); c.done(k); };
  const timer = c.bar(x.sec + c.read, end); btn.addEventListener('click', end); c.key((e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { set(Math.max(0, Math.min(n - 1, k + d))); return true; } });
};

VIEW.belt = (host, x, c) => { // 다가오는 상자를 좌우로 나눈다
  const out = []; let i = -1, p = 0, busy = true, drag = null, card, wait = c.read;
  host.innerHTML = `<div class="g-belt"><div class="road"><div class="stripes"></div></div><div class="lot"></div><div class="bins"><button class="bin yes" data-v="1">${icon('left')}<b>맞음</b><i class="pile"></i></button><span class="left"></span><button class="bin nope" data-v="0"><b>아님</b>${icon('right')}<i class="pile"></i></button></div></div>`;
  const lot = $('.lot', host), left = $('.left', host), skip = ready(host, () => { if (wait > 0) wait = 0.001; });
  const next = () => { skip.remove(); i++; if (i >= x.items.length) return c.done(out); left.textContent = `${i + 1}/${x.items.length}`; lot.innerHTML = `<div class="parcel"><span>${esc(x.items[i].t)}</span></div>`; card = lot.firstElementChild; p = 0; busy = false; drag = null; host.dataset.i = i; };
  const pose = (dx = 0) => { const s = 0.42 + 0.58 * Math.min(1, p * 1.7); card.style.transform = `translate(${dx}px,${(1 - Math.min(1, p * 1.7)) * -46}%) scale(${s}) rotate(${dx / 14}deg)`; card.style.setProperty('--late', p); card.classList.toggle('soon', p > F.warn); };
  const judge = async (v) => { if (busy) return; busy = true; out[i] = v; const good = v === x.items[i].ok; card.classList.add(good ? 'ok' : 'no'); c.hit(good); c.face(good ? 'happy' : 'hurt'); const to = v === undefined ? 0 : v ? -1 : 1; await anim(card, [{ transform: card.style.transform }, { transform: `translate(${to * 120}%,${v === undefined ? 90 : 50}%) scale(.6) rotate(${to * 24}deg)`, opacity: 0 }], good ? 260 : 620, { easing: 'ease-in' }); if (c.dead) return; if (v !== undefined) { const bin = $(v ? '.bin.yes' : '.bin.nope', host), b = document.createElement('i'); b.className = good ? 'in' : 'in bad'; $('.pile', bin).append(b); c.sfx('thud'); c.dust(b, 'dust', 6); anim(b, [{ transform: 'translateY(-26px)' }, { transform: 'none' }], 130, { easing: 'ease-in' }); } next(); };
  c.loop((dt) => { if (wait > 0) { wait -= dt; if (wait <= 0 || i < 0 && c.calm) { wait = 0; next(); } return; } if (busy) return; if (!c.calm) p += dt / (x.sec); else p = Math.min(0.7, p + dt / 2); if (!drag) pose(); if (p >= 1) judge(undefined); });
  lot.addEventListener('pointerdown', (e) => { if (!busy) { drag = [e.clientX, 0]; lot.setPointerCapture?.(e.pointerId); } }); lot.addEventListener('pointermove', (e) => { if (drag && !busy) { drag[1] = e.clientX - drag[0]; pose(drag[1]); } });
  for (const ev of ['pointerup', 'pointercancel']) lot.addEventListener(ev, () => { if (!drag) return; const d = drag[1]; drag = null; if (Math.abs(d) > 46 && ev === 'pointerup') judge(d < 0); });
  $('.bins', host).addEventListener('click', (e) => { const b = e.target.closest('.bin'); if (b) judge(b.dataset.v === '1'); }); c.key((e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { judge(e.key === 'ArrowLeft'); return true; } });
};

VIEW.fire = (host, x, c) => { // 떠오르는 불씨 가운데 틀린 것만 끈다
  const hit = new Set(), n = x.items.length, rise = x.rise * (c.calm ? 1.8 : 1), gap = rise / x.rise; let t = -c.read, over = false;
  host.innerHTML = `<div class="g-fire">${x.items.map((o, i) => `<button class="ember" data-i="${i}" style="left:${o.lane * 33.3 + 0.6}%"><i class="fl"></i><span>${esc(o.t)}</span></button>`).join('')}<div class="ground"><i class="blaze"></i></div><div class="hero">${chibi(c.mate)}<i class="ext"></i></div></div>`;
  const hero = $('.hero', host), blaze = $('.blaze', host), skip = ready(host, () => { if (t < 0) t = 0; }), G = host.firstElementChild, es = $$('.ember', host), gone = x.items.map(() => false); let H = G.clientHeight;
  c.loop((dt) => { if (over) return; t += dt; if (t >= 0) skip.remove(); H = G.clientHeight; host.dataset.t = t.toFixed(2); let live = 0; es.forEach((e, i) => { const u = (t - x.items[i].at * gap) / rise; if (u < 1) live++; if (gone[i]) return; if (u >= 1) { gone[i] = true; e.classList.add('out'); e.disabled = true; if (!x.items[i].ok) { e.classList.add('no'); c.sfx('miss'); c.quake(); c.face('hurt'); heat(1); } return; } e.classList.toggle('soon', u > F.warn); e.style.visibility = u < 0 ? 'hidden' : 'visible'; e.style.transform = `translateY(${H - Math.max(0, u) * (H + e.offsetHeight) }px)`; }); if (!live) end(); });
  let hot = 2; const heat = (d) => { hot = Math.max(0, Math.min(5, hot + d)); blaze.style.setProperty('--hot', hot); }; heat(0);
  const end = async () => { if (over) return; over = true; if (x.items.every((o, i) => o.ok !== hit.has(i))) { heat(-9); c.dust(blaze, 'steam', 20); } await c.wait(0.6); c.done([...hit]); };
  G.addEventListener('pointerdown', (e) => { const b = e.target.closest('.ember'); if (b) put(Number(b.dataset.i)); }); G.addEventListener('click', (e) => { const b = e.target.closest('.ember'); if (b && e.detail === 0) put(Number(b.dataset.i)); });
  const put = (i) => { if (over || gone[i]) return; gone[i] = true; hit.add(i); const e = es[i], good = !x.items[i].ok; e.disabled = true; e.classList.add(good ? 'ok' : 'no', 'hit'); hero.classList.toggle('flip', x.items[i].lane < 1); c.jet($('.ext', host), e); c.sfx('steam'); heat(good ? -1 : 1); c.hit(good); c.dust(e, good ? 'steam' : 'spark'); c.face(good ? 'happy' : 'hurt'); if (gone.every(Boolean)) end(); };
};

VIEW.patrol = (host, x, c) => { // 지도를 걸어 다니며 맞는 서류를 줍는다. 수레에 부딪히면 입구로 돌아간다
  const W = 8, H = 8, got = new Set(), me = { x: 0, y: H - 1 }; let busy = false, path = [], step = 0, t = 0, safe = 0, over = false, stride = 0;
  const cell = (o) => `left:${o.x * 100 / W}%;top:${o.y * 100 / H}%`;
  host.innerHTML = `<div class="g-patrol${x.items.every((o) => o.t.length <= 9) ? ' two' : ''}" style="--rows:${x.items.every((o) => o.t.length <= 9) ? Math.ceil(x.items.length / 2) : x.items.length}"><div class="yard" tabindex="0" aria-label="현장">${x.items.map((o, i) => `<button class="doc" data-i="${i}" style="${cell(o)}" aria-label="${i + 1}번 서류"><b>${i + 1}</b></button>`).join('')}${x.carts.map((y) => `<i class="lane" style="top:${y * 100 / H}%"></i>`).join('')}${x.carts.map((y, i) => `<div class="cart" data-c="${i}" style="top:${y * 100 / H}%">${CART}</div>`).join('')}<i class="gate"></i><div class="me" style="${cell(me)}">${chibi(c.mate)}</div></div><div class="legend"><ol>${x.items.map((o, i) => `<li data-i="${i}"><b>${i + 1}</b><span>${esc(o.t)}</span></li>`).join('')}</ol><button class="btn pri give">제출</button></div></div>`;
  const yard = $('.yard', host), man = $('.me', host), carts = $$('.cart', host), li = $$('.legend li', host), doc = $$('.doc', host);
  const cx = (i) => { const u = (t * 0.17 + i * 0.5) % 2; return (u < 1 ? u : 2 - u) * (W - 1); };
  const put = () => { man.style.left = me.x * 100 / W + '%'; man.style.top = me.y * 100 / H + '%'; host.dataset.me = me.x + ',' + me.y; const i = x.items.findIndex((o) => o.x === me.x && o.y === me.y); if (i >= 0) { got.has(i) ? got.delete(i) : got.add(i); const on = got.has(i); li[i].classList.toggle('on', on); doc[i].classList.toggle('on', on); c.sfx(on ? 'thud' : 'tick'); if (on) { c.dust(doc[i], 'dust', 5); anim(man, [{ scale: 1 }, { scale: '1.15 .85' }, { scale: 1 }], 160, { fill: 'none' }); } } };
  const move = (dx, dy) => { const nx = me.x + dx, ny = me.y + dy; if (over || nx < 0 || ny < 0 || nx >= W || ny >= H) return false; me.x = nx; me.y = ny; if (dx) man.classList.toggle('flip', dx < 0); put();
    const sprite = $('.chibi', man); sprite.getAnimations().forEach((a) => a.cancel());
    anim(sprite, [{ translate: '0 0', rotate: '0deg' }, { translate: '0 -3px', rotate: `${++stride % 2 ? 2 : -2}deg`, offset: .42 }, { translate: '0 0', rotate: '0deg' }], 130, { fill: 'none', easing: 'ease-in-out' });
    return true; };
  c.loop((dt) => { if (over) return; t += dt; safe -= dt; carts.forEach((k, i) => { k.style.left = cx(i) * 100 / W + '%'; k.classList.toggle('soon', x.carts[i] === me.y && Math.abs(cx(i) - me.x) < F.near); if (safe <= 0 && x.carts[i] === me.y && Math.abs(cx(i) - me.x) < 0.7) { safe = 1.2; path = []; me.x = 0; me.y = H - 1; c.sfx('bad'); c.quake(F.shake.bad); c.dust(k); c.face('hurt'); $('.chibi', man).getAnimations().forEach((a) => a.cancel()); man.classList.add('bump'); c.after(0.4, () => man.classList.remove('bump')); man.style.left = '0%'; man.style.top = (H - 1) * 100 / H + '%'; host.dataset.me = '0,7'; } }); step -= dt; if (path.length && step <= 0) { step = 0.13; const [px, py] = path[0]; const dx = Math.sign(px - me.x), dy = Math.sign(py - me.y); if (dx) move(dx, 0); else if (dy) move(0, dy); if (me.x === px && me.y === py) path.shift(); } });
  yard.addEventListener('click', (e) => { const r = yard.getBoundingClientRect(), d = e.target.closest('.doc'), o = d ? x.items[d.dataset.i] : { x: Math.floor((e.clientX - r.left) / r.width * W), y: Math.floor((e.clientY - r.top) / r.height * H) }; if (o.x === me.x && o.y === me.y) return put(); path = route(o); });
  const route = (o) => { // 다른 서류를 밟지 않는 길을 찾는다
    const key = (a, b) => a + b * W, from = new Map([[key(me.x, me.y), null]]), q = [[me.x, me.y]], block = new Set(x.items.filter((d) => d.x !== o.x || d.y !== o.y).map((d) => key(d.x, d.y)));
    while (q.length) { const [a, b] = q.shift(); if (a === o.x && b === o.y) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy, k = key(nx, ny); if (nx < 0 || ny < 0 || nx >= W || ny >= H || from.has(k) || block.has(k)) continue; from.set(k, [a, b]); q.push([nx, ny]); } }
    const out = []; let at = [o.x, o.y]; while (at && from.has(key(...at)) && !(at[0] === me.x && at[1] === me.y)) { out.unshift(at); at = from.get(key(...at)); } return out; };
  $('.legend ol', host).addEventListener('click', (e) => { const l = e.target.closest('li'); if (l) $(`.doc[data-i="${l.dataset.i}"]`, host).click(); });
  c.key((e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { path = []; move(...d); return true; } });
  const end = async () => { if (over) return; over = true; timer.stop(); x.items.forEach((o, i) => li[i].classList.add(o.ok ? 'ok' : 'no')); const good = x.items.every((o, i) => o.ok === got.has(i)); c.hit(good); c.face(good ? 'happy' : 'hurt'); await c.wait(0.9); c.done([...got]); };
  const timer = c.bar(x.sec + c.read, end); $('.give', host).addEventListener('click', end); host.dataset.me = '0,7';
};
const CART = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 10h20l6 10v8H6z" fill="#c9654f" stroke="#3a2a28" stroke-width="2" stroke-linejoin="round"/><path d="M27 13l4 7h-7v-7z" fill="#dff3f7"/><circle cx="13" cy="30" r="4" fill="#33333c"/><circle cx="27" cy="30" r="4" fill="#33333c"/></svg>';
