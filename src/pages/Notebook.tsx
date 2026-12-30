import { useEffect, useMemo, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import { db } from '../firebase';
import { useMe } from '../lib/store';
import { addWords, useWords } from '../lib/words';
import { viDay } from '../lib/date';
import { findWord } from '../data/hskService';
import type { Profile, Word } from '../types';
import { Empty, errorText, Loading, PageHead, Speaker } from '../ui/bits';

const STATUS = { new: { vi: 'Mới', cls: 'bg-mist text-soft' }, known: { vi: 'Đã nhớ', cls: 'bg-[#d9f2e4] text-good' }, forgot: { vi: 'Đã quên', cls: 'bg-[#fde3de] text-verm' } };
const statusOf = (w: Word) => w.status ?? 'new';

export default function Notebook() {
  const { user, patchProfile, toast } = useMe();
  const teacher = user.role === 'teacher';
  const [uid, setUid] = useState(user.id);
  const [students, setStudents] = useState<Profile[]>([]);
  const { words, error } = useWords(uid);
  const [filter, setFilter] = useState<'all' | 'new' | 'known' | 'forgot' | 'grammar'>('all');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [shown, setShown] = useState(60);

  useEffect(() => {
    if (teacher) getDocs(collection(db, 'profiles')).then((s) => setStudents(s.docs.map((d) => ({ ...(d.data() as Profile), id: d.id })).filter((p) => p.id !== user.id))).catch(console.error);
  }, [teacher, user.id]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (words ?? []).filter(
      (w) => (filter === 'all' || (filter === 'grammar' ? w.kind === 'grammar' : statusOf(w) === filter)) && (!q || `${w.word} ${w.pinyin} ${w.meaning}`.toLowerCase().includes(q)),
    );
  }, [words, filter, search]);

  const remove = async (w: Word) => {
    if (!confirm(`Xóa "${w.word}" khỏi sổ từ?`)) return;
    try {
      await deleteDoc(doc(db, 'words', w.id));
      if (uid === user.id) await patchProfile({ learned: Math.max(0, words!.length - 1) });
    } catch (e) {
      toast(errorText(e), true);
    }
  };

  return (
    <>
      <PageHead title="Sổ từ" action={uid === user.id && <button className="btn btn-main" onClick={() => setAdding((a) => !a)}><Plus size={18} /> Thêm từ</button>}>
        Mọi từ và ngữ pháp đã học. Từ nào nhớ đều sẽ giãn dần lịch ôn.
      </PageHead>
      {teacher && (
        <div className="mb-4 max-w-sm">
          <label className="label" htmlFor="whose">Sổ từ của</label>
          <select id="whose" className="field" value={uid} onChange={(e) => setUid(e.target.value)}>
            <option value={user.id}>Tôi</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.displayName}</option>)}
          </select>
        </div>
      )}
      {adding && uid === user.id && <AddWord words={words ?? []} onDone={() => setAdding(false)} />}
      {error && <p className="notice mb-4">Không tải được sổ từ. Hãy tải lại trang.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {([['all', 'Tất cả'], ['new', 'Mới'], ['known', 'Đã nhớ'], ['forgot', 'Đã quên'], ['grammar', 'Ngữ pháp']] as const).map(([k, v]) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${filter === k ? 'bg-ink text-white' : 'bg-paper hover:bg-white'}`}>{v}</button>
        ))}
        <input aria-label="Tìm từ" className="field ml-auto !w-full sm:!w-60" placeholder="Tìm chữ, pinyin, nghĩa" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {!words ? <Loading /> : list.length === 0 ? (
        <Empty title={words.length ? 'Không có từ nào khớp' : 'Sổ từ còn trống'}>{words.length ? 'Thử bộ lọc hoặc từ khóa khác.' : 'Tải slide ở mục Bài học, hoặc thêm từng từ bằng nút phía trên.'}</Empty>
      ) : (
        <>
          <ul className="panel divide-y divide-line !py-2">
            {list.slice(0, shown).map((w) => (
              <li key={w.id} className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-1 py-3.5 md:grid-cols-[13rem_1fr_auto]">
                <div className="flex items-center gap-3">
                  <Speaker text={w.word} />
                  <div className="min-w-0"><p lang="zh" className={`zh font-black ${w.word.length > 6 ? 'text-base' : 'text-2xl'}`}>{w.word}</p><p className="muted text-sm">{w.pinyin}</p></div>
                </div>
                <div className="max-md:col-span-2 max-md:row-start-2">
                  <p className="font-medium">{w.meaning}</p>
                  {w.example && <p className="muted text-sm">{w.example}</p>}
                  {w.teacherExample && <p className="mt-1 text-sm"><b className="text-teal">Cô viết:</b> {w.teacherExample}</p>}
                  {teacher && uid !== user.id && <TeacherExample w={w} />}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`chip ${STATUS[statusOf(w)].cls}`} title={w.due ? `Ôn lại ${viDay(w.due)}` : undefined}>{STATUS[statusOf(w)].vi}</span>
                  <button aria-label={`Xóa ${w.word}`} className="p-2 text-soft hover:text-verm" onClick={() => remove(w)}><Trash2 size={17} /></button>
                </div>
              </li>
            ))}
          </ul>
          {list.length > shown && <button className="btn btn-quiet mt-4 !bg-paper" onClick={() => setShown((n) => n + 60)}>Xem thêm {list.length - shown} từ</button>}
        </>
      )}
    </>
  );
}

function TeacherExample({ w }: { w: Word }) {
  const { toast } = useMe();
  const [text, setText] = useState<string | null>(null);
  if (text === null) return <button className="mt-1 text-sm font-semibold text-teal underline underline-offset-4" onClick={() => setText(w.teacherExample ?? '')}>{w.teacherExample ? 'Sửa ví dụ của cô' : 'Thêm ví dụ cho học viên'}</button>;
  return (
    <form
      className="mt-2 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await updateDoc(doc(db, 'words', w.id), { teacherExample: text.trim() });
          setText(null);
        } catch (x) {
          toast(errorText(x), true);
        }
      }}
    >
      <input autoFocus aria-label="Ví dụ của cô" className="field" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-teal">Lưu</button>
    </form>
  );
}

function AddWord({ words, onDone }: { words: Word[]; onDone: () => void }) {
  const { user, patchProfile, toast } = useMe();
  const [w, setW] = useState({ word: '', pinyin: '', meaning: '', example: '' });
  const onWord = (word: string) => {
    const hit = findWord(word.trim());
    setW((p) => (hit ? { word, pinyin: hit.pinyin, meaning: hit.meaning, example: hit.exampleZh ? `${hit.exampleZh} (${hit.exampleVi})` : '' } : { ...p, word }));
  };
  return (
    <form
      className="panel rise mb-5"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          const n = await addWords(user.id, [{ ...w, word: w.word.trim(), kind: 'word' }], words);
          if (!n) return toast('Từ này đã có trong sổ', true);
          await patchProfile({ learned: words.length + 1 });
          toast(`Đã thêm ${w.word.trim()}`);
          onDone();
        } catch (x) {
          toast(errorText(x), true);
        }
      }}
    >
      <p className="muted mb-3 text-sm">Gõ chữ Hán trước. Nếu từ có trong HSK, phần còn lại tự điền.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="nw">Chữ Hán</label><input id="nw" lang="zh" required autoFocus className="field zh" value={w.word} onChange={(e) => onWord(e.target.value)} /></div>
        <div><label className="label" htmlFor="np">Pinyin</label><input id="np" className="field" value={w.pinyin} onChange={(e) => setW({ ...w, pinyin: e.target.value })} /></div>
        <div><label className="label" htmlFor="nm">Nghĩa</label><input id="nm" required className="field" value={w.meaning} onChange={(e) => setW({ ...w, meaning: e.target.value })} /></div>
        <div><label className="label" htmlFor="ne">Ví dụ</label><input id="ne" className="field" value={w.example} onChange={(e) => setW({ ...w, example: e.target.value })} /></div>
      </div>
      <button className="btn btn-teal mt-4">Thêm vào sổ</button>
    </form>
  );
}
