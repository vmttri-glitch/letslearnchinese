import { useState } from 'react';
import { addDoc, collection, doc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, Plus, Sparkles, Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { draftExercise } from '../../lib/api';
import { useMe } from '../../lib/store';
import type { ExerciseItem, ExerciseSection, Profile } from '../../types';
import { errorText } from '../../ui/bits';
import { TYPES } from './shared';

interface Q { id: number; text: string; choices: string[] }
interface Sec { id: number; title: string; type: ExerciseSection['type']; qs: Q[] }
let nextId = 1;
const newQ = (text = '', choices: string[] = ['', '', '', '']): Q => ({ id: nextId++, text, choices });
const toSec = (s: ExerciseSection): Sec => ({ id: nextId++, title: s.title, type: s.type, qs: s.questions.map((q, i) => newQ(q, [...(s.choices?.[i]?.list ?? []), '', '', '', ''].slice(0, Math.max(4, s.choices?.[i]?.list.length ?? 0)))) });

export default function Editor({ ex, students, onClose }: { ex?: ExerciseItem; students: Profile[]; onClose: () => void }) {
  const { user, profile, toast } = useMe();
  const [title, setTitle] = useState(ex?.title ?? '');
  const [description, setDescription] = useState(ex?.description ?? '');
  const [hsk, setHsk] = useState(ex?.hsk ?? 1);
  const [due, setDue] = useState(ex?.dueDate ?? '');
  const [to, setTo] = useState<string[]>(ex?.assignedTo ?? []);
  const [secs, setSecs] = useState<Sec[]>(() => ex?.sections.map(toSec) ?? [{ id: nextId++, title: 'Phần 1', type: 'translate_vi', qs: [newQ()] }]);
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState<'ai' | 'save' | null>(null);

  const sec = (id: number, f: (s: Sec) => Sec) => setSecs((l) => l.map((s) => (s.id === id ? f(s) : s)));
  const q = (sid: number, qid: number, f: (q: Q) => Q) => sec(sid, (s) => ({ ...s, qs: s.qs.map((x) => (x.id === qid ? f(x) : x)) }));

  const draft = async () => {
    setBusy('ai');
    try {
      const d = await draftExercise(ask, hsk, '');
      if (!title) setTitle(d.title);
      if (!description) setDescription(d.description);
      setSecs((l) => [...l.filter((s) => s.qs.some((x) => x.text.trim())), ...d.sections.map(toSec)]);
      setAsk('');
    } catch (e) {
      toast(errorText(e), true);
    }
    setBusy(null);
  };

  const save = async () => {
    const sections: ExerciseSection[] = secs
      .map((s) => {
        const mc = s.type === 'multiple_choice';
        const qs = s.qs.map((x) => ({ text: x.text.trim(), list: [...new Set(x.choices.map((c) => c.trim()).filter(Boolean))] })).filter((x) => x.text);
        if (mc && qs.some((x) => x.list.length < 2)) throw new Error(`"${s.title}" có câu trắc nghiệm chưa đủ 2 lựa chọn khác nhau.`);
        return { title: s.title.trim() || TYPES[s.type].vi, type: s.type, questions: qs.map((x) => x.text), ...(mc ? { choices: qs.map((x) => ({ list: x.list })) } : {}), ...(s.type === 'translate_passage' || s.type === 'reading' ? { splitMode: 'paragraph' as const } : {}) };
      })
      .filter((s) => s.questions.length);
    if (!sections.length) throw new Error('Bài tập cần ít nhất một câu hỏi.');
    const data = { title: title.trim(), description: description.trim(), sections, hsk, dueDate: due, assignedTo: to };
    if (ex) await updateDoc(doc(db, 'exercises', ex.id), data);
    else await addDoc(collection(db, 'exercises'), { ...data, createdBy: user.id, creatorName: profile.displayName, createdAt: new Date().toISOString() });
    toast(ex ? 'Đã lưu bài tập' : 'Đã giao bài');
    onClose();
  };

  return (
    <form
      className="mx-auto max-w-3xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy('save');
        try {
          await save();
        } catch (x) {
          toast(errorText(x), true);
          setBusy(null);
        }
      }}
    >
      <button type="button" className="btn btn-quiet !bg-paper mb-4" onClick={onClose}><ArrowLeft size={18} /> Quay lại</button>
      <section className="stage mb-4 rounded-[1.125rem] p-5 md:p-6">
        <label htmlFor="ask" className="text-lg font-bold">Nhờ AI soạn nháp</label>
        <p className="muted text-sm">Mô tả bài bạn muốn. AI thêm câu hỏi vào bên dưới để bạn chỉnh.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input id="ask" className="field" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="10 câu ôn 把 và 被, chủ đề nhà cửa" />
          <button type="button" className="btn bg-gold text-ink" disabled={!ask.trim() || !!busy} onClick={draft}><Sparkles size={18} /> {busy === 'ai' ? 'Đang soạn…' : 'Soạn nháp'}</button>
        </div>
      </section>
      <section className="panel mb-4 grid gap-4">
        <div><label className="label" htmlFor="t">Tên bài tập</label><input id="t" required className="field font-semibold" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className="label" htmlFor="d">Dặn dò</label><textarea id="d" className="field" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="h">Cấp HSK</label><select id="h" className="field" value={hsk} onChange={(e) => setHsk(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>HSK {n}</option>)}</select></div>
          <div><label className="label" htmlFor="due">Hạn nộp</label><input id="due" type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} /></div>
        </div>
        <fieldset>
          <legend className="label">Giao cho</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!to.length} className="pick min-h-11 !py-1.5 font-medium" onClick={() => setTo([])}>Cả lớp</button>
            {students.map((s) => <button key={s.id} type="button" aria-pressed={to.includes(s.id)} className="pick min-h-11 !py-1.5 font-medium" onClick={() => setTo((l) => (l.includes(s.id) ? l.filter((x) => x !== s.id) : [...l, s.id]))}>{s.displayName}</button>)}
          </div>
        </fieldset>
      </section>
      {secs.map((s) => (
        <section key={s.id} className="panel mb-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_14rem_auto]">
            <input aria-label="Tên phần" className="field font-semibold" value={s.title} onChange={(e) => sec(s.id, (x) => ({ ...x, title: e.target.value }))} />
            <select aria-label="Dạng câu hỏi" className="field" value={s.type} onChange={(e) => sec(s.id, (x) => ({ ...x, type: e.target.value as Sec['type'] }))}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.vi}</option>)}</select>
            <button type="button" aria-label="Xóa phần này" className="btn btn-quiet !px-3" onClick={() => setSecs((l) => l.filter((x) => x.id !== s.id))}><Trash2 size={18} /></button>
          </div>
          <ol className="mt-4 grid gap-3">
            {s.qs.map((x, i) => (
              <li key={x.id} className="flex items-start gap-2">
                <span className="w-6 pt-3 text-right text-sm font-semibold text-soft">{i + 1}</span>
                <div className="flex-1">
                  <textarea
                    aria-label={`Câu ${i + 1}`}
                    rows={TYPES[s.type].long && s.type !== 'make_sentence' ? 4 : 1}
                    className="field"
                    placeholder={s.type === 'reorder' ? '我 / 昨天 / 去 / 学校 / 了' : i === 0 ? 'Nhập câu hỏi. Dán nhiều dòng để tạo nhiều câu.' : ''}
                    value={x.text}
                    onChange={(e) => q(s.id, x.id, (y) => ({ ...y, text: e.target.value }))}
                    onPaste={(e) => {
                      const lines = e.clipboardData.getData('text').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                      if (lines.length < 2 || s.type === 'translate_passage' || s.type === 'reading' || x.text.trim()) return;
                      e.preventDefault();
                      sec(s.id, (y) => ({ ...y, qs: y.qs.flatMap((z) => (z.id === x.id ? lines.map((l) => newQ(l)) : [z])) }));
                    }}
                  />
                  {s.type === 'multiple_choice' && <div className="mt-2 grid gap-2 sm:grid-cols-2">{x.choices.map((c, ci) => <input key={ci} aria-label={`Lựa chọn ${ci + 1}`} className="field !py-1.5" placeholder={`Lựa chọn ${ci + 1}`} value={c} onChange={(e) => q(s.id, x.id, (y) => ({ ...y, choices: y.choices.map((z, zi) => (zi === ci ? e.target.value : z)) }))} />)}</div>}
                </div>
                <button type="button" aria-label={`Xóa câu ${i + 1}`} className="p-3 text-soft hover:text-verm" onClick={() => sec(s.id, (y) => ({ ...y, qs: y.qs.filter((z) => z.id !== x.id) }))}><Trash2 size={17} /></button>
              </li>
            ))}
          </ol>
          <button type="button" className="btn btn-quiet mt-3" onClick={() => sec(s.id, (x) => ({ ...x, qs: [...x.qs, newQ()] }))}><Plus size={17} /> Thêm câu</button>
        </section>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-quiet !bg-paper" onClick={() => setSecs((l) => [...l, { id: nextId++, title: `Phần ${l.length + 1}`, type: 'make_sentence', qs: [newQ()] }])}><Plus size={17} /> Thêm phần</button>
        <button className="btn btn-main" disabled={!!busy || !title.trim()}>{busy === 'save' ? 'Đang lưu…' : ex ? 'Lưu thay đổi' : 'Giao bài'}</button>
      </div>
    </form>
  );
}
