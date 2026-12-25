// 이야기 화면: 목록, 대화, 끝난 뒤의 정리. 대본과 진행은 core/story.js가 맡는다
import { $, $$, esc, icon, live, top, el, anim, loop, still, PACE } from './ui.js';
import { portrait, setMood, reactPortrait } from './art.js';
import { pixel, paint } from './scene.js';
import { backdrop, weather, signArt } from './backdrop.js';
import { type } from './stageui.js';
import { enter } from './enter.js';
import { cg } from './cg.js';
import { F, shake, flash } from './fx.js';
import { music, hold } from './bgm.js';
import { gate, opened, look, notes, beats, episode, main, met, acts } from '../core/story.js';

const why = (D, g) => (g.k === 'after' ? `「${episode(D.B, g.id).title}」 끝까지 보기` : g.k === 'star' ? `별 ${g.now} / ${g.need}` : g.k === 'mate' ? `${D.cast[g.who].name} 합류` : `${D.cast[g.who].name} 호감도 ${g.now} / ${g.need}`);
const chapter = (B, ep) => (ep.stage ? `대형 이슈 ${ep.stage}${ep.id.endsWith('o') ? ' 앞' : ' 뒤'}` : main(ep) ? `메인 ${B.story.filter(main).indexOf(ep) + 1}장` : '');
function card(D, S, e) {
  const ok = opened(D.B, S, e.id), t = S.tale[e.id], kind = chapter(D.B, e) || D.cast[e.who[0]].name;
  const art = `<div class="cv">${pixel(`tale-${e.id}`, backdrop(...e.cover), 480, 480, 'px')}<div class="cvw">${ok ? e.who.map((m) => portrait(m, { mood: e.face })).join('') : icon('lock')}</div></div>`;
  return ok ? `<button class="tcard" data-go="story:${e.id}">${art}<span class="tx"><small>${kind}</small><b>${esc(e.title)}</b><small>${t?.now ? '이어 보기' : t?.ends ? '다시 보기' : '새 이야기'}</small></span></button>` : `<div class="tcard shut3">${art}<div class="tx"><small>${kind}</small><b>${esc(e.title)}</b><ul>${gate(D.B, S, e.id).map((g) => `<li class="${g.ok ? 'ok' : ''}">${icon(g.ok ? 'ok' : 'lock')}${why(D, g)}</li>`).join('')}</ul></div></div>`;
}
export function list(D, S) {
  top('<h1>이야기</h1>'); setTimeout(() => { const r = $('.p-tales'); if (r) paint(r); });
  const own = D.B.story.filter((e) => !main(e)), mine = own.filter((e) => met(D.B, S, e)), rest = own.length - mine.length, put = (l) => `<div class="tales">${l.map((e) => card(D, S, e)).join('')}</div>`;
  const issues = D.B.scenes.filter((e) => opened(D.B, S, e.id)), seen = D.B.meet.filter((e) => met(D.B, S, e)), first = seen.length ? `<h2 class="sh">첫 만남 ${seen.length} / ${D.B.meet.length}</h2><div class="mets">${seen.map((e) => `<button class="met" data-go="story:${e.id}" style="--z:${D.cast[e.who[0]].tint}">${portrait(e.who[0], { face: true })}<span><b>${esc(e.title)}</b><small>${D.cast[e.who[0]].name}${S.tale[e.id]?.ends ? '' : ' · 새 이야기'}</small></span></button>`).join('')}</div>` : '';
  return `<h2 class="sh">메인</h2>${put(D.B.story.filter(main))}${issues.length ? `<h2 class="sh">대형 이슈 ${D.B.crisis.filter((c) => S.star[`b${c.stage}`]).length} / ${D.B.crisis.length}</h2>${put(issues)}` : ''}<h2 class="sh">동료 ${mine.length} / ${own.length}</h2>${put(mine)}${rest ? `<p class="more3">${icon('lock')}합류 전 동료 ${rest}명</p>` : ''}${first}`;
}
let off = null;
export const stop = () => { off?.(); off = null; };
const TUNE = { dawn: 'calm', day: 'calm', boom: 'calm', dusk: 'warm', night: 'warm', spark: 'tense', rain: 'warm', windy: 'tense', storm: 'tense' };
export function play(root, { D, id, get, next, choose, skip, onEnd, sfx }) {
  const ep = episode(D.B, id); top(`<h1>${esc(ep.title)}</h1>`); let dead = false, bg = '', sky = '', place = '', pic = '', wx = () => {}, full = null, busy = 0, auto = false, wait = 0; const cast = new Map(); let previousSpeaker = '';
  root.innerHTML = `<section class="tale"><div class="bd" aria-hidden="true"></div><canvas class="wx" width="160" height="160" aria-hidden="true"></canvas><div class="acts3" aria-hidden="true"></div><div class="evcg" aria-hidden="true" hidden></div><div class="dip" aria-hidden="true"></div><div class="white" aria-hidden="true"></div><div class="talkbox"><b id="nm"></b><p id="line"></p><div class="tools"><button data-k="log">${icon('book')}지난 대사</button><button data-k="auto" aria-pressed="false">${icon('auto')}자동</button>${get().tale[id].ends || id.startsWith('m-') ? `<button data-k="skip">${icon('right')}건너뛰기</button>` : ''}<button class="nx" data-k="next">다음</button></div></div></section>`;
  const box = $('.tale', root), stage = $('.acts3', root), white = () => { if (!still()) anim($('.white', root), [{ opacity: 0.85 }, { opacity: 0 }], 420); sfx('crack'); };
  off = () => { dead = true; wx(); clock(); full?.(); }; const clock = loop((dt) => { if (!auto || dead || $('.cover', root)) return; wait -= dt; if (wait <= 0) go(); });
  const scene = (v) => { const key = v.bg + v.sky; if (key === bg) return; const first = !bg; bg = key; wx(); const host = $('.bd', root), n = el(pixel(`bd-${key}`, backdrop(v.bg, v.sky), 480, 480, 'px')); host.append(n); paint(host); wx = weather($('.wx', root), v.sky, () => white(), v.bg); const old = [...host.children].slice(0, -1); if (first) { place = v.bg; sky = v.sky; music(TUNE[v.sky]); return; } music(TUNE[v.sky]); const how = v.bg === place ? 'dissolve' : v.sky === sky ? 'wipe' : 'fade'; place = v.bg; sky = v.sky; box.dataset.cut = how; // 같은 곳에서 시간이 흐르면 겹쳐 바뀌고, 곳만 바뀌면 밀어내고, 둘 다 바뀌면 어두워졌다 밝아진다
    if (how === 'fade') anim($('.dip', root), [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], 1000, { easing: 'linear' });
    anim(n, how === 'wipe' ? [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }] : how === 'fade' ? [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.31 }, { opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], how === 'wipe' ? 380 : 1000, how === 'wipe' ? {} : { easing: 'linear' }).then(() => { old.forEach((e) => e.remove()); }); };
  const still2 = (v, l) => { // 이벤트 CG와 카메라. 새로고침해도 같은 그림이 나온다
    if (v.cg !== pic) { pic = v.cg; const h = $('.evcg', root); h.hidden = !pic; h.innerHTML = pic ? cg(pic) : ''; box.classList.toggle('oncg', !!pic); if (pic) { paint(h); anim(h, [{ opacity: 0 }, { opacity: 1 }], 500); } }
    const i = v.on.indexOf(v.beat[0]), n = v.on.length; box.style.setProperty('--cam', i < 0 || n < 2 ? 0 : (i / (n - 1) * 2 - 1).toFixed(2)); // 말하는 사람 쪽으로 카메라가 조금 움직인다
    box.classList.toggle('out', l.includes('out')); for (const [m, e] of cast) e.classList.toggle('sil', l.includes('sil') || l.includes(`sil:${m}`));
    if (l.includes('quake')) { shake($('.bd', root), F.shake.quake); shake(stage, F.shake.quake * 1.5); shake($('.evcg', root), F.shake.quake); }
    if (l.includes('up')) for (const [e, k] of [[$('.bd', root), 9], [stage, 16], [$('.evcg', root), 9]]) if (!still()) anim(e, [{ translate: `0 ${-k}%` }, { translate: '0 0' }], 1500, { fill: 'none', easing: 'cubic-bezier(.3,0,.2,1)' });
    if (l.includes('red')) flash(box, '#d3121f', 420); const s = l.find((t) => t.startsWith('snd:')); if (s) sfx(s.slice(4)); hold(l.includes('hush') ? F.duck.hush : F.duck.say);
  };
  const people = (v, who, act) => { let born = null; box.dataset.n = v.on.length; // 말하는 사람을 앞으로 내고 나머지는 어둡게 둔다
    for (const [m, e] of cast) if (!v.on.includes(m)) { cast.delete(m); anim(e, [{ opacity: 1 }, { opacity: 0 }], 200).then(() => e.remove()); }
    v.on.forEach((m, i) => { const x = (i + 1) / (v.on.length + 1) * 100, mood = v.mood[m] ?? 3; let e = cast.get(m);
      if (!e) {
        e = el(`<div class="act" data-m="${m}"><div class="pose">${portrait(m, { mood, name: D.cast[m].name })}</div></div>`);
        e.style.setProperty('--x', `${x}%`); e.style.setProperty('--idle-delay', `${-i * .7}s`);
        cast.set(m, e); stage.append(e);
        if (ep.id === `m-${m}`) born = e;
        else anim(e, [{ opacity: 0, translate: `${i ? 28 : -28}px 2px` }, { opacity: 1, translate: '0 0' }], 320, { fill: 'none', easing: 'cubic-bezier(.21,.72,.32,1)' });
      } else setMood($('.pose .who', e), m, mood);
      e.style.setProperty('--x', `${x}%`); e.classList.toggle('dim', !!who && who !== m); e.classList.toggle('say', who === m);
    });
    if (who && who !== previousSpeaker && !born && !act.includes('hop') && !act.includes('shake')) {
      reactPortrait($('.pose .who', cast.get(who)));
    }
    previousSpeaker = who;
    if (born) { busy = performance.now() + enter(box, ep.who[0], $('.pose', born), sfx); }
    const on = (k) => act.includes(k); box.classList.toggle('near', on('near')); if (on('flash')) white(); if (who && act.length) { const e = cast.get(who) && $('.pose', cast.get(who)); if (on('hop') && e) { anim(e, [{ translate: '0 0' }, { translate: '0 1%', offset: .14 }, { translate: '0 -3.8%', offset: .52 }, { translate: '0 0', offset: .85 }, { translate: '0 0' }], 320, { fill: 'none', easing: 'cubic-bezier(.22,.58,.4,1)' }); sfx('hop'); } if (on('shake') && e) { anim(e, [0, -2, 2, -1.2, 0.6, 0].map((x) => ({ translate: `${x}% 0` })), 320, { fill: 'none' }); sfx('thud'); } }
  };
  const draw = () => {
    if (dead) return; const v = look(D.B, get(), id); if (!v) { stop(); return onEnd(); } if (v.beat.bg) { next(); return draw(); }
    full = null; $('.opts', root)?.remove(); scene(v); const b = v.beat, ask = !!b.ask, who = ask ? '' : b[0], text = ask ? b.ask : b[1]; const l = acts(b); people(v, who, l); still2(v, l);
    box.classList.toggle('asking', ask); $('#nm', root).textContent = who ? D.cast[who].name : ask ? '선택' : ''; $('#nm', root).hidden = !who && !ask; box.style.setProperty('--z', who ? D.cast[who].tint : '#fff'); $('#line', root).className = who || ask ? '' : 'nar'; live(who ? `${D.cast[who].name}. ${text}` : text);
    const slow = l.includes('slow') ? 0.4 : 1, rest = l.includes('hush') ? 0.7 : 0; full = type(root, '#line', text, { slow, hold: rest }); wait = rest + text.length / 26 / slow + 1.3 + text.length * 0.035;
    if (ask) { full(); busy = performance.now() + 380 / PACE; $('.talkbox', root).insertAdjacentHTML('beforebegin', `<div class="opts" role="group" aria-label="${esc(b.ask)}">${b.pic ? signArt() : ''}${b.opts.map((o, i) => `<button class="btn" data-o="${i}">${esc(o.t)}</button>`).join('')}</div>`); }
  };
  const typing = () => { const e = $('#line', root); return e.textContent !== e.getAttribute('aria-label'); };
  const go = () => { if (dead || (box.classList.contains('enter') && performance.now() < busy) || $('.opts', root)) return; if (typing()) return full?.(); full?.(); next(); draw(); };
  const past = () => { const S = get(), n = S.tale[id].now, l = beats(ep, n).slice(0, n.n + 1); root.insertAdjacentHTML('beforeend', `<div class="cover"><div class="card brief logs" role="dialog" aria-modal="true" aria-label="지난 대사"><h2>지난 대사</h2><div class="logl" tabindex="0">${l.map((b) => (b.bg ? '' : b.ask ? `<p class="lq">${esc(b.ask)}${b.pick === undefined ? '' : `<b>${esc(b.opts[b.pick].t)}</b>`}</p>` : `<p>${b[0] ? `<b>${D.cast[b[0]].name}</b>` : ''}${esc(b[1])}</p>`)).join('')}</div><button class="btn pri" data-act="stay">닫기</button></div></div>`); const g = $('.logl', root); g.scrollTop = g.scrollHeight; $('.cover [data-act=stay]', root).focus({ preventScroll: true }); };
  box.addEventListener('click', (e) => {
    const o = e.target.closest('[data-o]'), k = e.target.closest('[data-k]')?.dataset.k;
    if (o) { if (performance.now() < busy) return; choose(Number(o.dataset.o)); sfx('tap'); return draw(); }
    if (k === 'log') return past(); if (k === 'auto') { auto = !auto; wait = 0.6; e.target.closest('button').setAttribute('aria-pressed', String(auto)); return; } if (k === 'skip') { full?.(); skip(); return draw(); }
    go();
  });
  draw(); $('.nx', root).focus({ preventScroll: true });
}
export function end(D, S, id, was) { // 끝난 뒤: 오른 호감도와 이야기에 나온 기준
  const ep = episode(D.B, id), more = D.B.story.find((e) => e !== ep && opened(D.B, S, e.id) && !S.tale[e.id]?.ends), up = ep.who.filter((m) => (S.bond[m] ?? 0) > (was[m] ?? 0)); top(`<h1>${esc(ep.title)}</h1>`); music('warm');
  return `<div class="tend"><p class="fin">${chapter(D.B, ep) || D.cast[ep.who[0]].name} 끝</p><div class="tfig n${ep.who.length}">${ep.who.map((m) => portrait(m, { mood: S.tale[id].ends && ep.who.length === 1 ? 5 : 3, name: D.cast[m].name })).join('')}</div>${up.length ? `<p class="unlock">${icon('heart')}호감도 ${up.map((m) => `${D.cast[m].name} +${S.bond[m] - (was[m] ?? 0)}`).join(', ')}</p>` : ''}<h2 class="sh">이야기에 나온 기준</h2><dl class="facts">${notes(ep).map((n) => `<div><dt>${esc(n.a)}</dt><dd>${esc(n.note)}</dd></div>`).join('')}</dl><div class="foot">${more ? `<button class="btn" data-act="back">목록</button><button class="btn pri" data-act="tale" data-id="${more.id}">다음 이야기</button>` : '<button class="btn pri" data-act="back">목록</button>'}</div></div>`;
}
