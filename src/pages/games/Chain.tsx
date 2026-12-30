import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { findWord, wordsUpTo, type HSKWord } from '../../data/hskService';
import { playSound, speak } from '../../lib/audio';
import { shuffle } from '../../lib/questions';
import type { GameProps } from './types';

const TURN = 25;
const GOAL = 12;
const first = (w: string) => w[0];
const last = (w: string) => w[w.length - 1];

interface Link { w: HSKWord; by: 'me' | 'bot'; fresh?: boolean }

export default function Chain({ band, onDone }: GameProps) {
  // HSK 1-2 alone has too few two-character words to keep a chain going
  const starts = useMemo(() => {
    const m = new Map<string, HSKWord[]>();
    for (const w of wordsUpTo(Math.max(3, band))) if (w.word.length > 1) m.set(first(w.word), [...(m.get(first(w.word)) ?? []), w]);
    return m;
  }, [band]);
  const all = useMemo(() => [...starts.values()].flat(), [starts]);
  const used = useRef(new Set<string>());
  const next = (ch: string) => (starts.get(ch) ?? []).filter((w) => !used.current.has(w.word));
  /** The machine only plays words that leave the learner at least one reply. */
  const playable = (list: HSKWord[]) => shuffle(list.filter((w) => !used.current.has(w.word) && next(last(w.word)).some((x) => x.word !== w.word)))[0];
  const opening = () => {
    const w = playable(all)!;
    used.current.add(w.word);
    return w;
  };

  const [chain, setChain] = useState<Link[]>(() => [{ w: opening(), by: 'bot', fresh: true }]);
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(TURN);
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState('');
  const stats = useRef({ score: 0, correct: 0, misses: 0, missed: [] as HSKWord[], over: false });
  const tail = chain[chain.length - 1];
  const need = last(tail.w.word);
  const mine = chain.filter((l) => l.by === 'me').length;
  const scroller = useRef<HTMLOListElement>(null);

  const tiles = useMemo(() => {
    const good = shuffle(next(need)).slice(0, 2);
    const bad = shuffle(all.filter((w) => first(w.word) !== need && !used.current.has(w.word))).slice(0, 6 - good.length);
    return shuffle([...good, ...bad]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tail]);

  const finish = () => {
    const s = stats.current;
    if (s.over) return;
    s.over = true;
    setTimeout(() => onDone({ score: s.score, correct: s.correct, total: s.correct + s.misses, missed: s.missed }), 700);
  };
  const loseLife = (why: string) => {
    playSound('wrong');
    setMsg(why);
    stats.current.misses++;
    if (lives <= 1) {
      setLives(0);
      return finish();
    }
    setLives(lives - 1);
  };

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
    speak(tail.w.word);
  }, [tail]);
  useEffect(() => {
    if (stats.current.over) return;
    if (time <= 0) {
      const answer = next(need)[0];
      if (answer) stats.current.missed.push(answer);
      loseLife(`Hết giờ. Có thể nối ${answer?.word}: ${answer?.meaning}`);
      if (!stats.current.over) {
        setChain((c) => [...c, { w: opening(), by: 'bot', fresh: true }]);
        setTime(TURN);
      }
      return;
    }
    const t = setTimeout(() => setTime((x) => x - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time]);

  const play = (text: string) => {
    const word = text.trim();
    if (!word || stats.current.over) return;
    const w = findWord(word);
    if (!w) return loseLife(`"${word}" không có trong từ điển HSK 1-6.`);
    if (used.current.has(w.word)) return loseLife(`${w.word} đã dùng rồi.`);
    if (first(w.word) !== need) return loseLife(`Phải bắt đầu bằng chữ ${need}.`);
    used.current.add(w.word);
    playSound('correct');
    const s = stats.current;
    s.correct++;
    s.score += 50 + time * 2 + w.word.length * 5;
    setTyped('');
    const links: Link[] = [{ w, by: 'me' }];
    if (mine + 1 >= GOAL) {
      setChain((c) => [...c, ...links]);
      setMsg('Đủ 12 mắt xích. Thắng máy!');
      return finish();
    }
    const reply = playable(starts.get(last(w.word)) ?? []);
    if (reply) {
      used.current.add(reply.word);
      links.push({ w: reply, by: 'bot' });
      setMsg('');
    } else {
      s.score += 60;
      setMsg(`Máy bí chữ ${last(w.word)}! Thưởng 60 điểm, ra từ mới.`);
      links.push({ w: opening(), by: 'bot', fresh: true });
    }
    setChain((c) => [...c, ...links]);
    setTime(TURN);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex gap-1" aria-label={`Còn ${lives} mạng`}>{[1, 2, 3].map((i) => <Heart key={i} size={22} className={i <= lives ? 'fill-verm text-verm' : 'text-line'} />)}</div>
        <span className="font-semibold">Mắt xích {mine}/{GOAL}</span>
        <span className={`w-12 text-right text-xl font-bold tabular-nums ${time <= 5 ? 'text-verm' : ''}`}>{time}s</span>
      </div>
      <ol ref={scroller} className="stage mt-4 flex h-60 flex-col gap-2 overflow-y-auto rounded-2xl p-4">
        {chain.map((l, i) => (
          <li key={i} className={`rise flex max-w-[85%] items-center gap-3 rounded-xl px-4 py-2 ${l.by === 'me' ? 'self-end bg-gold text-ink' : 'self-start bg-white/10'}`}>
            <span lang="zh" className="zh whitespace-nowrap text-2xl font-black">
              {l.w.word.slice(0, -1)}
              <span className={i === chain.length - 1 ? 'text-gold underline underline-offset-8' : ''}>{last(l.w.word)}</span>
            </span>
            <span className="text-sm leading-tight">{l.w.pinyin}<br />{l.w.meaning}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 min-h-6 text-center font-semibold" role="status">{msg || <>Tìm từ bắt đầu bằng <span lang="zh" className="zh text-2xl font-black text-verm">{need}</span></>}</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {tiles.map((w) => <button key={w.id} lang="zh" disabled={lives === 0} onClick={() => play(w.word)} className="pick zh min-h-14 text-center text-xl font-bold">{w.word}</button>)}
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); play(typed); }}>
        <input aria-label="Tự gõ từ" lang="zh" className="field zh" placeholder={`Hoặc tự gõ: ${need}…`} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <button className="btn btn-teal" disabled={!typed.trim() || lives === 0}>Nối</button>
      </form>
    </div>
  );
}
