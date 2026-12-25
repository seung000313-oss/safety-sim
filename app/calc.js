// 계산 문제에 붙는 공학용 계산기. 아래 단추로 켜고 끈다. 규칙은 core/calc.js가 맡는다
import { $, $$, el, icon, live, anim } from './ui.js';
import { FN, PAD, KEYS, fresh, press, show, line } from '../core/calc.js';
const SAY = { SHIFT: '보조 기능', DEL: '지우기', AC: '모두 지우기', '×': '곱하기', '÷': '나누기', '+': '더하기', '−': '빼기', '=': '계산', '√': '제곱근', '³√': '세제곱근', 'x²': '제곱', 'x³': '세제곱', 'xʸ': '거듭제곱', 'x⁻¹': '역수', 'x!': '계승', '×10ˣ': '십의 거듭제곱 곱하기', Ans: '앞의 답', 'π': '원주율', '%': '퍼센트' }, ALL = [...FN, ...PAD].flat();
const sup = (k) => k.replace('ʸ', '<sup>y</sup>').replace('10ˣ', '10<sup>x</sup>').replace('eˣ', 'e<sup>x</sup>');
const key = ([k, two]) => `<button type="button" data-key="${k}"${two ? ` data-two="${two}"` : ''}${SAY[k] ? ` aria-label="${SAY[k]}"` : ''}>${two ? `<small aria-hidden="true">${sup(two)}</small>` : ''}<span>${sup(k)}</span></button>`;
export function calculator(play, { sfx, onToggle }) {
  let c = fresh(), on = false;
  const bar = el(`<div class="calcbar"><button type="button" class="btn" data-act="calc" aria-expanded="false" aria-controls="calcbox">${icon('calc')}<span>계산기</span></button><output aria-live="off"></output></div>`);
  const box = el(`<div class="calcbox" id="calcbox" role="group" aria-label="공학용 계산기" hidden><div class="calcsee"><i aria-hidden="true"></i><p></p><output></output></div><div class="calcfn">${FN.map(key).join('')}</div><div class="calcpad">${PAD.map(key).join('')}</div></div>`);
  play.classList.add('sums'); play.append(box, bar); const go = $('[data-act=calc]', bar);
  const draw = () => {
    $('p', box).textContent = line(c.t); $('p', box).scrollLeft = 1e5; $('.calcsee i', box).textContent = c.shift ? 'S  D' : 'D'; $('output', box).textContent = c.bad ? '식을 확인하세요' : c.done ? show(c.ans) : c.t.length ? '' : '0'; $('output', bar).textContent = c.done && !on ? show(c.ans) : '';
    box.classList.toggle('two', c.shift); $('[data-key=SHIFT]', box).setAttribute('aria-pressed', String(c.shift)); for (const b of $$('[data-two]', box)) { const n = SAY[c.shift ? b.dataset.two : b.dataset.key]; if (n) b.setAttribute('aria-label', n); else b.removeAttribute('aria-label'); }
  };
  const hit = (k) => { c = press(c, k); sfx(k === '=' && c.done ? 'thud' : 'tick'); draw(); if (k === '=') live($('.calcsee output', box).textContent); };
  const room = () => { const p = $('.paper', play); p.style.maxHeight = ''; if (!on) return; const a = p.getBoundingClientRect(), z = box.getBoundingClientRect(); if (z.left < a.right && z.top < a.bottom) p.style.maxHeight = `${Math.max(72, z.top - a.top - 4)}px`; }; // 켠 동안에도 문제의 숫자를 끝까지 넘겨 볼 수 있다
  const set = (v) => { if (v === on) return; on = v; box.hidden = !v; play.classList.toggle('calc-on', v); go.setAttribute('aria-expanded', String(v)); if (v) { document.activeElement?.blur?.(); anim(box, [{ translate: '0 24px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 140, { fill: 'none' }); } draw(); room(); onToggle(v); };
  go.addEventListener('click', () => { sfx('tick'); set(!on); }); box.addEventListener('click', (e) => { const b = e.target.closest('[data-key]'); if (b) hit(c.shift && b.dataset.two ? b.dataset.two : b.dataset.key); });
  draw();
  return { room, get on() { return on; }, close: () => { set(false); go.disabled = true; }, key(e) { if (!on || e.ctrlKey || e.metaKey || e.altKey) return false; if (e.key === 'Escape') { set(false); go.focus({ preventScroll: true }); return true; } if (e.key === 'Enter' && e.target.closest?.('button')) return false; const k = KEYS[e.key] ?? (ALL.includes(e.key) && e.key.length === 1 ? e.key : null); if (!k) return true; hit(k); return true; } };
}
