import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileUp, Trash2 } from 'lucide-react';
import { readLesson, type LessonDraft, type LessonEntry } from '../lib/api';
import { useMe } from '../lib/store';
import { addWords, useWords } from '../lib/words';
import { charBand } from '../lib/skills';
import { errorText, Loading, PageHead } from '../ui/bits';
import Character from '../ui/Character';

type Row = LessonEntry & { kind: 'word' | 'grammar' };

export default function Lessons() {
  const { user, profile, award, toast } = useMe();
  const { words, error: wordsFailed } = useWords(user.id);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState<'reading' | 'saving' | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<(Pick<LessonDraft, 'title' | 'summary'> & { rows: Row[] }) | null>(null);
  const [done, setDone] = useState<{ added: number; known: number } | null>(null);

  const choose = (f?: File | null) => {
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) return setError('Tệp quá lớn (tối đa 12 MB). Hãy tách bớt slide hoặc xuất ra PDF nhẹ hơn.');
    if (!/\.(pptx|pdf|png|jpe?g|webp|heic|heif)$/i.test(f.name)) return setError('Chỉ nhận PowerPoint (.pptx), PDF hoặc ảnh.');
    setError('');
    setFile(f);
  };

  const read = async () => {
    setBusy('reading');
    setError('');
    try {
      const d = await readLesson(file, text.trim());
      const rows: Row[] = [...d.words.map((w) => ({ ...w, kind: 'word' as const })), ...d.grammar.map((w) => ({ ...w, kind: 'grammar' as const }))];
      if (!rows.length) setError('Không tìm thấy từ vựng tiếng Trung trong nội dung này.');
      else setDraft({ title: d.title, summary: d.summary, rows });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy('saving');
    setError('');
    try {
      const rows = draft!.rows.filter((r) => r.word.trim() && r.meaning.trim());
      const added = await addWords(user.id, rows, words ?? [], { title: draft!.title.trim() || 'Bài học', summary: draft!.summary, source: file?.name ?? 'Nội dung dán' });
      const grammar = rows.filter((r) => r.kind === 'grammar').length;
      await award(
        { xp: added ? Math.min(60, 10 + added * 2) : 0, band: charBand(profile.skills), skills: added ? { vocab: Math.min(30, added * 2), ...(grammar ? { grammar: Math.min(20, grammar * 5) } : {}) } : {} },
        { learned: (words?.length ?? 0) + added },
      );
      setDone({ added, known: rows.length - added });
      setDraft(null);
      setFile(null);
      setText('');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const edit = (i: number, patch: Partial<Row>) => setDraft((d) => d && { ...d, rows: d.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  if (!words) return <Loading />;

  if (done)
    return (
      <div className="stage grid justify-items-center rounded-[1.5rem] px-6 pt-10 text-center">
        <h1 className="poster text-3xl">Đã thêm {done.added} mục mới vào sổ</h1>
        <p className="muted mt-2 max-w-md">{done.known > 0 && `${done.known} mục bạn đã có sẵn. `}Các từ này sẽ xuất hiện trong bài ôn hằng ngày cho đến khi bạn nhớ hẳn.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/on-tap" className="btn btn-main">Ôn ngay</Link>
          <button className="btn btn-stage" onClick={() => setDone(null)}>Ghi thêm bài khác</button>
        </div>
        <Character look={profile.avatar} level={25} className="mt-6 w-52" />
      </div>
    );

  if (draft)
    return (
      <>
        <PageHead title="Xem lại trước khi lưu">AI có thể đọc nhầm. Sửa trực tiếp vào ô, hoặc xóa mục bạn không cần.</PageHead>
        <div className="panel mb-4">
          <label className="label" htmlFor="lesson-title">Tên bài học</label>
          <input id="lesson-title" className="field font-semibold" value={draft.title} maxLength={120} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          {draft.summary && <p className="muted mt-3">{draft.summary}</p>}
        </div>
        {(['word', 'grammar'] as const).map((kind) => {
          const rows = draft.rows.map((r, i) => ({ r, i })).filter((x) => x.r.kind === kind);
          if (!rows.length) return null;
          return (
            <section key={kind} className="panel mb-4">
              <h2 className="mb-3 text-lg font-bold">{kind === 'word' ? `${rows.length} từ vựng` : `${rows.length} điểm ngữ pháp`}</h2>
              <ul className="grid gap-3">
                {rows.map(({ r, i }) => (
                  <li key={i} className="grid grid-cols-[1fr_auto] gap-2 border-t border-line pt-3 md:grid-cols-[1fr_1fr_1.4fr_2fr_auto]">
                    <input aria-label="Chữ Hán" lang="zh" className="field zh !text-lg font-semibold max-md:order-1" value={r.word} onChange={(e) => edit(i, { word: e.target.value })} />
                    <input aria-label="Pinyin" className="field max-md:order-3 max-md:col-span-2" value={r.pinyin} placeholder="pinyin" onChange={(e) => edit(i, { pinyin: e.target.value })} />
                    <input aria-label="Nghĩa" className="field max-md:order-4 max-md:col-span-2" value={r.meaning} onChange={(e) => edit(i, { meaning: e.target.value })} />
                    <input aria-label="Ví dụ" className="field max-md:order-5 max-md:col-span-2" value={r.example} placeholder="ví dụ" onChange={(e) => edit(i, { example: e.target.value })} />
                    <button aria-label={`Xóa ${r.word}`} className="btn btn-quiet !px-3 max-md:order-2" onClick={() => setDraft({ ...draft, rows: draft.rows.filter((_, j) => j !== i) })}><Trash2 size={18} /></button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {error && <p className="notice mb-4" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-main" disabled={!!busy || !draft.rows.length} onClick={save}>{busy ? 'Đang lưu…' : `Lưu ${draft.rows.length} mục vào sổ`}</button>
          <button className="btn btn-quiet !bg-paper" disabled={!!busy} onClick={() => setDraft(null)}>Bỏ, chọn lại</button>
        </div>
      </>
    );

  return (
    <>
      <PageHead title="Hôm nay bạn học gì?">Tải slide của buổi học lên. AI lọc ra từ vựng và ngữ pháp, bạn xem lại rồi lưu vào sổ.</PageHead>
      {wordsFailed && <p className="notice mb-4">Không tải được sổ từ. Hãy tải lại trang trước khi lưu bài.</p>}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]); }}
          className={`stage grid min-h-72 place-items-center rounded-[1.125rem] p-6 text-center transition-colors ${drag ? '!bg-stage-2' : 'hover:bg-stage-2'}`}
        >
          <span>
            <FileUp size={44} className="mx-auto text-gold" />
            <b className="mt-4 block text-xl [overflow-wrap:anywhere]">{file ? file.name : 'Thả slide vào đây hoặc bấm để chọn'}</b>
            <span className="muted mt-1 block">{file ? 'Bấm để đổi tệp khác' : 'PowerPoint (.pptx), PDF hoặc ảnh chụp bảng, tối đa 12 MB'}</span>
          </span>
        </button>
        <input ref={input} type="file" hidden accept=".pptx,.pdf,image/png,image/jpeg,image/webp,image/heic" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="panel flex flex-col">
          <label className="label" htmlFor="lesson-text">{file ? 'Ghi chú thêm cho AI (không bắt buộc)' : 'Hoặc dán nội dung bài học'}</label>
          <textarea id="lesson-text" className="field min-h-44 flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ví dụ: 虽然…但是…, 旅游 du lịch, 打算 dự định" />
        </div>
      </div>
      {error && <p className="notice mt-4" role="alert">{error}</p>}
      <button className="btn btn-main mt-5" disabled={!!busy || (!file && !text.trim())} onClick={read}>{busy ? 'AI đang đọc bài, chờ chút nhé…' : 'Đọc bài học'}</button>
    </>
  );
}
