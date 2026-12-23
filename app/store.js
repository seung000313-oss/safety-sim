// 저장. 원본과 압축 사본을 함께 두고, 진행 상황 전체를 담은 링크를 만든다
import { clean, empty } from '../core/save.js';
import { pack, unpack } from '../core/pack.js';
const KEY = 'safety-sim:save', BAK = 'safety-sim:bak', HOME = 'https://seung000313-oss.github.io/safety-sim/'; // 링크를 열 곳은 언제나 공개 주소다
let link = '', turn = 0, D = null;
export let failed = false;
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const bytes = (t) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const flow = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
async function squeeze(text) { const u = new TextEncoder().encode(text); try { return 'z' + b64(await flow(u, new CompressionStream('deflate-raw'))); } catch { return 'j' + b64(u); } }
async function open(code) { const u = bytes(code.slice(1)); if (code[0] === 'j') return new TextDecoder().decode(u); if (code[0] !== 'z') throw Error('형식'); return new TextDecoder().decode(await flow(u, new DecompressionStream('deflate-raw'))); }
export async function parse(text) { // 링크, 코드, 옛 코드를 모두 받는다. 읽을 수 없으면 null
  const t = String(text).trim(), m = t.match(/#s=([\w-]+)/) ?? t.match(/^([zj][\w-]{8,})$/);
  try { if (m) return clean(D.bank, D.B, unpack(D.bank, await open(m[1]))); const v = JSON.parse(decodeURIComponent(escape(atob(t)))); return v?.v === 1 ? clean(D.bank, D.B, v) : null; } catch { return null; }
}
export const worth = (S) => Object.keys(S.log).length + Object.keys(S.star).length + Object.keys(S.tale).length + (S.run ? 1 : 0) + S.day - 1;
export function keep(S) { // 저장하고, 누르는 순간 바로 복사할 수 있게 링크를 미리 만들어 둔다
  try { localStorage.setItem(KEY, JSON.stringify(S)); failed = false; } catch { failed = true; }
  const mine = ++turn; link = '';
  return squeeze(pack(D.bank, S)).then((code) => { if (mine !== turn) return; link = `${HOME}#s=${code}`; try { localStorage.setItem(BAK, code); } catch { /* 원본이 남아 있다 */ } });
}
export async function boot(data) {
  D = data; navigator.storage?.persist?.().catch(() => {}); let raw = null, bak = null; try { raw = localStorage.getItem(KEY); bak = localStorage.getItem(BAK); } catch { /* 저장소를 쓸 수 없는 창 */ }
  try { const v = JSON.parse(raw); if (v?.v === 1) return clean(D.bank, D.B, v); } catch { /* 깨졌으면 사본을 쓴다 */ }
  return (bak && await parse(bak)) || empty(D.B);
}
const old = (text) => { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(t); t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 막힌 창 */ } t.remove(); return ok; };
export async function copy(S) { // 복사에 실패하면 링크를 돌려줘 글상자에 보여 준다
  if (!link) await keep(S); const text = link || `${HOME}#s=${await squeeze(pack(D.bank, S))}`;
  try { await navigator.clipboard.writeText(text); return { ok: true, text }; } catch { return { ok: old(text), text }; }
}
