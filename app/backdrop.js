// 이야기의 배경과 날씨. 배경은 직접 그린 480×480 그림이고 가운데 아래쪽을 중심으로 화면에 맞춰 자른다. 바닥선은 y=330
import { $, loop, still } from './ui.js';
import { mixc, lit, dim } from './scene.js';

const R = (x, y, w, h, c, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${o}/>`, P = (d, c, o = '') => `<path d="${d}" fill="${c}" ${o}/>`, L = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`, INK = '#1b1a3a';
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), wob = (i, m) => (i * 7919 + 131) % m;
const TONE = { dawn: ['#f3cfc4', '#f7e3cf', '#6d5f86', 0.12], day: ['#8fc4ec', '#cfe6f5', '#ffffff', 0], windy: ['#9db4cc', '#d5dfe8', '#50607c', 0.1], rain: ['#75879f', '#a3b1c0', '#2f4060', 0.26], storm: ['#2d3557', '#4a5478', '#141a3c', 0.5], dusk: ['#e78a72', '#f8c999', '#6a2f56', 0.2], spark: ['#33406e', '#7d6a8c', '#1c1f4a', 0.42], night: ['#141b42', '#2c3a70', '#10143a', 0.46], boom: ['#0f1538', '#263264', '#10143a', 0.42] };
const dark = (s) => ['night', 'storm', 'spark', 'boom', 'dusk'].includes(s), late = (s) => ['night', 'boom', 'spark', 'storm'].includes(s);
function sky(s, h = 330) { // 띠로 나눈 하늘과 별, 구름
  const [a, b] = TONE[s], n = 7, mid = (t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  let o = seq(n, (i) => R(0, Math.floor(h / n * i), 480, Math.ceil(h / n) + 1, mid(i / (n - 1))));
  if (s === 'night' || s === 'boom') o += seq(46, (i) => R(wob(i, 478), wob(i * 3, 210), i % 5 ? 2 : 3, i % 5 ? 2 : 3, i % 3 ? '#c9d3ff' : '#ffffff'));
  if (s === 'night') o += R(326, 62, 28, 28, '#f4efd2') + R(330, 58, 20, 36, '#f4efd2') + R(322, 66, 36, 20, '#f4efd2') + R(334, 58, 24, 20, mid(0.3));
  if (['day', 'dawn', 'windy', 'rain', 'dusk'].includes(s)) o += seq(5, (i) => { const x = wob(i, 420), y = 40 + i * 38, c = lit(b, s === 'rain' ? 0.12 : 0.5); return R(x, y, 86, 12, c) + R(x + 14, y - 9, 46, 10, c) + R(x + 34, y - 16, 20, 8, c); });
  return o;
}
const town = (s, y = 330) => { const c = late(s) ? '#1d2550' : s === 'dusk' ? '#8a4f68' : '#7f97b4', c2 = late(s) ? '#283263' : s === 'dusk' ? '#a8627a' : '#9db1c9'; return seq(12, (i) => { const h = 34 + wob(i, 58), w = 34 + wob(i, 16); return R(i * 42 - 8, y - h, w, h, i % 2 ? c : c2) + (late(s) ? seq(5, (k) => (wob(i * 5 + k, 3) ? R(i * 42 + 2 + wob(k * 3 + i, 20), y - h + 8 + k * 11, 4, 4, '#ffd980') : '')) : ''); }) + R(70, y - 128, 13, 100, c) + R(96, y - 108, 13, 80, c2); };
const ground = (c, c2, y = 330) => R(0, y, 480, 480 - y, c) + seq(4, (i) => R(0, y + 6 + i * i * 9 + i * 10, 480, 3, c2)) + L(`M240 ${y}L60 480M240 ${y}L420 480`, c2);
function room(w, f, s) { // 정면 벽, 양옆 벽, 천장, 바닥이 있는 방
  const c = dim(w, 0.18), d = dim(w, 0.34); return R(0, 0, 480, 480, w) + P('M0 0H480L404 92H76z', d) + P('M0 0L76 92V330L0 420z', c) + P('M480 0L404 92V330L480 420z', c) + P('M76 330H404L480 420V480H0V420z', f) + seq(7, (i) => L(`M${76 + i * 54.6} 330L${-150 + i * 130} 480`, dim(f, 0.14), 2)) + L('M58 352H422M34 380H446M4 414H476', dim(f, 0.14), 2) + R(76, 318, 328, 12, d) + L('M76 92H404V330H76z', dim(w, 0.5), 2);
}
const glass = (x, y, w, h, s) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${100} ${200} ${w * 1.3} ${h * 1.3}" preserveAspectRatio="none">${sky(s)}${town(s)}</svg>` + L(`M${x} ${y}h${w}v${h}h${-w}zM${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, '#f4f1e6', 6) + L(`M${x - 4} ${y - 4}h${w + 8}v${h + 8}h${-w - 8}z`, INK, 2);
const lamp = (x, y, on) => R(x - 1, 60, 3, y - 60, INK) + P(`M${x - 20} ${y + 14}L${x - 9} ${y}h18l11 14z`, '#3c4664', `stroke="${INK}" stroke-width="2"`) + (on ? R(x - 12, y + 14, 24, 4, '#fff3b8') + P(`M${x - 14} ${y + 18}h28L${x + 88} 420H${x - 88}z`, '#ffe9a0', 'opacity=".16"') : '');
const hat = (x, y, c) => P(`M${x} ${y}v-6h3v-5h4v-3h12v3h4v5h3v6z`, c) + R(x - 3, y, 32, 4, dim(c, 0.2)) + R(x + 11, y - 14, 4, 13, lit(c, 0.4));
const post = (x, y, h, c, w = 9) => R(x, y, w, h, c) + R(x, y, 3, h, lit(c, 0.4)) + R(x + w - 2, y, 2, h, dim(c, 0.35)), pole = (x, y, w, c, h = 8) => R(x, y, w, h, c) + R(x, y, w, 2, lit(c, 0.4)) + R(x, y + h - 2, w, 2, dim(c, 0.35));
const wash = (s, k = 1) => (TONE[s][3] ? R(0, 0, 480, 480, TONE[s][2], `opacity="${TONE[s][3] * k}"`) : ''), cone = (x, y) => P(`M${x} ${y}l9 -26h6l9 26z`, '#e2572f') + P(`M${x + 5} ${y - 13}h14l2 6h-18z`, '#fff') + R(x - 5, y, 34, 5, dim('#e2572f', 0.2));

const SIGN = (x, y) => `<g transform="translate(${x} ${y})"><circle r="25" fill="#fff"/><circle r="22.5" fill="#0b46d8"/>` + P('M-13 -3v-5h3v-5h5v-3h10v3h5v5h3v5z', '#fff') + R(-16, -3, 32, 4, '#fff') + P('M-9 3H9v7l-4 5h-10l-4 -5z', '#fff') + R(-5, 5, 3, 3, '#0b46d8') + R(2, 5, 3, 3, '#0b46d8') + '</g>';
export const signArt = () => `<svg class="signp" viewBox="-27 -27 54 54" role="img" aria-label="파란 바탕에 안전모를 쓴 얼굴이 흰색으로 그려진 둥근 표지"><circle r="26.5" fill="#1b1a3a"/>${SIGN(0, 0)}</svg>`;
const ART = {
  gate(s) { // 정문. 오른쪽 기둥에 지시표지가 있다
    const c = '#c9b7a0', pier = (x) => R(x, 150, 42, 192, c) + R(x, 150, 8, 192, lit(c, 0.3)) + R(x + 34, 150, 8, 192, dim(c, 0.25)) + R(x - 6, 138, 54, 14, dim(c, 0.12)) + seq(7, (i) => R(x, 172 + i * 25, 42, 2, dim(c, 0.2))), sign = `${SIGN(331, 196)}`;
    const bars = (x) => seq(6, (i) => R(x + i * 13, 224, 5, 112, '#3f5270')) + R(x - 2, 232, 76, 6, '#3f5270') + R(x - 2, 316, 76, 6, '#3f5270');
    return sky(s) + town(s) + R(140, 188, 200, 142, '#8a97ab') + P('M140 188L170 160V188L205 160V188L240 160V188L275 160V188L310 160V188H340z', '#6f7d94') + seq(8, (i) => R(152 + i * 23, 206, 14, 18, late(s) ? '#ffd980' : '#d8e6ee')) + R(204, 246, 72, 84, '#59667f') + seq(5, (i) => R(204, 254 + i * 16, 72, 3, '#465168')) + ground('#a9aebb', '#8d93a4') + P('M190 330H290L380 480H100z', '#8b91a3') + seq(4, (i) => R(237 - i, 344 + i * 32, 6 + i * 2, 16, '#f0ead2')) + bars(-22) + bars(50) + bars(356) + bars(428) + pier(128) + pier(310) + wash(s) + sign + (late(s) || s === 'dawn' ? R(424, 96, 6, 240, INK) + R(398, 92, 32, 6, INK) + R(396, 98, 18, 7, '#fff3b8') + P('M396 105h18l40 235h-106z', '#ffe9a0', 'opacity=".18"') : '');
  },
  lounge(s) { // 휴게실: 칠판, 창, 자판기, 식탁
    const n = '#c25b4c'; return room('#dfd3bd', '#a98564', s) + glass(262, 128, 112, 88, s) + R(100, 122, 128, 82, '#7a5a3e') + R(106, 128, 116, 70, '#2f5a4c') + seq(4, (i) => R(126 + i * 20, 146, 5, 30, '#e9efe6')) + R(118, 184, 62, 3, '#e9efe6', 'opacity=".5"') + R(106, 204, 116, 5, '#5b422d') + R(96, 226, 62, 112, n) + R(96, 226, 7, 112, lit(n, 0.3)) + R(106, 236, 42, 42, '#f3ead8') + seq(6, (i) => R(110 + (i % 3) * 13, 240 + Math.floor(i / 3) * 19, 9, 14, ['#3e6fa8', '#d9a53a', '#5c8a5b'][i % 3])) + R(108, 312, 38, 14, INK)
      + wash(s, 0.8) + lamp(240, 104, s !== 'day') + P('M150 392H330L372 432H108z', '#caa070', `stroke="${INK}" stroke-width="2"`) + R(108, 432, 264, 10, '#94683f') + R(124, 442, 12, 38, '#7d5633') + R(344, 442, 12, 38, '#7d5633') + seq(4, (i) => R(156 + i * 48, 396 + (i % 2) * 8, 15, 17, ['#d3121f', '#0b46d8', '#ffd400', '#fff'][i]) + R(171 + i * 48, 400 + (i % 2) * 8, 5, 8, ['#d3121f', '#0b46d8', '#ffd400', '#fff'][i]));
  },
  press(s) { // 프레스 라인. 가운데가 '할멈'
    const m = '#54708a', q = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})">` + R(0, 40, 26, 180, c) + R(94, 40, 26, 180, dim(c, 0.2)) + R(0, 40, 6, 180, lit(c, 0.3)) + R(-8, 0, 136, 48, c) + R(-8, 0, 136, 7, lit(c, 0.35)) + R(-8, 42, 136, 6, dim(c, 0.35)) + R(30, 48, 60, 40, dim(c, 0.35)) + R(36, 88, 48, 22, '#aab6c2') + R(36, 88, 48, 4, '#d8e0e7') + R(26, 152, 68, 20, '#8c99a6') + R(0, 172, 120, 48, dim(c, 0.14)) + '</g>';
    return room('#8f9bab', '#6d7585', s) + seq(3, (i) => R(100 + i * 100, 112, 70, 34, late(s) ? '#26305a' : '#d5e5ef') + L(`M${100 + i * 100} 129h70M${135 + i * 100} 112v34`, '#4d586c', 3)) + q(88, 206, 0.56, '#6f8f86') + q(326, 206, 0.56, '#8c7f6d') + q(180, 134, 1, m) + `<circle cx="322" cy="190" r="34" fill="#3b4d62"/><circle cx="322" cy="190" r="25" fill="${m}"/><circle cx="322" cy="190" r="7" fill="#c9d3dc"/>` + L('M322 166v48M298 190h48', '#3b4d62', 5) + R(206, 148, 62, 20, '#f4f1e6') + seq(4, (i) => R(213 + i * 13, 154, 8, 8, INK)) + R(136, 262, 26, 70, '#c9ced6') + R(140, 268, 18, 14, '#26305a') + R(141, 288, 6, 6, '#d3121f') + R(151, 288, 6, 6, '#3fae6a') + R(145, 302, 8, 8, '#ffd400')
      + wash(s, 0.9) + seq(18, (i) => P(`M${66 + i * 20} 372h10l-7 9h-10z`, '#ffd400')) + lamp(240, 100, true);
  },
  store(s) { // 보호구 창고: 안전모 선반, 장갑, 창가의 도토리
    const shelf = (x, y, w) => R(x, y, w, 7, '#7b5637') + R(x, y + 7, w, 3, '#573a23'), col = ['#f4f1e6', '#ffd400', '#0b46d8', '#d3121f', '#f4f1e6', '#4f9a5d'];
    return room('#c8ad86', '#8b6b4b', s) + R(88, 116, 154, 206, '#a88660') + seq(4, (r) => shelf(88, 166 + r * 48, 154) + (r < 2 ? seq(4, (i) => hat(96 + i * 37, 162 + r * 48, col[(i + r * 2) % 6])) : seq(5, (i) => R(94 + i * 29, 178 + r * 48 - 40, 24, 24, ['#b8875a', '#cfa777'][(i + r) % 2]) + R(100 + i * 29, 186 + r * 48 - 40, 12, 7, '#f7f2e2')))) + glass(272, 124, 104, 106, s) + R(262, 236, 124, 8, '#7b5637') + seq(12, (i) => R(269 + i * 9, 230, 6, 6, '#9a5f2b') + R(269 + i * 9, 227, 6, 3, '#5d3a1b')) + R(270, 258, 110, 5, '#5b422d') + seq(5, (i) => R(275 + i * 21, 263, 14, 22, ['#d8c39c', '#6c8f7a', '#c98c5a'][i % 3]) + R(272 + i * 21, 268, 4, 9, ['#d8c39c', '#6c8f7a', '#c98c5a'][i % 3]))
      + wash(s, 0.7) + lamp(256, 98, s !== 'day') + P('M166 404H314L340 436H140z', '#b98d5d', `stroke="${INK}" stroke-width="2"`) + R(140, 436, 200, 9, '#83592f') + R(206, 408, 50, 20, '#f7f2e2') + L('M231 408v20M212 414h14M212 420h14M237 414h14M237 420h14', '#8d93a4', 2);
  },
  scaff(s) { // 비계 위. 멀리 바다가 보인다
    const p = '#b6bfcc'; return sky(s, 300) + R(0, 246, 480, 60, late(s) ? '#1a2a5c' : '#5f9fc6') + seq(9, (i) => R(wob(i, 440), 254 + (i % 4) * 11, 34, 2, '#ffffff', 'opacity=".5"')) + town(s, 330) + R(0, 330, 480, 150, '#8e9bab') + R(0, 96, 74, 384, '#c4ab93') + seq(6, (i) => R(12, 112 + i * 56, 46, 34, '#6f8296')) + R(74, 96, 7, 384, '#9a836d')
      + seq(4, (i) => post(98 + i * 108, 40, 440, p)) + pole(78, 118, 402, p) + pole(78, 226, 402, '#e8b21f') + pole(78, 276, 402, p, 6) + L('M103 330L211 126M319 126L427 330', '#98a3b3', 5) + R(78, 330, 402, 13, '#c9a36c') + seq(8, (i) => R(78 + i * 52, 330, 2, 13, '#7c5c33')) + R(78, 316, 402, 13, '#dcbf8e') + R(78, 343, 402, 5, '#6b4e2b') + pole(78, 432, 402, p) + seq(4, (i) => R(95 + i * 108, 113, 15, 17, '#6f7c8e') + R(95 + i * 108, 222, 15, 15, '#6f7c8e')) + wash(s, 0.9);
  },
  roof(s) { // 옥상. 강 건너가 보인다
    const p = '#dfe4ea'; return sky(s, 300) + town(s, 292) + R(0, 292, 480, 38, late(s) ? '#1b2b60' : s === 'dusk' ? '#c97f6d' : '#6ea9cb') + seq(12, (i) => R(wob(i, 450), 297 + (i % 4) * 8, 26, 2, late(s) ? '#ffd980' : '#fff', 'opacity=".6"')) + ground('#9b9eab', '#858998', 326) + R(20, 214, 76, 122, '#7d8aa0') + R(20, 214, 76, 8, '#a7b2c4') + R(34, 250, 34, 86, '#48546c') + R(386, 262, 66, 72, '#8fa0b4') + `<ellipse cx="419" cy="262" rx="33" ry="9" fill="#b3c0cf"/>` + R(394, 334, 7, 12, INK) + R(438, 334, 7, 12, INK)
      + seq(6, (i) => post(4 + i * 94, 262, 94, p, 7)) + pole(0, 262, 480, p, 7) + pole(0, 304, 480, p, 5) + R(0, 344, 480, 12, '#e8b21f') + seq(20, (i) => P(`M${i * 26} 344h11l-8 12h-11z`, INK)) + wash(s, 0.85);
  },
  yard(s) { // 하역장: 타워크레인 두 대와 컨테이너
    const T = (x, y, h, c, jib) => seq(Math.floor(h / 18), (i) => L(`M${x} ${y - i * 18}l14 -18M${x + 14} ${y - i * 18}l-14 -18`, c, 2)) + R(x - 2, y - h, 4, h, c) + R(x + 12, y - h, 4, h, c) + (jib ? R(x - 46, y - h - 6, 190, 6, c) + L(`M${x + 7} ${y - h - 34}L${x - 44} ${y - h - 6}M${x + 7} ${y - h - 34}L${x + 140} ${y - h - 6}`, c, 2) + R(x + 3, y - h - 34, 8, 32, c) + R(x - 46, y - h, 26, 16, '#5a6478') + R(x + 16, y - h, 16, 18, '#e9edf2') + R(x + 104, y - h, 2, 74, INK) + R(x + 88, y - h + 74, 34, 12, '#a9723f') : R(x - 8, y - h - 5, 30, 5, c)), box = (x, y, w, h, c) => R(x, y, w, h, c) + R(x, y, w, 4, lit(c, 0.35)) + seq(Math.floor(w / 9), (i) => R(x + 5 + i * 9, y + 8, 3, h - 14, dim(c, 0.18)));
    return sky(s) + town(s) + ground('#b3a894', '#978c79') + T(150, 336, 206, '#d9822b', true) + T(330, 336, 140, '#d9822b', false) + box(40, 290, 92, 46, '#4d86ab') + box(56, 246, 84, 44, '#b9574a') + box(376, 292, 96, 46, '#6f9163') + R(262, 214, 4, 124, '#5a6478') + P(s === 'windy' ? 'M266 214l58 6l-58 20z' : 'M266 214l30 30l-30 18z', '#d3121f') + R(208, 322, 60, 6, '#8c99a6') + R(204, 328, 68, 8, '#74808e') + cone(178, 352) + cone(298, 356) + wash(s);
  },
  pit(s) { // 집수정 앞: 뚜껑이 열린 구멍, 삼각대, 송풍기
    const p = '#c9ced6'; return sky(s, 240) + R(0, 128, 480, 206, '#8b97a8') + seq(10, (i) => R(i * 48, 128, 3, 206, '#76839a')) + R(0, 122, 480, 10, '#66738a') + R(36, 176, 84, 90, '#5d6a80') + seq(5, (i) => R(42, 184 + i * 16, 72, 5, '#48546c')) + L('M0 150H480', '#d9822b', 9) + L('M360 150V334', '#d9822b', 9) + ground('#8f949f', '#7b808d') + P('M178 356H302L330 402H150z', '#0d1024', `stroke="#e8b21f" stroke-width="6"`) + P('M184 362H296L304 376H176z', '#262b4a') + R(232, 362, 4, 38, p) + R(248, 362, 4, 38, p) + seq(3, (i) => R(232, 368 + i * 11, 20, 3, p)) + P('M326 372l74 -14l22 28l-82 18z', '#6c7788', `stroke="${INK}" stroke-width="2"`)
      + L('M240 212L150 410M240 212L330 410M240 212L240 352', p, 6) + R(230, 204, 20, 14, '#e8b21f') + R(86, 368, 46, 34, '#e2a21f') + `<circle cx="109" cy="385" r="13" fill="#48546c"/>` + R(102, 383, 14, 4, p) + L('M132 392C160 440 168 400 184 380', '#e8b21f', 9) + cone(58, 446) + cone(392, 452) + wash(s);
  },
};
export const backdrop = (bg, s) => `<svg viewBox="0 0 480 480">${ART[bg](s)}</svg>`;

