import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, doc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { Flame, Pencil, X } from 'lucide-react';
import { db } from '../firebase';
import { useMe } from '../lib/store';
import { addDays, dayKey, viDay } from '../lib/date';
import { battleStats, charBand, charLevel, displayStreak, EMPTY_SKILLS, ROLES, SKILLS, titleOf } from '../lib/skills';
import type { Avatar, Lesson, Profile } from '../types';
import AvatarEditor from '../ui/AvatarEditor';
import Character from '../ui/Character';
import Waves from '../ui/Waves';
import { Empty, errorText, Loading, Radar, SkillRow, Speaker } from '../ui/bits';

export default function Sheet() {
  const { uid } = useParams();
  const me = useMe();
  const mine = !uid || uid === me.user.id;
  const [other, setOther] = useState<Profile | null | undefined>();
  useEffect(() => {
    if (mine) return;
    setOther(undefined);
    return onSnapshot(
      doc(db, 'profiles', uid!),
      (s) => setOther(s.exists() ? { ...(s.data() as Profile), skills: { ...EMPTY_SKILLS, ...s.data().skills }, id: s.id } : null),
      () => setOther(null),
    );
  }, [uid, mine]);

  const p = mine ? me.profile : other;
  if (p === undefined) return <Loading />;
  if (p === null) return <Empty title="Không tìm thấy nhân vật">Học viên này chưa tạo nhân vật hoặc đã rời lớp.</Empty>;
  return <SheetView p={p} mine={mine} />;
}

function SheetView({ p, mine }: { p: Profile; mine: boolean }) {
  const { user, patchProfile, toast } = useMe();
  const [editing, setEditing] = useState(false);
  const level = charLevel(p.skills);
  const today = dayKey();
  const streak = displayStreak(p, today, addDays(today, -1));
  const battle = battleStats(p.skills);

  return (
    <>
      <section className="stage -mx-4 md:mx-0 md:rounded-[1.5rem]">
        <div className="grid gap-x-8 px-5 pt-7 md:px-9 lg:grid-cols-[1fr_1.25fr]">
          <div className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="poster break-words text-3xl md:text-[2.6rem]">{p.displayName}</h1>
                <p className="mt-1 font-semibold text-aqua">
                  {titleOf(level)} <span className="muted font-normal">vai <span className="zh font-bold">{ROLES[p.avatar.role].zh}</span> {ROLES[p.avatar.role].vi}{p.role === 'teacher' && ', giáo viên'}</span>
                </p>
              </div>
              {mine && (
                <button className="btn btn-stage !px-3" onClick={() => setEditing(true)} aria-label="Sửa nhân vật"><Pencil size={18} /></button>
              )}
            </div>
            <div className="relative mt-4 flex flex-1 items-end justify-center">
              <div className="absolute left-0 top-0">
                <p className="text-sm font-semibold text-[#a9cbc9]">Cấp</p>
                <p className="poster text-7xl leading-none text-gold">{level}</p>
                <p className="mt-2 text-sm font-semibold">HSK {charBand(p.skills)}</p>
              </div>
              <Character look={p.avatar} level={level} className="ml-14 w-60 sm:w-72 lg:w-80" title={`Nhân vật của ${p.displayName}`} />
            </div>
          </div>
          <div className="pb-8 pt-6 lg:pt-1">
            <div className="grid items-center gap-5 sm:grid-cols-[1.35fr_1fr] lg:grid-cols-1 xl:grid-cols-[1.35fr_1fr]">
              <div className="grid gap-3.5">{SKILLS.map((s) => <SkillRow key={s.key} skill={s.key} points={p.skills[s.key]} dark />)}</div>
              <Radar skills={p.skills} />
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/15 pt-4 sm:grid-cols-4">
              {[
                ['Kinh nghiệm', `${p.xp.toLocaleString('vi')} XP`],
                ['Chuỗi ngày', `${streak} ngày`],
                ['Đòn / bạo kích', `${battle.attack} / ${battle.crit}`],
                ['Thắng / thua', `${p.arena.wins} / ${p.arena.losses}`],
              ].map(([k, v]) => (
                <div key={k}><dt className="muted text-sm">{k}</dt><dd className="text-lg font-bold tabular-nums">{v}</dd></div>
              ))}
            </dl>
          </div>
        </div>
        <Waves />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid content-start gap-5">
          {mine && <Today p={p} />}
          <Forgotten p={p} mine={mine} />
        </div>
        <div className="grid content-start gap-5">
          <Heat days={p.days} streak={streak} />
          {(mine || user.role === 'teacher') && <LessonLog uid={p.id} mine={mine} />}
          {mine && (user.evaluation || user.lessonsCount > 0) && (
            <section className="panel">
              <h2 className="text-lg font-bold">Lời nhắn của cô</h2>
              {user.evaluation && <p className="mt-2">{user.evaluation}</p>}
              <p className="muted mt-2 text-sm">Đã học {user.lessonsCount} buổi trên lớp.</p>
            </section>
          )}
          {mine && <Link to="/kiem-tra" className="btn btn-quiet !bg-paper">Kiểm tra lại trình độ</Link>}
        </div>
      </div>
      {editing && (
        <EditDialog
          p={p}
          onClose={() => setEditing(false)}
          onSave={async (displayName, avatar) => {
            try {
              await patchProfile({ displayName, avatar });
              toast('Đã lưu nhân vật');
              setEditing(false);
            } catch (e) {
              toast(errorText(e), true);
            }
          }}
        />
      )}
    </>
  );
}

