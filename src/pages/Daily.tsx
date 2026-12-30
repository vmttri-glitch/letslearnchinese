import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { dailyQuestions, type DailyQuestion } from '../lib/api';
import { playSound } from '../lib/audio';
import { dayKey } from '../lib/date';
import { shuffle, wordQuestion, type Kind, type Question } from '../lib/questions';
import { charBand } from '../lib/skills';
import { useMe, type Gain } from '../lib/store';
import { addWords, forgottenList, pickDue, reviewed, splitExample, useWords } from '../lib/words';
import { GRAMMAR } from '../data/grammarBank';
import { wordsOf } from '../data/hskService';
import type { Word } from '../types';
import Character from '../ui/Character';
import { Empty, errorText, GainList, Loading, PageHead, Progress, QuestionCard, Speaker, Verdict } from '../ui/bits';

interface Test {
  userId: string;
  date: string;
  source: 'ai' | 'local';
  questions: DailyQuestion[];
  answers: number[];
  done: boolean;
}

/** Works without AI, so a missing key or a busy model never costs anyone their streak. */
function localQuestion(w: Word, i: number, band: number): DailyQuestion {
  if (w.kind === 'grammar') {
    const wrong = shuffle(GRAMMAR.filter((g) => g.point !== w.meaning)).slice(0, 3).map((g) => g.point);
    const options = shuffle([w.meaning, ...wrong]);
    return { id: w.id, ask: 'Cấu trúc này dùng thế nào?', show: w.word, sub: '', options, answer: options.indexOf(w.meaning), explain: `${w.word}: ${w.meaning}` };
  }
  const ex = splitExample(w.example);
  const kinds: Exclude<Kind, 'grammar'>[] = ex.zh.includes(w.word) && ex.zh !== w.word ? ['meaning', 'hanzi', 'cloze'] : ['meaning', 'hanzi'];
  const q = wordQuestion(kinds[i % kinds.length], { word: w.word, pinyin: w.pinyin, meaning: w.meaning, exampleZh: ex.zh, examplePinyin: '', exampleVi: ex.vi }, band);
  return { id: w.id, ask: q.ask, show: q.show, sub: q.sub ?? '', options: q.options, answer: q.answer, explain: q.explain };
}

