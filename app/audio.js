let ctx = null, on = true;
export const context = () => ctx;
let hear = null; export const onSfx = (fn) => { hear = fn; }; // 효과음이 날 때 배경 음악을 낮추게 알린다
export const setSound = (v) => { on = v; if (ctx) (v ? ctx.resume() : ctx.suspend()); };
export function unlock() { // iOS는 첫 터치 안에서만 소리를 켤 수 있다
  if (!on) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state === 'suspended') ctx.resume();
}
function play(node, gain, dur) {
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(g).connect(ctx.destination);
  node.onended = () => { node.disconnect(); g.disconnect(); }; // 안 떼면 오래 켠 휴대폰에서 메모리가 쌓인다
  node.start(t); node.stop(t + dur);
}
function tone(freq, to, dur, gain = 0.2, type = 'sine') {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
  play(o, gain, dur);
}
let noiseBuf = null;
function noise(dur, gain) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  play(s, gain, dur);
}
const SFX = {
  boom: () => { tone(90, 34, 0.5, 0.5); noise(0.3, 0.16); },
  alarm: () => { for (const d of [0, 260, 520]) setTimeout(() => ctx && on && tone(d % 520 ? 660 : 880, d % 520 ? 640 : 860, 0.2, 0.1, 'square'), d); },
  whistle: () => { tone(2100, 2300, 0.3, 0.08, 'triangle'); },
  click: () => { tone(1500, 500, 0.04, 0.16, 'square'); tone(240, 120, 0.09, 0.25); },
  tap: () => tone(520, 640, 0.07, 0.08),
  good: () => tone(660, 990, 0.16, 0.16, 'triangle'),
  bad: () => { tone(220, 110, 0.28, 0.22, 'square'); },
  thud: () => { tone(150, 60, 0.12, 0.45); noise(0.05, 0.12); },
  shutter: () => { noise(0.05, 0.25); tone(1400, 700, 0.05, 0.12, 'square'); },
  hop: () => tone(420, 880, 0.12, 0.12, 'triangle'),
  tick: () => tone(740, 780, 0.05, 0.08),
  low: () => tone(392, 392, 0.22, 0.14, 'triangle'),
  high: () => tone(587, 587, 0.22, 0.14, 'triangle'),
  turn: () => tone(300, 900, 0.14, 0.14, 'square'),
  pull: () => { tone(180, 260, 0.14, 0.25, 'sawtooth'); },
  crack: () => { noise(0.12, 0.3); tone(900, 200, 0.1, 0.12, 'square'); },
  steam: () => noise(0.32, 0.16),
  roll: () => { noise(0.25, 0.06); tone(300, 200, 0.3, 0.06); },
  win2: () => tone(440, 880, 0.22, 0.16, 'triangle'),
  miss: () => tone(260, 160, 0.2, 0.14, 'triangle'),
  win: () => { tone(523, 784, 0.2, 0.16, 'triangle'); setTimeout(() => ctx && on && tone(784, 1046, 0.35, 0.16, 'triangle'), 170); },
};
const LOUD = ['good', 'bad', 'thud', 'boom', 'alarm', 'crack', 'win', 'win2', 'whistle', 'click'];
export const sfx = (name) => { if (on && ctx && ctx.state === 'running' && SFX[name]) { if (LOUD.includes(name)) hear?.(); SFX[name](); } };
