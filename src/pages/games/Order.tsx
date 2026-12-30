import { useRef, useState } from 'react';
import type { HSKWord } from '../../data/hskService';
import { playSound, speak } from '../../lib/audio';
import { orderPuzzles } from '../../lib/questions';
import OrderPuzzle from '../../ui/OrderPuzzle';
import { Progress, Verdict } from '../../ui/bits';
import type { GameProps } from './types';

export default function Order({ band, onDone }: GameProps) {
  const [puzzles] = useState(() => orderPuzzles(band, 8));
  const [n, setN] = useState(0);
  const [right, setRight] = useState<boolean | null>(null);
  const began = useRef(Date.now());
  const stats = useRef({ score: 0, correct: 0, missed: [] as HSKWord[] });
  const p = puzzles[n];
  return (
    <div>
      <div className="mb-6"><Progress value={n} max={puzzles.length} /></div>
      <OrderPuzzle
        key={n}
        tokens={p.tokens}
        mixed={p.mixed}
        hint={p.word.exampleVi!}
        onDone={(ok) => {
          playSound(ok ? 'correct' : 'wrong');
          speak(p.word.exampleZh!);
          setRight(ok);
          if (ok) {
            stats.current.correct++;
            stats.current.score += 90 + Math.max(0, 60 - Math.round((Date.now() - began.current) / 1000) * 2);
          } else stats.current.missed.push(p.word);
        }}
      />
      {right !== null && (
        <Verdict
          right={right}
          explain={`${p.word.exampleZh} (${p.word.examplePinyin})`}
          label={n + 1 === puzzles.length ? 'Xem điểm' : undefined}
          onNext={() => {
            if (n + 1 === puzzles.length) return onDone({ ...stats.current, total: puzzles.length });
            began.current = Date.now();
            setRight(null);
            setN(n + 1);
          }}
        />
      )}
    </div>
  );
}
