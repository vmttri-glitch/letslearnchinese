import { GRAMMAR } from '../data/grammarBank';
import { HSKWord, wordsOf } from '../data/hskService';
import type { SkillKey } from '../types';

export interface Question {
  skill: SkillKey;
  band: number;
  ask: string;
  /** Large text on the card. Hidden for listening questions until answered. */
  show: string;
  showZh: boolean;
  audio?: string;
  sub?: string;
  options: string[];
  optionsZh: boolean;
  answer: number;
  explain: string;
  word?: HSKWord;
}

export type Rng = () => number;
/** Same seed, same questions: both sides of a duel build the round locally from one number. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = <T,>(list: readonly T[], rng: Rng) => list[Math.floor(rng() * list.length)];
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

type WordLike = Pick<HSKWord, 'word' | 'pinyin' | 'meaning' | 'exampleZh' | 'examplePinyin' | 'exampleVi'> & Partial<HSKWord>;

function choices(right: string, pool: string[], rng: Rng) {
  const used = new Set([norm(right)]);
  const wrong: string[] = [];
  for (const p of shuffle(pool, rng)) {
    if (wrong.length === 3) break;
    if (p && !used.has(norm(p))) {
      used.add(norm(p));
      wrong.push(p);
    }
  }
  const options = shuffle([right, ...wrong], rng);
  return { options, answer: options.indexOf(right) };
}

const explainWord = (w: WordLike) => `${w.word} (${w.pinyin}): ${w.meaning}`;
/** Words that mean the same must not appear together as right and wrong answers. */
const others = (w: WordLike, band: number) =>
  wordsOf(band).filter((x) => x.word !== w.word && !norm(x.meaning).split(/[,;/]/).some((m) => norm(w.meaning).split(/[,;/]/).map(norm).includes(norm(m))));

export type Kind = 'meaning' | 'hanzi' | 'pinyin' | 'listen' | 'listenSentence' | 'read' | 'cloze' | 'grammar';

export function wordQuestion(kind: Exclude<Kind, 'grammar'>, w: WordLike, band: number, rng: Rng = Math.random): Question {
  const pool = others(w, band);
  const base = { band, explain: explainWord(w), word: w as HSKWord };
  const sentences = pool.filter((x) => x.exampleZh && x.exampleVi && x.exampleZh.length >= 5);
  if ((kind === 'cloze' && !w.exampleZh?.includes(w.word)) || ((kind === 'read' || kind === 'listenSentence') && !(w.exampleZh && w.exampleVi))) kind = 'meaning';
  switch (kind) {
    case 'hanzi':
      return { ...base, skill: 'vocab', ask: 'Chữ nào mang nghĩa này?', show: w.meaning, showZh: false, optionsZh: true, ...choices(w.word, pool.map((x) => x.word), rng) };
    case 'pinyin': {
      const same = pool.filter((x) => x.word.length === w.word.length);
      return { ...base, skill: 'vocab', ask: 'Đọc thế nào?', show: w.word, showZh: true, optionsZh: false, ...choices(w.pinyin, (same.length > 6 ? same : pool).map((x) => x.pinyin), rng) };
    }
    case 'listen':
      return { ...base, skill: 'listening', ask: 'Bạn nghe thấy từ nào?', show: w.word, showZh: true, audio: w.word, optionsZh: true, ...choices(w.word, pool.map((x) => x.word), rng) };
    case 'listenSentence':
      return { ...base, skill: 'listening', ask: 'Câu vừa nghe nghĩa là gì?', show: w.exampleZh!, showZh: true, audio: w.exampleZh!, optionsZh: false, explain: `${w.exampleZh} (${w.examplePinyin})`, ...choices(w.exampleVi!, sentences.map((x) => x.exampleVi!), rng) };
    case 'read':
      return { ...base, skill: 'reading', ask: 'Câu này nghĩa là gì?', show: w.exampleZh!, showZh: true, optionsZh: false, explain: `${w.exampleZh} (${w.examplePinyin})`, ...choices(w.exampleVi!, sentences.map((x) => x.exampleVi!), rng) };
    case 'cloze': {
      const same = pool.filter((x) => x.word.length === w.word.length && !w.exampleZh!.includes(x.word));
      return { ...base, skill: 'reading', ask: 'Điền từ còn thiếu', show: w.exampleZh!.replace(w.word, '＿＿'), showZh: true, sub: w.exampleVi, optionsZh: true, ...choices(w.word, (same.length > 6 ? same : pool).map((x) => x.word), rng) };
    }
    default:
      return { ...base, skill: 'vocab', ask: 'Từ này nghĩa là gì?', show: w.word, showZh: true, sub: w.pinyin, optionsZh: false, ...choices(w.meaning, pool.map((x) => x.meaning), rng) };
  }
}

export function grammarQuestion(band: number, rng: Rng = Math.random, skip: Set<string> = new Set()): Question {
  const all = GRAMMAR.filter((x) => x.band === band);
  const fresh = all.filter((x) => !skip.has(x.zh));
  const item = pick(fresh.length ? fresh : all, rng);
  skip.add(item.zh);
  const options = shuffle(item.options, rng);
  return { skill: 'grammar', band, ask: 'Chọn từ đúng ngữ pháp', show: item.zh.replace('___', '＿＿'), showZh: true, sub: item.vi, options, optionsZh: true, answer: options.indexOf(item.options[0]), explain: item.point };
}

export function makeRound(band: number, count: number, kinds: Kind[], rng: Rng = Math.random): Question[] {
  const words = shuffle(wordsOf(band), rng);
  const used = new Set<string>();
  return Array.from({ length: count }, (_, i) => {
    const kind = kinds[i % kinds.length];
    return kind === 'grammar' ? grammarQuestion(band, rng, used) : wordQuestion(kind, words[i % words.length], band, rng);
  });
}

const PUNCT = /[，。！？、；：,.!?;:"“”'‘’\s《》（）()…—-]/g;
export const plain = (s: string) => s.replace(PUNCT, '');

/** Split a sentence into word tiles. Returns null when it can't make a fair puzzle. */
export function splitSentence(zh: string): string[] | null {
  const text = plain(zh);
  let tokens: string[];
  if ('Segmenter' in Intl) {
    tokens = [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)].map((s) => s.segment);
  } else {
    tokens = text.match(/.{1,2}/g) ?? [];
  }
  return tokens.length >= 3 && tokens.length <= 9 ? tokens : null;
}

export function orderPuzzles(band: number, count: number, rng: Rng = Math.random) {
  const out: { tokens: string[]; mixed: string[]; word: HSKWord }[] = [];
  for (const word of shuffle(wordsOf(band), rng)) {
    if (out.length === count) break;
    const tokens = word.exampleZh && word.exampleVi ? splitSentence(word.exampleZh) : null;
    if (!tokens) continue;
    let mixed = shuffle(tokens, rng);
    if (mixed.join('') === tokens.join('')) mixed = [...tokens].reverse();
    out.push({ tokens, mixed, word });
  }
  return out;
}
