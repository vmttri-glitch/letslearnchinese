import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Fighter } from '../types';
import { DUEL_KINDS, GONE_AFTER, HP, isOver, ROUNDS, strike, TURN_SECONDS, verdict } from '../lib/battle';
import { makeRound, seeded } from '../lib/questions';
import { playSound } from '../lib/audio';
import Character, { type Look } from './Character';
import Waves from './Waves';
import { QuestionCard } from './bits';

/** Remounts its child whenever the number rises, which restarts the CSS animation. */
function useHits(damage: number) {
  const prev = useRef(damage);
  const [hit, setHit] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    if (damage > prev.current) setHit({ n: damage - prev.current, id: Date.now() });
    prev.current = damage;
  }, [damage]);
  return hit;
}

function Bar({ f, hp, right }: { f: Fighter; hp: number; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 ${right ? 'text-right' : ''}`}>
      <p className="truncate font-bold">{f.name}</p>
      <div className={`mt-1 flex h-5 overflow-hidden rounded-md bg-black/35 ${right ? 'justify-end' : ''}`} role="meter" aria-label={`Máu của ${f.name}`} aria-valuenow={hp} aria-valuemax={HP}>
        <div className={`h-full transition-[width] duration-500 ${hp > 50 ? 'bg-[#5fcf8f]' : hp > 25 ? 'bg-gold' : 'bg-verm'}`} style={{ width: `${hp}%` }} />
      </div>
      <p className="muted mt-1 text-sm tabular-nums">{hp} máu, câu {Math.min(f.idx + 1, ROUNDS)}/{ROUNDS}</p>
    </div>
  );
}

export default function Fight({ band, seed, me, foe, foeLook, onMove, onEnd, onQuit }: {
  band: number;
  seed: number;
  me: Fighter;
  foe: Fighter;
  foeLook: Look;
  onMove: (f: Fighter) => void;
  onEnd: (r: 'win' | 'lose' | 'draw', foeLeft: boolean) => void;
  onQuit: () => void;
}) {
  const round = useMemo(() => makeRound(band, ROUNDS, DUEL_KINDS, seeded(seed)), [band, seed]);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(TURN_SECONDS);
  const latest = useRef({ me, foe });
  latest.current = { me, foe };
  const ended = useRef(false);
  const over = isOver(me, foe);
  // Kept apart from me.idx: online, that number comes back from the server while the answer is still on screen
  const [shown, setShown] = useState(me.idx);
  const q = round[Math.min(shown, ROUNDS - 1)];
  const myHit = useHits(me.damage);
  const foeHit = useHits(foe.damage);

  const answer = useCallback(
    (i: number) => {
      const now = latest.current;
      if (picked !== null || now.me.done || isOver(now.me, now.foe)) return;
      const right = i === round[now.me.idx].answer;
      playSound(right ? 'correct' : 'wrong');
      setPicked(i);
      onMove(strike(now.me, right, left));
    },
    [picked, round, left, onMove],
  );

  useEffect(() => {
    if (picked === null || over) return;
    const t = setTimeout(() => {
      setPicked(null);
      setShown(latest.current.me.idx);
      setLeft(TURN_SECONDS);
    }, picked === q.answer ? 900 : 2200);
    return () => clearTimeout(t);
  }, [picked, over, q]);

  useEffect(() => {
    if (picked !== null || over || me.done) return;
    if (left <= 0) return answer(-1);
    const t = setTimeout(() => setLeft((x) => x - 0.5), 500);
    return () => clearTimeout(t);
  }, [left, picked, over, me.done, answer]);

  useEffect(() => {
    if (foeHit) playSound('hit');
  }, [foeHit]);

  // Both sides may land a final blow at once. Wait for the other's last write, then read the result.
  useEffect(() => {
    if (!over || ended.current) return;
    const t = setTimeout(() => {
      ended.current = true;
      onEnd(verdict(latest.current.me, latest.current.foe), latest.current.foe.quit);
    }, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  useEffect(() => {
    if (over || foe.done) return;
    const t = setTimeout(() => {
      if (ended.current) return;
      ended.current = true;
      onEnd('win', true);
    }, GONE_AFTER);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foe.idx, foe.done, over]);

  const myHp = Math.max(0, HP - foe.damage);
  const foeHp = Math.max(0, HP - me.damage);
  return (
    <div className="mx-auto max-w-4xl">
      <section className="stage rounded-[1.5rem]">
        {/* stage curtains */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-[repeating-linear-gradient(90deg,#a81f1b_0_9px,#cf2f29_9px_18px)] sm:w-16" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-[repeating-linear-gradient(90deg,#a81f1b_0_9px,#cf2f29_9px_18px)] sm:w-16" aria-hidden="true" />
        <div className="relative px-14 pt-5 sm:px-24">
          <div className="flex items-start gap-4 sm:gap-8">
            <Bar f={me} hp={myHp} />
            <span className="zh pt-1 text-4xl font-black text-gold">战</span>
            <Bar f={foe} hp={foeHp} right />
          </div>
          <div className="mt-6 flex items-end justify-between">
            <div className="relative w-[42%] max-w-56">
              <div key={`l${myHit?.id}`} className={myHit ? 'lunge' : ''}><div key={`s${foeHit?.id}`} className={foeHit ? 'struck' : ''}><Character look={me.avatar} level={me.level} /></div></div>
              {foeHit && <span key={foeHit.id} className="floater poster absolute inset-x-0 top-4 text-center text-3xl text-[#ff9d8f]" aria-hidden="true">-{foeHit.n}</span>}
            </div>
            <div className="relative w-[42%] max-w-56">
              <div key={`l${foeHit?.id}`} className={foeHit ? 'lunge-l' : ''}><div key={`s${myHit?.id}`} className={`${myHit ? 'struck' : ''}`}><Character look={foeLook} level={foe.level} className="-scale-x-100" /></div></div>
              {myHit && <span key={myHit.id} className="floater poster absolute inset-x-0 top-4 text-center text-4xl text-gold" aria-hidden="true">-{myHit.n}</span>}
            </div>
          </div>
        </div>
        <Waves className="relative" />
      </section>
      <section className="panel mt-3">
        {over ? (
          <p className="poster py-10 text-center text-3xl">Hạ màn!</p>
        ) : me.done && picked === null ? (
          <p className="py-10 text-center text-lg font-semibold">Bạn đã trả lời hết. Đang chờ {foe.name}…</p>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-4">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full transition-[width] duration-500 ${left <= 4 ? 'bg-verm' : 'bg-gold'}`} style={{ width: `${(left / TURN_SECONDS) * 100}%` }} /></div>
              <span className={`text-sm font-bold ${me.combo > 1 ? 'text-verm' : 'text-soft'}`}>Chuỗi {me.combo}</span>
            </div>
            <QuestionCard q={q} picked={picked} onPick={answer} noText />
            {picked !== null && picked !== q.answer && <p className="mt-3 text-center font-medium">{q.explain}</p>}
          </>
        )}
      </section>
      {!over && <button className="mx-auto mt-3 block p-2 text-sm text-soft underline underline-offset-4" onClick={onQuit}>Bỏ cuộc</button>}
    </div>
  );
}
