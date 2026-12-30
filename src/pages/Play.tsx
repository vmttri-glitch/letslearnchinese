import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { addDoc, collection } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import { db } from '../firebase';
import { wordsOf, type HSKWord } from '../data/hskService';
import { charBand } from '../lib/skills';
import { useMe, type Gain } from '../lib/store';
import { addWords, splitExample, useWords } from '../lib/words';
import { playSound } from '../lib/audio';
import type { GameRecord, SkillKey } from '../types';
import Character from '../ui/Character';
import { Empty, errorText, GainList, Loading, Speaker } from '../ui/bits';
import Chain from './games/Chain';
import Matching from './games/Matching';
import Order from './games/Order';
import Quiz from './games/Quiz';
import { GAMES, OWN_WORD_GAMES, type GameResult } from './games/types';

export default function Play() {
  const { game, band: b } = useParams();
  const { user, profile, award, toast } = useMe();
  const { words: notebook } = useWords(user.id);
  const info = GAMES.find((g) => g.id === game);
  const own = b === '0' && OWN_WORD_GAMES.includes(game!);
  const band = own ? charBand(profile.skills) : Number(b);
  const [turn, setTurn] = useState(0);
  const [result, setResult] = useState<(GameResult & { gain: Gain | null }) | null>(null);
  const [saved, setSaved] = useState(false);
  const began = useRef(Date.now());

  const words = useMemo<HSKWord[] | null>(() => {
    if (!own) return band >= 1 && band <= 6 ? wordsOf(band) : [];
    if (!notebook) return null;
    // words that slipped away come first
    const mine = notebook.filter((w) => w.kind !== 'grammar').sort((x, y) => Number(y.status === 'forgot') - Number(x.status === 'forgot')).slice(0, 18);
    return mine.map((w, i) => {
      const ex = splitExample(w.example);
      return { id: w.id, stt: i, word: w.word, pinyin: w.pinyin, meaning: w.meaning, exampleZh: ex.zh, exampleVi: ex.vi };
    });
    // the list must not reshuffle when the notebook updates mid-game
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [own, band, notebook === null, turn]);

  if (!info || !(own || (band >= 1 && band <= 6))) return <Navigate to="/choi" replace />;
  if (!words) return <Loading />;
  if (words.length < 4) return <Empty title="Cần ít nhất 4 từ trong sổ" action={<Link to="/bai-hoc" className="btn btn-main">Ghi bài học</Link>}>Thêm từ vào sổ trước rồi quay lại chơi nhé.</Empty>;

  const done = async (r: GameResult) => {
    playSound(r.correct * 2 >= r.total ? 'win' : 'lose');
    setResult({ ...r, gain: null });
    if (!r.correct) return;
    try {
      const skills = Object.fromEntries(Object.entries(info.skills).map(([k, v]) => [k, v! * r.correct])) as Partial<Record<SkillKey, number>>;
      const gain = await award({ xp: 5 + r.correct * 3, band, skills });
      setResult({ ...r, gain });
      const record: GameRecord = {
        studentId: user.id,
        studentName: profile.displayName,
        gameType: info.id,
        level: own ? 'CUSTOM' : `HSK${band}`,
        score: r.score,
        accuracy: Math.round((r.correct / Math.max(1, r.total)) * 100),
        totalWords: r.total,
        correctWords: r.correct,
        timeSpentSeconds: Math.round((Date.now() - began.current) / 1000),
        playedAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'game_records'), record);
    } catch (e) {
      toast(errorText(e), true);
    }
  };
  const again = () => {
    setResult(null);
    setSaved(false);
    began.current = Date.now();
    setTurn((t) => t + 1);
  };
  const missedNew = result?.missed.filter((m, i, l) => l.findIndex((x) => x.word === m.word) === i && !notebook?.some((w) => w.word === m.word)) ?? [];
  const props = { band, words, onDone: done };

  if (result)
    return (
      <>
        <section className="stage grid items-end gap-6 rounded-[1.5rem] px-6 pt-8 md:grid-cols-[1fr_auto] md:px-10">
          <div className="pb-8">
            <p className="font-semibold text-aqua">{info.name}{own ? ', từ của bạn' : `, HSK ${band}`}</p>
            <h1 className="poster mt-1 text-5xl text-gold md:text-7xl">{result.score}</h1>
            <p className="mt-2 text-lg">Đúng {result.correct}/{result.total}</p>
            {result.gain && <div className="mt-4 [&>div]:justify-start"><GainList gain={result.gain} /></div>}
            <div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-main" onClick={again}>Chơi lại</button><Link to="/choi" className="btn btn-stage">Về khu trò chơi</Link></div>
          </div>
          <Character look={profile.avatar} level={result.correct * 2 >= result.total ? 25 : 1} className="mx-auto w-48 md:w-64" />
        </section>
        {result.missed.length > 0 && (
          <section className="panel mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Những từ bị vấp</h2>
              {missedNew.length > 0 && !saved && (
                <button
                  className="btn btn-teal"
                  onClick={async () => {
                    try {
                      const n = await addWords(user.id, missedNew.map((w) => ({ kind: 'word' as const, word: w.word, pinyin: w.pinyin, meaning: w.meaning, example: w.exampleZh ? `${w.exampleZh} (${w.exampleVi})` : '' })), notebook ?? []);
                      setSaved(true);
                      toast(`Đã thêm ${n} từ vào sổ`);
                    } catch (e) {
                      toast(errorText(e), true);
                    }
                  }}
                >
                  Thêm {missedNew.length} từ vào sổ
                </button>
              )}
            </div>
            <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
              {result.missed.map((w, i) => (
                <li key={i} className="flex items-center gap-3 border-t border-line py-2.5"><Speaker text={w.word} /><span lang="zh" className="zh text-xl font-black">{w.word}</span><span className="muted text-sm">{w.pinyin}: {w.meaning}</span></li>
              ))}
            </ul>
          </section>
        )}
      </>
    );

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <Link to="/choi" aria-label="Thoát" className="btn btn-quiet !bg-paper !px-3"><ArrowLeft size={18} /></Link>
        <h1 className="text-xl font-bold">{info.name} <span className="muted font-normal">{own ? 'Từ của bạn' : `HSK ${band}`}</span></h1>
      </div>
      <div className="panel" key={turn}>
        {info.id === 'noi-chu' && <Matching {...props} />}
        {info.id === 'noi-tu' && <Chain {...props} />}
        {info.id === 'xep-cau' && <Order {...props} />}
        {info.id === 'tai-thinh' && <Quiz {...props} kinds={['listen', 'listenSentence']} />}
        {info.id === 'nhin-hinh' && <Quiz {...props} kinds="picture" />}
        {info.id === 'phan-xa' && <Quiz {...props} kinds={['meaning', 'cloze', 'hanzi', 'pinyin']} />}
      </div>
    </div>
  );
}
