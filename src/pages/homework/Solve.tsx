import { useState } from 'react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, Lightbulb } from 'lucide-react';
import { db } from '../../firebase';
import { gradeHomework } from '../../lib/api';
import { useMe } from '../../lib/store';
import { getQuestionHint } from '../../data/hints';
import type { ExerciseItem, ExerciseSubmission } from '../../types';
import { errorText, Progress } from '../../ui/bits';
import { Marked, questionCount, TYPES } from './shared';

export default function Solve({ ex, sub, onClose }: { ex: ExerciseItem; sub?: ExerciseSubmission; onClose: () => void }) {
  const { user, profile, toast } = useMe();
  const [answers, setAnswers] = useState<Record<string, string>>(sub?.answers ?? {});
  const [id, setId] = useState(sub?.id);
  const [hints, setHints] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<'draft' | 'send' | 'ai' | null>(null);
  const total = questionCount(ex);
  const filled = Object.values(answers).filter((a) => a.trim()).length;
  const locked = sub && sub.status !== 'draft';

  const store = async (status: 'draft' | 'pending') => {
    const data = { exerciseId: ex.id, exerciseTitle: ex.title, studentId: user.id, studentName: profile.displayName, answers, status, submittedAt: new Date().toISOString() };
    if (id) {
      const { answers: a, status: st, submittedAt, exerciseTitle, studentName } = data;
      await updateDoc(doc(db, 'exercise_submissions', id), { answers: a, status: st, submittedAt, exerciseTitle, studentName });
      return id;
    }
    const ref = await addDoc(collection(db, 'exercise_submissions'), data);
    setId(ref.id);
    return ref.id;
  };

  const send = async () => {
    if (filled < total && !confirm(`Còn ${total - filled} câu bỏ trống. Vẫn nộp bài?`)) return;
    setBusy('send');
    try {
      const saved = await store('pending');
      setBusy('ai');
      try {
        await updateDoc(doc(db, 'exercise_submissions', saved), { aiGrade: await gradeHomework(ex, answers) });
        toast('Đã nộp. AI chấm xong, chờ cô duyệt.');
      } catch (e) {
        console.warn('AI grading skipped:', e);
        toast('Đã nộp bài. AI chưa chấm được, cô sẽ chấm trực tiếp.');
      }
      onClose();
    } catch (e) {
      toast(errorText(e), true);
      setBusy(null);
    }
  };

  const marks = sub?.status === 'graded' ? sub.corrections : sub?.aiGrade?.items;
  return (
    <div className="mx-auto max-w-3xl">
      <button className="btn btn-quiet !bg-paper mb-4" onClick={onClose}><ArrowLeft size={18} /> Danh sách bài</button>
      <header className="panel mb-4">
        <h1 className="poster text-2xl md:text-3xl">{ex.title}</h1>
        {ex.description && <p className="muted mt-1">{ex.description}</p>}
        {locked && sub.status === 'graded' && (
          <div className="mt-4 rounded-xl bg-[#d9f2e4] p-4"><p className="text-sm font-semibold text-good">Cô đã chấm</p><p className="poster text-4xl">{sub.score}</p>{sub.feedback && <p className="mt-1 whitespace-pre-wrap">{sub.feedback}</p>}</div>
        )}
        {locked && sub.status !== 'graded' && (
          <div className="mt-4 rounded-xl bg-[#fff1cc] p-4">
            <p className="font-semibold">{sub.aiGrade ? `Điểm tạm AI chấm: ${sub.aiGrade.score}/10` : 'Đã nộp, đang chờ cô chấm'}</p>
            {sub.aiGrade && <p className="mt-1">{sub.aiGrade.feedback}</p>}
            <p className="muted mt-1 text-sm">Điểm chính thức có sau khi cô duyệt.</p>
          </div>
        )}
      </header>

      {ex.sections.map((s, si) => (
        <section key={si} className="panel mb-4">
          <h2 className="text-lg font-bold">{s.title}</h2>
          <ol className="mt-4 grid gap-6">
            {s.questions.map((q, qi) => {
              const key = `${si}-${qi}`;
              const value = answers[key] ?? '';
              if (locked) return <li key={key}><Marked question={q} answer={value} mark={marks?.[key]} /></li>;
              const hint = s.type !== 'multiple_choice' ? getQuestionHint(q, s.type) : null;
              // Old exercises have curated hints; new ones only get the generic text, which isn't worth a button
              const useful = hint && !/^[💡🎯]/u.test(hint.hint1);
              const set = (v: string) => setAnswers((a) => ({ ...a, [key]: v }));
              return (
                <li key={key}>
                  <div className="flex items-start justify-between gap-3">
                    <label htmlFor={key} className="whitespace-pre-wrap text-lg font-medium leading-relaxed">{q}</label>
                    {useful && (hints[key] ?? 0) < 2 && <button type="button" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-teal" onClick={() => setHints((h) => ({ ...h, [key]: (h[key] ?? 0) + 1 }))}><Lightbulb size={16} /> {hints[key] ? 'Xem đáp án mẫu' : 'Gợi ý'}</button>}
                  </div>
                  {!!hints[key] && hint && <p className="mt-1 rounded-lg bg-[#fff1cc] px-3 py-1.5 text-sm">{hint.hint1}{hints[key] > 1 && <><br />{hint.hint2}</>}</p>}
                  {s.type === 'multiple_choice' ? (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">{(s.choices?.[qi]?.list ?? []).map((c) => <button key={c} type="button" aria-pressed={value === c} className="pick" onClick={() => set(c)}>{c}</button>)}</div>
                  ) : TYPES[s.type]?.long || s.splitMode === 'paragraph' ? (
                    <textarea id={key} className="field mt-2 min-h-24" placeholder={TYPES[s.type]?.ask} value={value} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <input id={key} className="field mt-2" placeholder={TYPES[s.type]?.ask} value={value} onChange={(e) => set(e.target.value)} />
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      {!locked && (
        <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-[1.125rem] bg-stage p-4 text-white lg:bottom-4">
          <div className="min-w-40 flex-1"><p className="mb-1.5 text-sm font-semibold">Đã làm {filled}/{total} câu</p><Progress value={filled} max={total} dark /></div>
          <button className="btn btn-stage" disabled={!!busy} onClick={async () => {
            setBusy('draft');
            try { await store('draft'); toast('Đã lưu nháp'); } catch (e) { toast(errorText(e), true); }
            setBusy(null);
          }}>{busy === 'draft' ? 'Đang lưu…' : 'Lưu nháp'}</button>
          <button className="btn btn-main" disabled={!!busy || !filled} onClick={send}>{busy === 'ai' ? 'AI đang chấm…' : busy === 'send' ? 'Đang nộp…' : 'Nộp bài'}</button>
        </div>
      )}
    </div>
  );
}
