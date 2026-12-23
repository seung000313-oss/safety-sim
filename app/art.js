// 인물 그림. data/cast.json의 img를 쓴다. calm은 전신, face는 얼굴이고 happy·talk·hurt를 더하면 그 표정에 쓴다
import { esc } from './ui.js';
let cast = {};
export const setCast = (c) => { cast = c; };
export const src = (who, ...keys) => keys.map((k) => cast[who]?.img?.[k]).find(Boolean) ?? '';
export const portrait = (who, { mood = 'calm', name = '', face = false } = {}) => `<img class="who${face ? ' face' : ''}" src="${esc(src(who, ...(face ? [`face-${mood}`, 'face'] : []), mood, 'calm'))}" alt="${esc(name)}" draggable="false">`;
export const chibi = (who) => `<img class="chibi" src="${esc(src(who, 'walk', 'calm'))}" alt="" draggable="false">`;
