import { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { EXERCISES } from '../data/exercises';
import { useMe } from '../lib/store';
import { viDay } from '../lib/date';
import type { ExerciseItem, ExerciseSubmission, Profile } from '../types';
import { Empty, errorText, Loading, PageHead } from '../ui/bits';
import Editor from './homework/Editor';
import Grade, { approve } from './homework/Grade';
import { answered, isLate, isMine, questionCount } from './homework/shared';
import Solve from './homework/Solve';

const BUILT_IN = EXERCISES.map((e) => ({ ...e, isBuiltIn: true })) as ExerciseItem[];

export default function Homework() {
  const { user } = useMe();
  const teacher = user.role === 'teacher';
  const [custom, setCustom] = useState<ExerciseItem[] | null>(null);
  const [subs, setSubs] = useState<ExerciseSubmission[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const fail = (e: unknown) => {
      console.error(e);
      setError(errorText(e));
      setCustom((c) => c ?? []);
      setSubs((s) => s ?? []);
    };
    const all = collection(db, 'exercise_submissions');
    const a = onSnapshot(collection(db, 'exercises'), (s) => setCustom(s.docs.map((d) => ({ ...(d.data() as ExerciseItem), id: d.id })).sort((x, y) => (y.createdAt ?? '').localeCompare(x.createdAt ?? ''))), fail);
    const b = onSnapshot(teacher ? all : query(all, where('studentId', '==', user.id)), (s) => setSubs(s.docs.map((d) => ({ ...(d.data() as ExerciseSubmission), id: d.id })).sort((x, y) => y.submittedAt.localeCompare(x.submittedAt))), fail);
    return () => {
      a();
      b();
    };
  }, [teacher, user.id]);
  if (!custom || !subs) return <Loading />;
  return (
    <>
      {error && <p className="notice mb-4">{error}</p>}
      {teacher ? <TeacherView custom={custom} subs={subs} /> : <StudentView custom={custom} subs={subs} />}
    </>
  );
}

function StudentView({ custom, subs }: { custom: ExerciseItem[]; subs: ExerciseSubmission[] }) {
  const { user } = useMe();
  const [open, setOpen] = useState<{ ex: ExerciseItem; sub?: ExerciseSubmission } | null>(null);
  const latest = (id: string) => subs.find((s) => s.exerciseId === id);
  if (open) return <Solve key={open.ex.id + (open.sub?.id ?? '')} ex={open.ex} sub={open.sub} onClose={() => setOpen(null)} />;
  const mine = custom.filter((e) => isMine(e, user.id));
  const todo = mine.filter((e) => !latest(e.id) || latest(e.id)!.status === 'draft');
  const handed = [...mine, ...BUILT_IN].filter((e) => latest(e.id) && latest(e.id)!.status !== 'draft');
  const extra = BUILT_IN.filter((e) => !latest(e.id) || latest(e.id)!.status === 'draft');
  const card = (ex: ExerciseItem) => {
    const sub = latest(ex.id);
    const state = !sub ? null : sub.status === 'draft' ? `Nháp ${answered(sub)}/${questionCount(ex)}` : sub.status === 'graded' ? 'Cô đã chấm' : sub.aiGrade ? 'Chờ cô duyệt' : 'Chờ chấm';
    const score = sub?.status === 'graded' ? sub.score : sub?.aiGrade && sub.status !== 'draft' ? sub.aiGrade.score : null;
    return (
      <li key={ex.id}>
        <button className="flex w-full items-center gap-4 rounded-[1.125rem] bg-paper p-5 text-left transition-colors hover:bg-white" onClick={() => setOpen({ ex, sub })}>
          <span className="min-w-0 flex-1">
            <b className="block text-lg leading-snug">{ex.title}</b>
            <span className="muted text-sm">{questionCount(ex)} câu{ex.hsk ? `, HSK ${ex.hsk}` : ''}{ex.dueDate && <span className={isLate(ex) && (!sub || sub.status === 'draft') ? 'font-bold text-verm' : ''}>, hạn {viDay(ex.dueDate)}</span>}</span>
          </span>
          {score != null && <span className={`poster text-3xl ${sub!.status === 'graded' ? 'text-good' : 'text-soft'}`}>{score}</span>}
          <span className={`chip shrink-0 ${sub?.status === 'graded' ? 'bg-[#d9f2e4] text-good' : sub && sub.status !== 'draft' ? 'bg-[#fff1cc]' : ''}`}>{state ?? 'Làm bài'}</span>
        </button>
      </li>
    );
  };
  const group = (title: string, list: ExerciseItem[]) => list.length > 0 && <section className="mb-7"><h2 className="mb-3 text-lg font-bold">{title}</h2><ul className="grid gap-3">{list.map(card)}</ul></section>;
  return (
    <>
      <PageHead title="Bài tập">Nộp xong AI chấm ngay để bạn xem trước. Điểm chính thức do cô duyệt.</PageHead>
      {todo.length === 0 && <div className="mb-7"><Empty title="Không còn bài nào phải nộp">Khi cô giao bài mới, bài sẽ hiện ở đây.</Empty></div>}
      {group('Cần làm', todo)}
      {group('Đã nộp', handed)}
      {group('Bài luyện thêm', extra)}
    </>
  );
}

