import { useState } from 'react';
import { doc, getDoc, increment, updateDoc, writeBatch } from 'firebase/firestore';
import { ArrowLeft, Check, Sparkles, X } from 'lucide-react';
import { db } from '../../firebase';
import { gradeHomework } from '../../lib/api';
import { dayKey } from '../../lib/date';
import { bandOf, gainFor, MAX_POINTS } from '../../lib/skills';
import { useMe } from '../../lib/store';
import type { AiGrade, ExerciseItem, ExerciseSubmission, Profile, QuestionCorrection } from '../../types';
import { errorText } from '../../ui/bits';
import { Marked } from './shared';

/** Publishes the teacher's marks and pays the learner's writing and grammar skills for the work. */
export async function approve(sub: ExerciseSubmission, ex: ExerciseItem | undefined, score: string, feedback: string, marks: Record<string, QuestionCorrection>) {
  const corrections: Record<string, QuestionCorrection> = {};
  for (const [k, m] of Object.entries(marks)) {
    // Firestore rejects undefined, so only copy what is really there
    const c: QuestionCorrection = {};
    if (typeof m.isCorrect === 'boolean') c.isCorrect = m.isCorrect;
    if (m.correction?.trim()) c.correction = m.correction.trim();
    if (m.teacherNote?.trim()) c.teacherNote = m.teacherNote.trim();
    if (Object.keys(c).length) corrections[k] = c;
  }
  const batch = writeBatch(db);
  batch.update(doc(db, 'exercise_submissions', sub.id), { status: 'graded', score, feedback: feedback.trim(), corrections, gradedAt: new Date().toISOString() });
  const ref = doc(db, 'profiles', sub.studentId);
  const snap = await getDoc(ref);
  const value = Number(score.replace(',', '.').split('/')[0]);
  if (snap.exists() && sub.status !== 'graded' && value > 0) {
    const { skills } = snap.data() as Profile;
    const add = (points: number, base: number) => Math.min(MAX_POINTS, points + gainFor(points, ex?.hsk ?? bandOf(points), base));
    const ten = Math.min(10, value);
    batch.update(ref, { skills: { ...skills, writing: add(skills.writing, ten * 6), grammar: add(skills.grammar, ten * 3) }, xp: increment(Math.round(ten * 10)), [`days.${dayKey()}`]: increment(Math.round(ten * 10)) });
  }
  await batch.commit();
}

export default function Grade({ sub, ex, onClose }: { sub: ExerciseSubmission; ex?: ExerciseItem; onClose: () => void }) {
  const { toast } = useMe();
  const [ai, setAi] = useState<AiGrade | undefined>(sub.aiGrade);
  const graded = sub.status === 'graded';
  const [marks, setMarks] = useState<Record<string, QuestionCorrection>>((graded ? sub.corrections : sub.aiGrade?.items) ?? {});
  const [score, setScore] = useState(graded ? (sub.score ?? '') : sub.aiGrade ? String(sub.aiGrade.score) : '');
  const [feedback, setFeedback] = useState((graded ? sub.feedback : sub.aiGrade?.feedback) ?? '');
  const [busy, setBusy] = useState<'ai' | 'save' | null>(null);
  const set = (k: string, patch: QuestionCorrection) => setMarks((m) => ({ ...m, [k]: { ...m[k], ...patch } }));
  const sections = ex?.sections ?? [{ title: 'Bài làm (đề gốc đã bị xóa)', questions: [] as string[] }];
  const wrong = Object.values(marks).filter((m) => m.isCorrect === false).length;

  return (
    <div className="mx-auto max-w-3xl">
      <button className="btn btn-quiet !bg-paper mb-4" onClick={onClose}><ArrowLeft size={18} /> Danh sách bài nộp</button>
      <header className="panel mb-4 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="poster text-2xl md:text-3xl">{sub.studentName}</h1><p className="muted">{sub.exerciseTitle}</p></div>
        {ex && (
          <button
            className="btn btn-teal"
            disabled={!!busy}
            onClick={async () => {
              setBusy('ai');
              try {
                const g = await gradeHomework(ex, sub.answers);
                setAi(g);
                setMarks(g.items);
                setScore(String(g.score));
                setFeedback(g.feedback);
                await updateDoc(doc(db, 'exercise_submissions', sub.id), { aiGrade: g });
              } catch (e) {
                toast(errorText(e), true);
              }
              setBusy(null);
            }}
          >
            <Sparkles size={18} /> {busy === 'ai' ? 'AI đang chấm…' : ai ? 'Cho AI chấm lại' : 'Cho AI chấm trước'}
          </button>
        )}
      </header>
      {ai && !graded && <p className="notice notice-ok mb-4">AI đã điền sẵn bên dưới. Cô sửa chỗ nào chưa đúng rồi duyệt.</p>}
      {sections.map((s, si) => (
        <section key={si} className="panel mb-4">
          <h2 className="text-lg font-bold">{s.title}</h2>
          <ol className="mt-4 grid gap-6">
            {(ex ? s.questions : Object.values(sub.answers)).map((q, qi) => {
              const key = ex ? `${si}-${qi}` : Object.keys(sub.answers)[qi];
              const m = marks[key] ?? {};
              return (
                <li key={key}>
                  <Marked question={ex ? q : `Câu ${qi + 1}`} answer={sub.answers[key] ?? ''} mark={m}>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" aria-pressed={m.isCorrect === true} className={`btn !min-h-9 !py-1 text-sm ${m.isCorrect === true ? 'bg-good text-white' : 'btn-quiet'}`} onClick={() => set(key, { isCorrect: true })}><Check size={16} /> Đúng</button>
                      <button type="button" aria-pressed={m.isCorrect === false} className={`btn !min-h-9 !py-1 text-sm ${m.isCorrect === false ? 'btn-main' : 'btn-quiet'}`} onClick={() => set(key, { isCorrect: false })}><X size={16} /> Cần sửa</button>
                    </div>
                    {(m.isCorrect === false || m.correction || m.teacherNote) && (
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <textarea aria-label="Câu sửa đúng" className="field min-h-12 !py-2" rows={1} placeholder="Câu sửa đúng" value={m.correction ?? ''} onChange={(e) => set(key, { correction: e.target.value })} />
                        <textarea aria-label="Giải thích" className="field min-h-12 !py-2" rows={1} placeholder="Giải thích cho học viên" value={m.teacherNote ?? ''} onChange={(e) => set(key, { teacherNote: e.target.value })} />
                      </div>
                    )}
                  </Marked>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy('save');
          try {
            await approve(sub, ex, score.trim(), feedback, marks);
            toast(`Đã gửi điểm cho ${sub.studentName}`);
            onClose();
          } catch (x) {
            toast(errorText(x), true);
            setBusy(null);
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
          <div><label className="label" htmlFor="score">Điểm</label><input id="score" required className="field poster !text-3xl" value={score} onChange={(e) => setScore(e.target.value)} /><p className="muted mt-1 text-sm">{wrong} câu cần sửa</p></div>
          <div><label className="label" htmlFor="fb">Nhận xét</label><textarea id="fb" className="field min-h-28" value={feedback} onChange={(e) => setFeedback(e.target.value)} /></div>
        </div>
        <button className="btn btn-main mt-4" disabled={!!busy || !score.trim()}>{busy === 'save' ? 'Đang gửi…' : graded ? 'Lưu điểm đã sửa' : 'Duyệt và gửi điểm'}</button>
      </form>
    </div>
  );
}
