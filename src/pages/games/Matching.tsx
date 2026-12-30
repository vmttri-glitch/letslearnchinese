import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HSKWord } from '../../data/hskService';
import { playSound, speak } from '../../lib/audio';
import { shuffle } from '../../lib/questions';
import { Progress } from '../../ui/bits';
import type { GameProps } from './types';

const PER_ROUND = 6;

/** Rounds of distinct meanings, so no hanzi could honestly match two cards. */
function deal(words: HSKWord[], rounds: number) {
  const pool = shuffle(words);
  const out: { left: HSKWord[]; right: HSKWord[] }[] = [];
  while (out.length < rounds && pool.length) {
    const seen = new Set<string>();
    const left: HSKWord[] = [];
    for (let i = 0; i < pool.length && left.length < PER_ROUND; ) {
      const m = pool[i].meaning.toLowerCase().trim();
      if (seen.has(m)) i++;
      else {
        seen.add(m);
        left.push(...pool.splice(i, 1));
      }
    }
    if (left.length < 2 && out.length) break;
    out.push({ left, right: shuffle(left) });
  }
  return out;
}

export default function Matching({ words, onDone }: GameProps) {
  const [rounds] = useState(() => deal(words, 3));
  const [r, setR] = useState(0);
  const [a, setA] = useState<string | null>(null);
  const [b, setB] = useState<string | null>(null);
  const [made, setMade] = useState<string[]>([]);
  const [wrong, setWrong] = useState<[string, string] | null>(null);
  const [lines, setLines] = useState<{ id: string; x1: number; y1: number; x2: number; y2: number }[]>([]);
  const board = useRef<HTMLDivElement>(null);
  const stats = useRef({ score: 0, correct: 0, tries: 0, missed: new Map<string, HSKWord>(), last: Date.now() });
  const { left, right } = rounds[r];
  const total = rounds.reduce((n, x) => n + x.left.length, 0);

  useEffect(() => {
    if (!a || !b || wrong) return;
    const s = stats.current;
    s.tries++;
    if (a === b) {
      const seconds = (Date.now() - s.last) / 1000;
      s.last = Date.now();
      s.correct++;
      s.score += 60 + Math.max(0, Math.round(40 - seconds * 5));
      playSound('correct');
      speak(left.find((w) => w.id === a)!.word);
      setMade((m) => [...m, a]);
      setA(null);
      setB(null);
    } else {
      playSound('wrong');
      s.score = Math.max(0, s.score - 15);
      const w = left.find((x) => x.id === a)!;
      s.missed.set(w.id, w);
      setWrong([a, b]);
      const t = setTimeout(() => {
        setWrong(null);
        setA(null);
        setB(null);
      }, 650);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b]);

  useEffect(() => {
    if (made.length < left.length) return;
    const t = setTimeout(() => {
      if (r + 1 < rounds.length) {
        setMade([]);
        setR(r + 1);
      } else {
        const s = stats.current;
        onDone({ score: s.score, correct: total - s.missed.size, total, missed: [...s.missed.values()] });
      }
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [made]);

  useLayoutEffect(() => {
    const measure = () => {
      const box = board.current!.getBoundingClientRect();
      setLines(
        made.flatMap((id) => {
          const l = board.current!.querySelector(`[data-l="${id}"]`)?.getBoundingClientRect();
          const q = board.current!.querySelector(`[data-r="${id}"]`)?.getBoundingClientRect();
          return l && q ? [{ id, x1: l.right - box.left, y1: l.top + l.height / 2 - box.top, x2: q.left - box.left, y2: q.top + q.height / 2 - box.top }] : [];
        }),
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [made, r]);

  const look = (id: string, side: 0 | 1) => {
    if (made.includes(id)) return '!border-good !bg-[#d9f2e4]';
    if (wrong?.[side] === id) return '!border-verm !bg-[#fde3de] struck';
    if ((side ? b : a) === id) return '!border-teal !bg-[#dff1ef]';
    return '';
  };
  const doneBefore = rounds.slice(0, r).reduce((n, x) => n + x.left.length, 0);

  return (
    <div>
      <Progress value={doneBefore + made.length} max={total} />
      <div ref={board} className="relative mt-6 grid grid-cols-[minmax(6.5rem,1fr)_1.7fr] gap-x-10 sm:gap-x-24">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {lines.map((l) => (
            <path key={l.id} d={`M${l.x1} ${l.y1}C${(l.x1 + l.x2) / 2} ${l.y1} ${(l.x1 + l.x2) / 2} ${l.y2} ${l.x2} ${l.y2}`} fill="none" stroke="#cf2f29" strokeWidth="3.5" strokeLinecap="round" />
          ))}
        </svg>
        <div className="grid auto-rows-fr gap-2.5">
          {left.map((w) => (
            <button key={w.id} data-l={w.id} disabled={made.includes(w.id) || !!wrong} onClick={() => setA(w.id)} aria-pressed={a === w.id} lang="zh" className={`pick zh min-h-16 !px-2 text-center font-black ${w.word.length > 4 ? 'text-base' : 'text-2xl'} ${look(w.id, 0)}`}>{w.word}</button>
          ))}
        </div>
        <div className="grid auto-rows-fr gap-2.5">
          {right.map((w) => (
            <button key={w.id} data-r={w.id} disabled={made.includes(w.id) || !!wrong} onClick={() => setB(w.id)} aria-pressed={b === w.id} className={`pick min-h-16 text-sm font-medium leading-snug sm:text-base ${look(w.id, 1)}`}><span className="line-clamp-2">{w.meaning}</span></button>
          ))}
        </div>
      </div>
    </div>
  );
}