function TeacherView({ custom, subs }: { custom: ExerciseItem[]; subs: ExerciseSubmission[] }) {
  const { toast } = useMe();
  const [tab, setTab] = useState<'inbox' | 'assigned'>('inbox');
  const [grading, setGrading] = useState<string | null>(null);
  const [editing, setEditing] = useState<ExerciseItem | 'new' | null>(null);
  const [students, setStudents] = useState<Profile[]>([]);
  const [busy, setBusy] = useState('');
  useEffect(() => {
    getDocs(collection(db, 'profiles')).then((s) => setStudents(s.docs.map((d) => ({ ...(d.data() as Profile), id: d.id })).filter((p) => p.role === 'student'))).catch(console.error);
  }, []);
  const byId = useMemo(() => new Map([...BUILT_IN, ...custom].map((e) => [e.id, e])), [custom]);
  const handed = subs.filter((s) => s.status !== 'draft');
  const waiting = handed.filter((s) => s.status !== 'graded');
  const done = handed.filter((s) => s.status === 'graded');
  const sub = grading && subs.find((s) => s.id === grading);
  if (sub) return <Grade key={sub.id} sub={sub} ex={byId.get(sub.exerciseId)} onClose={() => setGrading(null)} />;
  if (editing) return <Editor ex={editing === 'new' ? undefined : editing} students={students} onClose={() => setEditing(null)} />;

  const row = (s: ExerciseSubmission) => (
    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
      <button className="min-w-0 flex-1 text-left" onClick={() => setGrading(s.id)}><b className="block hover:underline">{s.studentName}</b><span className="muted block truncate text-sm">{s.exerciseTitle}, nộp {viDay(s.submittedAt)}</span></button>
      {s.status === 'graded' ? <span className="poster text-2xl text-good">{s.score}</span> : s.aiGrade ? (
        <>
          <span className="text-right text-sm"><span className="muted">AI chấm</span> <b className="poster text-2xl">{s.aiGrade.score}</b></span>
          <button className="btn btn-quiet" onClick={() => setGrading(s.id)}>Xem bài</button>
          <button
            className="btn btn-main"
            disabled={busy === s.id}
            onClick={async () => {
              setBusy(s.id);
              try {
                await approve(s, byId.get(s.exerciseId), String(s.aiGrade!.score), s.aiGrade!.feedback, s.aiGrade!.items);
                toast(`Đã gửi điểm cho ${s.studentName}`);
              } catch (e) {
                toast(errorText(e), true);
              }
              setBusy('');
            }}
          >
            Duyệt
          </button>
        </>
      ) : <button className="btn btn-teal" onClick={() => setGrading(s.id)}>Chấm bài</button>}
    </li>
  );
  const seg = (on: boolean) => `min-h-11 rounded-xl px-4 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-paper hover:bg-white'}`;
  return (
    <>
      <PageHead title="Bài tập" action={<button className="btn btn-main" onClick={() => setEditing('new')}><Plus size={18} /> Soạn bài mới</button>}>AI chấm trước mỗi bài nộp. Học viên chỉ nhận điểm chính thức khi cô duyệt.</PageHead>
      <div className="mb-4 flex gap-2">
        <button aria-pressed={tab === 'inbox'} className={seg(tab === 'inbox')} onClick={() => setTab('inbox')}>Bài nộp ({waiting.length} chờ duyệt)</button>
        <button aria-pressed={tab === 'assigned'} className={seg(tab === 'assigned')} onClick={() => setTab('assigned')}>Bài đã giao ({custom.length})</button>
      </div>
      {tab === 'inbox' ? (
        <>
          {waiting.length ? <ul className="panel divide-y divide-line !py-2">{waiting.map(row)}</ul> : <Empty title="Đã duyệt hết">Bài nộp mới sẽ hiện ở đây kèm điểm AI chấm sẵn.</Empty>}
          {done.length > 0 && <><h2 className="mb-3 mt-7 text-lg font-bold">Đã duyệt</h2><ul className="panel divide-y divide-line !py-2">{done.slice(0, 40).map(row)}</ul></>}
        </>
      ) : custom.length === 0 ? <Empty title="Chưa giao bài nào" action={<button className="btn btn-main" onClick={() => setEditing('new')}>Soạn bài đầu tiên</button>}>Tự soạn hoặc nhờ AI viết nháp trong vài giây.</Empty> : (
        <ul className="grid gap-3">
          {custom.map((ex) => {
            const target = ex.assignedTo?.length ? ex.assignedTo.length : students.length;
            const got = new Set(handed.filter((s) => s.exerciseId === ex.id).map((s) => s.studentId)).size;
            return (
              <li key={ex.id} className="panel flex flex-wrap items-center gap-4 !py-4">
                <div className="min-w-0 flex-1"><b className="text-lg">{ex.title}</b><p className="muted text-sm">{questionCount(ex)} câu, {ex.assignedTo?.length ? `giao cho ${ex.assignedTo.length} người` : 'giao cả lớp'}{ex.dueDate ? `, hạn ${viDay(ex.dueDate)}` : ''}</p></div>
                <span className="text-sm font-semibold">Đã nộp {got}/{target}</span>
                <button aria-label={`Sửa ${ex.title}`} className="btn btn-quiet !px-3" onClick={() => setEditing(ex)}><Pencil size={17} /></button>
                <button aria-label={`Xóa ${ex.title}`} className="btn btn-quiet !px-3" onClick={() => confirm(`Xóa bài "${ex.title}"? Các bài đã nộp vẫn được giữ.`) && deleteDoc(doc(db, 'exercises', ex.id)).catch((e) => toast(errorText(e), true))}><Trash2 size={17} /></button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