// 움직이는 날씨. 160×160 캔버스 한 장에 그리고 배경과 같은 비율로 늘린다. 움직임을 줄인 기기에서는 한 장면만 그린다
const PANE = { store: [91, 42, 34, 34], lounge: [88, 43, 36, 29], press: [0, 0, 0, 0] }; // 방 안에서는 창문으로만 날씨가 보인다
export function weather(cv, s, onFlash, bg = '') {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); if (PANE[bg] && s !== 'rain' || !['rain', 'storm', 'windy', 'spark', 'boom', 'dawn'].includes(s)) return () => {};
  let t = 0, seed = 9, bolt = 1.6, wait = 0.2; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bits = [], put = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }, HUE = [['#ffd400', '#fff3b8'], ['#ff7a6b', '#ffd2c9'], ['#8fb4ff', '#e2ebff'], ['#ffd400', '#fff']];
  const drop = Array.from({ length: s === 'dawn' ? 14 : 60 }, () => [rnd() * W, rnd() * H, 0.7 + rnd() * 0.6]);
  const burst = () => { const x = 45 + rnd() * 70, y = 28 + rnd() * 36, c = HUE[Math.floor(rnd() * 4)], n = 34; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = (i % 2 ? 26 : 15) + rnd() * 4; bits.push([x, y, Math.cos(a) * v, Math.sin(a) * v, 1.7, c[i % 2]]); } };
  if (PANE[bg]) { cv.width = W; g.beginPath(); g.rect(...PANE[bg]); g.clip(); }
  const step = (dt) => {
    t += dt; g.clearRect(0, 0, W, H);
    if (s === 'rain' || s === 'storm') { for (const d of drop) { d[1] += dt * 210 * d[2]; d[0] -= dt * (s === 'storm' ? 70 : 22); if (d[1] > H) { d[1] = -8; d[0] = rnd() * (W + 30); } put(d[0], d[1], 1, s === 'storm' ? 8 : 6, '#dfe8f799'); } bolt -= dt; if (s === 'storm' && bolt < 0) { bolt = 4 + rnd() * 5; onFlash?.(); } }
    if (s === 'windy') for (const [i, d] of drop.entries()) { d[0] += dt * 190 * d[2]; if (d[0] > W) { d[0] = -20; d[1] = rnd() * H; } if (i < 22) put(d[0], d[1] + Math.sin(t * 3 + i) * 3, i % 4 ? 12 : 3, i % 4 ? 1 : 2, i % 4 ? '#ffffff88' : '#8a6a3a'); }
    if (s === 'dawn') for (const d of drop) { d[0] += dt * 4 * d[2]; d[1] -= dt * 3; if (d[1] < 0) d[1] = H; put(d[0] % W, d[1], 1, 1, '#ffffffaa'); }
    if (s === 'spark') { wait -= dt; if (wait < 0) { wait = 0.05 + rnd() * 0.12; for (let i = 0; i < 3; i++) bits.push([116, 104, (rnd() - 0.6) * 60, -20 - rnd() * 40, 0.8, rnd() < 0.5 ? '#ffd980' : '#ff9a4a']); } }
    if (s === 'boom') { wait -= dt; if (wait < 0) { wait = 0.9 + rnd() * 0.7; burst(); } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b[4] -= dt; if (b[4] <= 0) { bits.splice(i, 1); continue; } b[0] += b[2] * dt; b[1] += b[3] * dt; b[3] += dt * (s === 'boom' ? 11 : 120); if (s === 'boom') { b[2] *= 1 - dt; b[3] *= 1 - dt * 0.6; } if (b[4] > 0.4 || Math.floor(t * 16) % 2) put(b[0], b[1], 2, 2, b[5]); }
  };
  for (let i = 0; i < (s === 'boom' ? 22 : 8); i++) step(0.05); return still() ? () => {} : loop((dt) => (cv.isConnected ? step(dt) : null));
}