export default function Daily() {
  const { user, profile, award, toast } = useMe();
  const { words, error: wordsFailed } = useWords(user.id);
  const today = dayKey();
  const ref = useMemo(() => doc(db, 'daily_tests', `${user.id}_${today}`), [user.id, today]);
  const [test, setTest] = useState<Test | null | undefined>();
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [gain, setGain] = useState<Gain | null>(null);
  const band = charBand(profile.skills);

  useEffect(() => {
    getDoc(ref)
      .then((s) => setTest(s.exists() ? (s.data() as Test) : null))
      .catch((e) => {
        setError(errorText(e));
        setTest(null);
      });
  }, [ref]);

  const start = async () => {
    setBusy(true);
    setError('');
    const due = pickDue(words!, 10);
    let made: DailyQuestion[] = [];
    try {
      made = (await dailyQuestions(due.map((w) => ({ id: w.id, word: w.word, pinyin: w.pinyin, meaning: w.meaning, kind: w.kind ?? 'word' })), band)).questions;
    } catch (e) {
      console.warn('AI could not write today’s test, using the built-in one:', e);
    }
    try {
      const byId = new Map(made.map((q) => [q.id, q]));
      const t: Test = { userId: user.id, date: today, source: made.length ? 'ai' : 'local', questions: due.map((w, i) => byId.get(w.id) ?? localQuestion(w, i, band)), answers: [], done: false };
      await setDoc(ref, t);
      setTest(t);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const n = test?.answers.length ?? 0;
  const at = picked === null ? n : n - 1;
  const raw = test?.questions[at];
  const q = useMemo<Question | null>(
    () => (raw ? { skill: 'vocab', band, ask: raw.ask, show: raw.show, showZh: /[\u4e00-\u9fff]/.test(raw.show), sub: raw.sub, options: raw.options, optionsZh: raw.options.every((o) => /[\u4e00-\u9fff]/.test(o)), answer: raw.answer, explain: raw.explain } : null),
    [raw, band],
  );

  const onPick = useCallback(
    (i: number) => {
      if (picked !== null || !test || !raw) return;
      playSound(i === raw.answer ? 'correct' : 'wrong');
      setPicked(i);
      const t = { ...test, answers: [...test.answers, i] };
      setTest(t);
      setDoc(ref, t).catch((e) => toast(errorText(e), true)); // reloading mid-test keeps the answers given so far
    },
    [picked, test, raw, ref, toast],
  );

  const finish = async () => {
    setBusy(true);
    setError('');
    try {
      const t = test!;
      const byId = new Map((words ?? []).map((w) => [w.id, w]));
      const batch = writeBatch(db);
      t.questions.forEach((x, i) => {
        const w = byId.get(x.id);
        if (!w) return; // deleted since the test was written
        const change = reviewed(w, t.answers[i] === x.answer);
        byId.set(w.id, { ...w, ...change });
        batch.update(doc(db, 'words', w.id), change);
      });
      batch.set(ref, { ...t, done: true });
      await batch.commit();
      const all = [...byId.values()];
      const correct = t.questions.filter((x, i) => t.answers[i] === x.answer).length;
      const grammarRight = t.questions.filter((x, i) => t.answers[i] === x.answer && byId.get(x.id)?.kind === 'grammar').length;
      const g = await award(
        { xp: 20 + correct * 5, band, skills: { vocab: 5 + (correct - grammarRight) * 4, ...(grammarRight ? { grammar: grammarRight * 8 } : {}), reading: 5 + correct } },
        { daily: { date: today, correct, total: t.questions.length }, forgotten: forgottenList(all), remembered: all.filter((w) => w.status === 'known').length, learned: all.length },
      );
      setGain(g);
      setPicked(null);
      setTest({ ...t, done: true });
      playSound('win');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const starter = async () => {
    setBusy(true);
    try {
      const have = new Set(words!.map((w) => w.word));
      const pack = shuffle(wordsOf(band).filter((w) => !have.has(w.word))).slice(0, 10);
      await addWords(user.id, pack.map((w) => ({ kind: 'word' as const, word: w.word, pinyin: w.pinyin, meaning: w.meaning, example: w.exampleZh ? `${w.exampleZh} (${w.exampleVi})` : '' })), words!);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!words || test === undefined) return <Loading />;
  const head = <PageHead title="Ôn mỗi ngày">AI ra đề từ chính những gì bạn đã học. Nhớ thì từ được duyệt, quên thì hiện trên hồ sơ để ôn lại.</PageHead>;
  const alert = error && <p className="notice mt-4" role="alert">{error}</p>;

  if (test && (n < test.questions.length || picked !== null) && !test.done)
    return (
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-center gap-4">
          <div className="flex-1"><Progress value={n} max={test.questions.length} /></div>
          <span className="text-sm font-semibold tabular-nums">{at + 1}/{test.questions.length}</span>
        </div>
        <div className="panel">
          <QuestionCard q={q!} picked={picked} onPick={onPick} noText />
          {picked !== null && <Verdict right={picked === q!.answer} explain={q!.explain} label={n === test.questions.length ? (busy ? 'Đang lưu…' : 'Xem kết quả') : undefined} onNext={() => (n === test.questions.length ? !busy && finish() : setPicked(null))} />}
          {alert}
        </div>
      </div>
    );

  // answered everything but closed the page before results were saved
  if (test && !test.done)
    return (
      <>
        {head}
        <Empty title="Bài ôn đã làm xong nhưng chưa lưu" action={<button className="btn btn-main" disabled={busy} onClick={finish}>Lưu kết quả</button>}>Lần trước trang bị đóng trước khi kết quả được ghi lại.</Empty>
        {alert}
      </>
    );

  if (test?.done) {
    const correct = test.questions.filter((x, i) => test.answers[i] === x.answer).length;
    return (
      <>
        <section className="stage grid items-end gap-6 rounded-[1.5rem] px-6 pt-8 md:grid-cols-[1fr_auto] md:px-10">
          <div className="pb-8">
            <h1 className="poster text-3xl md:text-5xl">Nhớ {correct}/{test.questions.length} từ</h1>
            <p className="muted mt-3 max-w-md">{correct === test.questions.length ? 'Không quên từ nào. Các từ này sẽ nghỉ vài ngày rồi mới quay lại.' : 'Từ bị quên sẽ quay lại vào ngày mai và hiện trên hồ sơ của bạn.'}</p>
            {gain && <div className="mt-5 [&>div]:justify-start"><GainList gain={gain} /></div>}
            <div className="mt-6 flex flex-wrap gap-3"><Link to="/" className="btn btn-main">Xem nhân vật</Link><Link to="/choi" className="btn btn-stage">Chơi tiếp</Link></div>
          </div>
          <Character look={profile.avatar} level={25} className="mx-auto w-48 md:w-64" />
        </section>
        <ul className="panel mt-5 divide-y divide-line">
          {test.questions.map((x, i) => {
            const w = words.find((y) => y.id === x.id);
            const right = test.answers[i] === x.answer;
            return (
              <li key={x.id} className="flex items-start gap-4 py-3">
                <span className={`chip mt-1 shrink-0 ${right ? 'bg-[#d9f2e4] text-good' : 'bg-[#fde3de] text-verm'}`}>{right ? 'Nhớ' : 'Quên'}</span>
                <div className="flex-1"><p lang="zh" className="zh text-xl font-black">{w?.word ?? x.show}</p><p className="muted text-sm">{x.explain}</p></div>
                {w && <Speaker text={w.word} />}
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  const due = pickDue(words, 10);
  return (
    <>
      {head}
      {wordsFailed ? <p className="notice">Không tải được sổ từ. Hãy tải lại trang.</p> : words.length === 0 ? (
        <Empty title="Chưa có từ nào để ôn" action={<div className="flex flex-wrap justify-center gap-3"><Link to="/bai-hoc" className="btn btn-main">Tải slide bài học</Link><button className="btn btn-teal" disabled={busy} onClick={starter}>Lấy 10 từ HSK {band}</button></div>}>
          Ghi lại một bài học, hoặc lấy nhanh 10 từ đúng trình độ của bạn để bắt đầu.
        </Empty>
      ) : (
        <section className="stage grid items-end gap-6 rounded-[1.5rem] px-6 pt-8 md:grid-cols-[1fr_auto] md:px-10">
          <div className="pb-9">
            <h2 className="poster text-3xl">{due.length} từ đang chờ</h2>
            <ul className="mt-5 flex max-w-lg flex-wrap gap-2">
              {due.map((w) => <li key={w.id} lang="zh" className={`zh rounded-lg px-3 py-1.5 text-lg font-bold ${w.status === 'forgot' ? 'bg-verm text-white' : 'bg-white/10'}`}>{w.word}</li>)}
            </ul>
            <button className="btn btn-main mt-7 min-h-13 px-7" disabled={busy} onClick={start}>{busy ? 'AI đang ra đề…' : 'Bắt đầu ôn'}</button>
          </div>
          <Character look={profile.avatar} level={5} className="mx-auto w-48 md:w-64" />
        </section>
      )}
      {alert}
    </>
  );
}