function Today({ p }: { p: Profile }) {
  const { user } = useMe();
  const today = dayKey();
  const [homework, setHomework] = useState(0);
  const [lessonDone, setLessonDone] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      const [ex, subs, lessons] = await Promise.all([
        getDocs(collection(db, 'exercises')),
        getDocs(query(collection(db, 'exercise_submissions'), where('studentId', '==', user.id))),
        getDocs(query(collection(db, 'lessons'), where('userId', '==', user.id))),
      ]);
      if (!live) return;
      const handed = new Set(subs.docs.filter((d) => d.data().status !== 'draft').map((d) => d.data().exerciseId));
      setHomework(ex.docs.filter((d) => !handed.has(d.id) && (!d.data().assignedTo?.length || d.data().assignedTo.includes(user.id))).length);
      setLessonDone(lessons.docs.some((d) => d.data().date === today));
    })().catch((e) => console.warn('Could not load quests:', e));
    return () => {
      live = false;
    };
  }, [user.id, today]);

  const daily = p.daily?.date === today;
  const quests = [
    { to: '/on-tap', zh: '温', title: daily ? `Đã ôn hôm nay: nhớ ${p.daily!.correct}/${p.daily!.total}` : 'Làm bài ôn hôm nay', note: 'Kiểm tra xem bạn còn nhớ từ đã học không', done: daily },
    { to: '/bai-hoc', zh: '学', title: lessonDone ? 'Đã ghi bài học hôm nay' : 'Ghi lại bài học hôm nay', note: 'Tải slide lên, AI lọc từ mới vào sổ', done: lessonDone },
    ...(user.role === 'student' ? [{ to: '/bai-tap', zh: '作', title: homework ? `${homework} bài tập chưa nộp` : 'Đã nộp hết bài tập', note: 'AI chấm trước, cô duyệt sau', done: !homework }] : []),
    { to: '/dau-truong', zh: '战', title: 'Đấu một trận', note: 'Với máy hoặc bạn cùng lớp', done: false },
  ];
  return (
    <section className="panel">
      <h2 className="text-lg font-bold">Việc hôm nay</h2>
      <ul className="mt-3 divide-y divide-line">
        {quests.map((q) => (
          <li key={q.to}>
            <Link to={q.to} className="group flex items-center gap-4 py-3">
              <span className={`glyph !h-11 !w-11 !text-2xl ${q.done ? 'bg-[#d9f2e4] text-good' : 'bg-stage text-gold'}`} aria-hidden="true">{q.zh}</span>
              <span className="flex-1"><b className="group-hover:underline">{q.title}</b><span className="muted block text-sm">{q.note}</span></span>
              <span className={`text-sm font-bold ${q.done ? 'text-good' : 'text-verm'}`}>{q.done ? 'Xong' : 'Làm'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Forgotten({ p, mine }: { p: Profile; mine: boolean }) {
  return (
    <section className="panel">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Từ hay quên</h2>
        <p className="muted text-sm">Đã nhớ <b className="text-good">{p.remembered}</b> trên {p.learned} từ đã học</p>
      </div>
      {p.forgotten.length === 0 ? (
        <p className="muted mt-3">{p.daily ? 'Lần ôn gần nhất không quên từ nào.' : mine ? 'Làm bài ôn mỗi ngày, từ nào quên sẽ hiện ở đây.' : 'Chưa có kết quả ôn tập.'}</p>
      ) : (
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {p.forgotten.map((w) => (
            <li key={w.word} className="flex items-center gap-3 rounded-xl bg-[#fdeeea] p-3">
              <span lang="zh" className="zh shrink-0 text-2xl font-black text-verm">{w.word}</span>
              <span className="min-w-0 flex-1 text-sm leading-snug"><b className="block truncate">{w.pinyin}</b><span className="muted line-clamp-2">{w.meaning}</span></span>
              <Speaker text={w.word} />
            </li>
          ))}
        </ul>
      )}
      {mine && p.forgotten.length > 0 && <Link to="/choi/noi-chu/0" className="btn btn-teal mt-4">Chơi nối chữ với các từ này</Link>}
    </section>
  );
}

function Heat({ days, streak }: { days: Record<string, number>; streak: number }) {
  const cells = useMemo(() => {
    const today = dayKey();
    const wd = (new Date().getDay() + 6) % 7;
    const first = addDays(today, -(wd + 7 * 11));
    return Array.from({ length: 12 * 7 }, (_, i) => addDays(first, i)).map((d) => ({ d, xp: days[d] ?? 0, future: d > today }));
  }, [days]);
  const tone = (xp: number) => (xp === 0 ? '#dbe7e5' : xp < 40 ? '#a9dedb' : xp < 120 ? '#4fb3af' : '#0c6f70');
  return (
    <section className="panel">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">12 tuần gần đây</h2>
        {streak > 0 && <span className="flex items-center gap-1 text-sm font-bold text-verm"><Flame size={16} /> {streak} ngày liền</span>}
      </div>
      <div className="mt-4 grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={`Học ${cells.filter((c) => c.xp).length} ngày trong 12 tuần`}>
        {cells.map((c) => (
          <span key={c.d} title={`${viDay(c.d)}: ${c.xp} XP`} className="aspect-square rounded-[4px]" style={{ background: c.future ? 'transparent' : tone(c.xp) }} />
        ))}
      </div>
    </section>
  );
}

function LessonLog({ uid, mine }: { uid: string; mine: boolean }) {
  const [list, setList] = useState<Lesson[] | null>(null);
  useEffect(() => {
    getDocs(query(collection(db, 'lessons'), where('userId', '==', uid)))
      .then((s) => setList(s.docs.map((d) => ({ ...(d.data() as Lesson), id: d.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)))
      .catch(() => setList([]));
  }, [uid]);
  if (!list) return null;
  return (
    <section className="panel">
      <h2 className="text-lg font-bold">Bài học gần đây</h2>
      {list.length === 0 && <p className="muted mt-2">{mine ? 'Bạn chưa ghi bài học nào.' : 'Chưa ghi bài học nào.'}</p>}
      <ul className="mt-2 divide-y divide-line">
        {list.map((l) => (
          <li key={l.id} className="py-2.5">
            <b>{l.title}</b>
            <span className="muted block text-sm">{viDay(l.date)}, {l.wordCount} từ, {l.grammarCount} ngữ pháp</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EditDialog({ p, onClose, onSave }: { p: Profile; onClose: () => void; onSave: (name: string, a: Avatar) => Promise<void> }) {
  const [name, setName] = useState(p.displayName);
  const [avatar, setAvatar] = useState(p.avatar);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/60 p-3" role="dialog" aria-label="Sửa nhân vật">
      <div className="panel w-full max-w-3xl">
        <div className="flex justify-between"><h2 className="poster text-2xl">Phòng hóa trang</h2><button onClick={onClose} aria-label="Đóng" className="btn btn-quiet !px-3"><X size={18} /></button></div>
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_1.4fr]">
          <div className="stage flex items-end justify-center rounded-2xl pt-6"><Character look={avatar} level={charLevel(p.skills)} className="w-40 md:w-60" /></div>
          <div>
            <label className="label" htmlFor="edit-name">Tên hiển thị</label>
            <input id="edit-name" className="field mb-5" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            <AvatarEditor value={avatar} onChange={setAvatar} />
          </div>
        </div>
        <div className="mt-6 flex justify-end"><button className="btn btn-main" disabled={!name.trim()} onClick={() => onSave(name.trim(), avatar)}>Lưu nhân vật</button></div>
      </div>
    </div>
  );
}
