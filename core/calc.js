// 공학용 계산기의 규칙. 키 배열과 계산 순서는 흔한 공학용 계산기(자연수식 표시 이전의 한 줄 입력)를 따른다. 각도는 도(°)다
// 순서: 괄호와 함수, 뒤에 붙는 것(² ⁻¹ ! % ×10ˣ), 거듭제곱, 음수, 생략한 곱셈, × ÷, + −
export const FN = [['SHIFT'], ['x⁻¹', 'x!'], ['√', '³√'], ['x²', 'x³'], ['xʸ'], ['log', '10ˣ'], ['ln', 'eˣ'], ['sin', 'sin⁻¹'], ['cos', 'cos⁻¹'], ['tan', 'tan⁻¹'], ['(', '%'], [')', 'e']];
export const PAD = [['7'], ['8'], ['9'], ['DEL'], ['AC'], ['4'], ['5'], ['6'], ['×'], ['÷'], ['1'], ['2'], ['3'], ['+'], ['−'], ['0'], ['.'], ['×10ˣ', 'π'], ['Ans'], ['=']];
const R = Math.PI / 180, near0 = (v) => (Math.abs(v) < 1e-15 ? 0 : v), fact = (n) => { if (!Number.isInteger(n) || n < 0 || n > 69) return NaN; let v = 1; for (let i = 2; i <= n; i++) v *= i; return v; };
const CALL = { 'sin(': (v) => near0(Math.sin(v * R)), 'cos(': (v) => near0(Math.cos(v * R)), 'tan(': (v) => (Math.abs(v % 180) === 90 ? NaN : near0(Math.tan(v * R))), 'sin⁻¹(': (v) => Math.asin(v) / R, 'cos⁻¹(': (v) => Math.acos(v) / R, 'tan⁻¹(': (v) => Math.atan(v) / R, 'log(': Math.log10, 'ln(': Math.log, '√(': Math.sqrt, '³√(': Math.cbrt };
const POST = { '²': (v) => v * v, '³': (v) => v ** 3, '⁻¹': (v) => 1 / v, '!': fact, '%': (v) => v / 100 }, CONST = { π: Math.PI, e: Math.E };
const PUT = { ...Object.fromEntries(Object.keys(CALL).map((k) => [k.slice(0, -1), k])), 'x⁻¹': '⁻¹', 'x!': '!', 'x²': '²', 'x³': '³', 'xʸ': '^', '10ˣ': '10^', 'eˣ': 'e^', '×10ˣ': '×10^' };
const MAX = 60, num = (k) => /^[\d.]+$/.test(k ?? ''), needs = (k) => ['+', '−', '×', '÷', '^', '×10^'].includes(k) || k in POST; // 앞에 값이 있어야 하는 것
export const fresh = () => ({ t: [], ans: 0, done: false, bad: false, shift: false });
export function value(t, ans = 0) { // 틀린 식이면 null. 닫지 않은 괄호는 끝에서 닫힌 것으로 본다
  const l = []; for (const k of t) num(k) && num(l.at(-1)) ? l[l.length - 1] += k : l.push(k);
  let i = 0; const bad = () => { throw Error('식'); }, close = () => { if (l[i] === ')') i++; else if (i < l.length) bad(); };
  const minus = (f) => (l[i] === '−' ? (i++, -minus(f)) : f());
  const atom = () => {
    const k = l[i++]; if (num(k)) return k.split('.').length > 2 || k === '.' ? bad() : Number(k); if (k in CONST) return CONST[k]; if (k === 'Ans') return ans;
    if (k === '(' || k in CALL) { const v = sum(); close(); return k === '(' ? v : CALL[k](v); } if (k === '10^' || k === 'e^') return (k === 'e^' ? Math.E : 10) ** minus(post); return bad();
  };
  const post = () => { let v = atom(); for (;;) { if (l[i] in POST) v = POST[l[i++]](v); else if (l[i] === '×10^') { i++; v = Number(`${v}e${minus(atom)}`); } else return v; } };
  const pow = () => { let v = post(); while (l[i] === '^') { i++; v **= minus(post); } return v; };
  const join = () => { let v = minus(pow); while (i < l.length && !['+', '−', '×', '÷', ')', '^'].includes(l[i])) v *= pow(); return v; }; // 2π처럼 붙여 쓴 곱셈은 ÷보다 먼저 묶는다
  const mul = () => { let v = join(); while (l[i] === '×' || l[i] === '÷') v = l[i++] === '×' ? v * join() : v / join(); return v; };
  const sum = () => { let v = mul(); while (l[i] === '+' || l[i] === '−') v = l[i++] === '+' ? v + mul() : v - mul(); return v; };
  try { const v = sum(); return i === l.length && Number.isFinite(v) ? v : null; } catch { return null; }
}
export function press(c, k) { // 키 하나를 누른 다음 상태. SHIFT는 다음 키 하나에만 듣는다
  if (k === 'SHIFT') return { ...c, shift: !c.shift }; c = { ...c, shift: false }; if (k === 'AC') return { ...c, t: [], done: false, bad: false };
  if (k === 'DEL') return { ...c, t: c.t.slice(0, -1), done: false, bad: false }; // 계산한 뒤에는 방금 식을 고친다
  if (k === '=') { if (!c.t.length) return c; const v = value(c.t, c.ans); return v === null ? { ...c, bad: true, done: false } : c.done ? c : { ...c, ans: v, done: true, bad: false }; }
  const put = PUT[k] ?? k; let t = c.done ? [] : c.t; if (!t.length && needs(put) && (put !== '−' || c.done)) t = ['Ans'];
  if (['+', '×', '÷'].includes(put) && ['+', '−', '×', '÷'].includes(t.at(-1))) t = t.slice(0, -1); // 연산을 고쳐 누르면 마지막 것만 남긴다
  if (t.length >= MAX) return c; return { ...c, t: [...t, put], done: false, bad: false };
}
const comma = (s) => { const [a, b] = s.split('.'); return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b === undefined ? '' : '.' + b); }, SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function show(v) { // 유효숫자 10자리
  if (v === null || v === undefined) return ''; const n = Number(v.toPrecision(10)), a = Math.abs(n); if (a !== 0 && (a >= 1e12 || a < 1e-6)) { const [m, e] = n.toExponential().split('e'); return `${m.replace('-', '−')}×10${e.replace('+', '').replace('-', '⁻').replace(/\d/g, (d) => SUP[d])}`; }
  const s = a && a < 1 ? a.toFixed(Math.min(16, 9 - Math.floor(Math.log10(a)))).replace(/\.?0+$/, '') : String(a); return (n < 0 ? '−' : '') + comma(s);
}
export const line = (t) => { const l = []; for (const k of t) num(k) && num(l.at(-1)) ? l[l.length - 1] += k : l.push(k); return l.map((k) => (num(k) ? comma(k) : k)).join(''); };
export const KEYS = { '*': '×', x: '×', '/': '÷', '-': '−', Enter: '=', Backspace: 'DEL', Delete: 'AC', '^': 'xʸ', '!': 'x!', p: 'π' }; // 자판에서 쓰는 글쇠
