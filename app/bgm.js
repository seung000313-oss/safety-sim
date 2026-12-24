// 배경 음악. 악보는 data/fx.json에 있고 소리는 그때그때 만든다. 곡이 바뀌면 마디 처음부터 잇고, 대사와 효과음이 나올 때 소리를 낮춘다
import { context } from './audio.js';
import { F } from './fx.js';
let on = true, want = '', now = '', bus = null, step = 0, next = 0, timer = null, base = 1;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function note(c, n, at, dur, gain, wave) { const o = c.createOscillator(), g = c.createGain(); o.type = wave; o.frequency.value = hz(n); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(bus); o.onended = () => { o.disconnect(); g.disconnect(); }; o.start(at); o.stop(at + dur + 0.02); }
function tick() {
  const c = context(); if (!on || !want || document.hidden || c?.state !== 'running') return;
  if (!bus) { bus = c.createGain(); bus.gain.value = F.gain * base; bus.connect(c.destination); } if (next < c.currentTime) next = c.currentTime + 0.05;
  while (next < c.currentTime + 0.3) {
    if (now !== want && (step % 8 === 0 || !now)) { now = want; step = 0; } const m = F.music[now], e = 30 / m.bpm, ch = m.chords[Math.floor(step / 8) % 4], k = step % 8, up = m.lead[step % 32];
    if (k % 4 === 0) note(c, ch[0] - 12, next, e * 3.4, 0.9, 'triangle'); if (m.pulse) { if (k % 2 === 0) note(c, ch[0], next, e * 0.7, 0.45, 'sine'); } else note(c, ch[[0, 1, 2, 1][k % 4]], next, e * 1.5, 0.32, 'triangle');
    if (up) note(c, up, next, e * 2.6, m.wave === 'square' ? 0.16 : 0.5, m.wave); if (m.beat && k % 4 === 2) note(c, 96, next, 0.03, 0.12, 'square'); next += e; step++;
  }
}
const run = () => { if (on && want && !timer) timer = setInterval(tick, 100); else if ((!on || !want) && timer) { clearInterval(timer); timer = null; now = ''; } };
const level = (v, sec) => { const c = context(); if (bus) { bus.gain.cancelScheduledValues(c.currentTime); bus.gain.setTargetAtTime(F.gain * v, c.currentTime, sec); } };
export function music(name) { want = F.music[name] ? name : ''; base = 1; level(1, 0.3); run(); }
export function setMusic(v) { on = v; if (!v) level(0, 0.05); else level(base, 0.2); run(); }
export function hold(v) { if (base === v) return; base = v; level(v, 0.12); } // 다음에 바꿀 때까지 낮춰 둔다
export function duck() { const c = context(); if (!bus || !on) return; level(base * F.duck.sfx, 0.02); bus.gain.setTargetAtTime(F.gain * base, c.currentTime + 0.25, 0.2); } // 효과음이 나는 동안만 낮춘다
export const playing = () => ({ on: !!timer, want, now, base });
