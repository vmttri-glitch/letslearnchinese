import type { Fighter, Profile, User } from '../types';
import type { Look } from '../ui/Character';
import { battleStats, charLevel } from './skills';
import type { Kind } from './questions';

export const HP = 100;
export const ROUNDS = 15;
export const TURN_SECONDS = 14;
/** An opponent this quiet has left: an active one moves on at least every TURN_SECONDS. */
export const GONE_AFTER = 45_000;
export const DUEL_KINDS: Kind[] = ['meaning', 'grammar', 'hanzi', 'cloze', 'pinyin'];

export const fighterOf = (user: User, p: Profile): Fighter => ({
  uid: user.id,
  name: p.displayName,
  avatar: p.avatar,
  level: charLevel(p.skills),
  rating: p.arena.rating,
  ...battleStats(p.skills),
  idx: 0,
  correct: 0,
  combo: 0,
  damage: 0,
  done: false,
  quit: false,
});

/** One answer. Right answers hit, fast ones hit harder, and every third in a row is a critical. */
export function strike(f: Fighter, right: boolean, secondsLeft: number): Fighter {
  const combo = right ? f.combo + 1 : 0;
  const hit = right ? f.attack + Math.round((Math.max(0, secondsLeft) / TURN_SECONDS) * 5) + (combo % 3 === 0 ? f.crit : 0) : 0;
  const idx = f.idx + 1;
  return { ...f, idx, combo, correct: f.correct + (right ? 1 : 0), damage: f.damage + hit, done: idx >= ROUNDS };
}

export const isOver = (a: Fighter, b: Fighter) => a.quit || b.quit || a.damage >= HP || b.damage >= HP || (a.done && b.done);
export function verdict(me: Fighter, foe: Fighter): 'win' | 'lose' | 'draw' {
  if (foe.quit !== me.quit) return foe.quit ? 'win' : 'lose';
  return me.damage === foe.damage ? 'draw' : me.damage > foe.damage ? 'win' : 'lose';
}
export function eloChange(mine: number, theirs: number, r: 'win' | 'lose' | 'draw') {
  const expected = 1 / (1 + 10 ** ((theirs - mine) / 400));
  return Math.round(28 * ((r === 'win' ? 1 : r === 'draw' ? 0.5 : 0) - expected));
}

export interface Boss { band: number; name: string; zh: string; line: string; look: Look; accuracy: number; pace: [number, number] }
/** Face colours follow opera convention: red is loyal, black is upright, white is cunning, blue is fierce, yellow is ruthless. */
export const BOSSES: Boss[] = [
  { band: 1, name: 'Tôn Ngộ Không', zh: '孙悟空', line: 'Lão Tôn nhường ngươi ra chiêu trước!', look: { role: 'hau', paint: 1, color: '#f2b01e' }, accuracy: 0.55, pace: [6, 11] },
  { band: 2, name: 'Đậu Nhĩ Đôn', zh: '窦尔敦', line: 'Mặt xanh này chưa ngán ai bao giờ.', look: { role: 'tinh', paint: 1, color: '#2f62b8' }, accuracy: 0.6, pace: [6, 10] },
  { band: 3, name: 'Tào Tháo', zh: '曹操', line: 'Thà ta phụ người, nào để người thắng ta.', look: { role: 'tinh', paint: 2, color: '#f4f1ea' }, accuracy: 0.66, pace: [5, 10] },
  { band: 4, name: 'Bao Công', zh: '包拯', line: 'Đúng sai rõ ràng. Trả lời đi!', look: { role: 'tinh', paint: 0, color: '#23262b' }, accuracy: 0.72, pace: [5, 9] },
  { band: 5, name: 'Quan Vũ', zh: '关羽', line: 'Một đao này, ngươi đỡ nổi không?', look: { role: 'tinh', paint: 1, color: '#c8202b' }, accuracy: 0.78, pace: [4, 9] },
  { band: 6, name: 'Điển Vi', zh: '典韦', line: 'Vào được cửa này rồi hãy nói chuyện.', look: { role: 'tinh', paint: 2, color: '#e0a81c' }, accuracy: 0.84, pace: [4, 8] },
];
export const bossFighter = (b: Boss): Fighter => ({
  uid: 'bot',
  name: b.name,
  avatar: { role: 'tinh', paint: 0, color: '#23262b' },
  level: b.band * 10,
  rating: 900 + b.band * 100,
  attack: 9 + Math.round(b.band / 2),
  crit: 6,
  idx: 0,
  correct: 0,
  combo: 0,
  damage: 0,
  done: false,
  quit: false,
});
