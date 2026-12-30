import { useCallback, useEffect, useRef, useState } from 'react';
import { pictureWords, type HSKWord } from '../../data/hskService';
import { playSound } from '../../lib/audio';
import { makeRound, shuffle, type Kind, type Question } from '../../lib/questions';
import { Progress, QuestionCard, Verdict } from '../../ui/bits';
import type { GameProps } from './types';

const SECONDS = 10;
const COUNT = 12;

function pictures(band: number): Question[] {
  const pool = pictureWords(band);
  return shuffle(pool).slice(0, COUNT).map((w) => {
    const options = shuffle([w.word, ...shuffle(pool.filter((x) => x.word !== w.word)).slice(0, 3).map((x) => x.word)]);
    return { skill: 'vocab', band, ask: 'Hình này là chữ nào?', show: w.emoji!, showZh: false, options, optionsZh: true, answer: options.indexOf(w.word), explain: `${w.word} (${w.pinyin}): ${w.meaning}`, word: w };
  });
}

export default function Quiz({ band, onDone, kinds }: GameProps & { kinds: Kind[] | 'picture' }) {
  const [round] = useState(() => (kinds === 'picture' ? pictures(band) : makeRound(band, COUNT, kinds)));
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(SECONDS);
  const [combo, setCombo] = useState(0);
  const stats = useRef({ score: 0, correct: 0, missed: [] as HSKWord[] });
  const q = round[n];
  const limit = q.audio ? SECONDS + 5 : SECONDS;

  const answer = useCallback(
    (i: number) => {
      if (picked !== null) return;
      const s = stats.current;
      const right = i === q.answer;
      playSound(right ? 'correct' : 'wrong');
      setPicked(i);
      if (right) {
        s.correct++;
        s.score += 50 + Math.round((left / limit) * 50) + Math.min(5, combo) * 10;
        setCombo((c) => c + 1);
      } else {
        setCombo(0);
        if (q.word) s.missed.push(q.word);
      }
    },
    [picked, q, left, combo, limit],
  );

  useEffect(() => setLeft(limit), [n, limit]);
  useEffect(() => {
    if (picked !== null) return;
    if (left <= 0) return answer(-1);
    const t = setTimeout(() => setLeft((x) => x - 0.25), 250);
    return () => clearTimeout(t);
  }, [left, picked, answer]);

  const next = () => {
    if (n + 1 === round.length) return onDone({ ...stats.current, total: round.length });
    setPicked(null);
    setLeft(limit);
    setN(n + 1);
  };

  return (
    <div>
      <div className="mb-5 flex items-center gap-4">
        <span className="text-sm font-semibold tabular-nums">{n + 1}/{round.length}</span>
        <div className="flex-1"><Progress value={left} max={limit} /></div>
        <span className={`text-sm font-bold ${combo > 1 ? 'text-verm' : 'text-soft'}`}>Chuỗi {combo}</span>
      </div>
      <div className={kinds === 'picture' ? '[&_p.font-bold]:!text-8xl' : ''}><QuestionCard q={q} picked={picked} onPick={answer} /></div>
      {picked !== null && <Verdict right={picked === q.answer} explain={q.explain} onNext={next} label={n + 1 === round.length ? 'Xem điểm' : undefined} />}
    </div>
  );
}
