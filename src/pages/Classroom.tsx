import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, getDocs, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { TEACHER_EMAILS } from '../data/teachers';
import { dayKey, viDay } from '../lib/date';
import { charLevel, DEFAULT_AVATAR, SKILLS, levelOf } from '../lib/skills';
import { useMe } from '../lib/store';
import type { Booking, Profile, User } from '../types';
import Character from '../ui/Character';
import { Empty, errorText, Loading, PageHead } from '../ui/bits';

interface Member { user: User; profile?: Profile; lessons: number; bookingIds: string[] }

export default function Classroom() {
  const { user: me, toast } = useMe();
  const [list, setList] = useState<Member[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [users, profiles, bookings] = await Promise.all([getDocs(collection(db, 'users')), getDocs(collection(db, 'profiles')), getDocs(collection(db, 'bookings'))]);
      const p = new Map(profiles.docs.map((d) => [d.id, { ...(d.data() as Profile), id: d.id }]));
      const b = bookings.docs.map((d) => ({ ...(d.data() as Booking), id: d.id }));
      setList(
        users.docs
          .map((d) => {
            const own = b.filter((x) => x.studentId === d.id);
            return { user: { ...(d.data() as User), id: d.id }, profile: p.get(d.id), lessons: own.filter((x) => x.status === 'approved' && x.date <= dayKey()).length, bookingIds: own.map((x) => x.id) };
          })
          .sort((x, y) => x.user.displayName.localeCompare(y.user.displayName, 'vi')),
      );
    } catch (e) {
      toast(errorText(e), true);
      setList([]);
    }
  }, [toast]);
  useEffect(() => void load(), [load]);

  const act = async (job: () => Promise<unknown>, done: string) => {
    try {
      await job();
      toast(done);
      await load();
    } catch (e) {
      toast(errorText(e), true);
    }
  };
  const setRole = (m: Member, role: 'teacher' | 'student') => {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', m.user.id), { role });
    if (m.profile) batch.update(doc(db, 'profiles', m.user.id), { role });
    return batch.commit();
  };
  const remove = (m: Member) => {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', m.user.id));
    if (m.profile) batch.delete(doc(db, 'profiles', m.user.id));
    m.bookingIds.slice(0, 400).forEach((id) => batch.delete(doc(db, 'bookings', id)));
    return batch.commit();
  };

  if (!list) return <Loading />;
  const students = list.filter((m) => m.user.role !== 'teacher');
  const teachers = list.filter((m) => m.user.role === 'teacher');
  return (
    <>
      <PageHead title="Học viên">{students.length} học viên, {teachers.length} giáo viên. Bấm vào tên để xem hồ sơ nhân vật.</PageHead>
      {students.length === 0 && <Empty title="Chưa có học viên">Gửi đường dẫn trang này cho lớp. Ai đăng nhập bằng Google sẽ hiện ở đây.</Empty>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {students.map((m) => {
          const daily = m.profile?.daily;
          return (
            <li key={m.user.id} className="panel">
              <div className="flex items-center gap-4">
                <span className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#cfe6e3]"><Character look={m.profile?.avatar ?? DEFAULT_AVATAR} className={`w-16 ${m.profile ? '' : 'opacity-30 grayscale'}`} /></span>
                <div className="min-w-0 flex-1">
                  {m.profile ? <Link to={`/nhan-vat/${m.user.id}`} className="block truncate text-lg font-bold hover:underline">{m.profile.displayName}</Link> : <b className="block truncate text-lg">{m.user.displayName}</b>}
                  <p className="muted truncate text-sm">{m.user.email}</p>
                </div>
                {m.profile && <span className="text-right"><span className="muted block text-xs">Cấp</span><b className="poster text-3xl">{charLevel(m.profile.skills)}</b></span>}
              </div>
              {m.profile ? (
                <>
                  <div className="mt-4 grid grid-cols-6 gap-1.5">{SKILLS.map((s) => <div key={s.key} title={s.vi} className="rounded-lg bg-mist py-1.5 text-center"><span className="zh block text-base font-black text-teal">{s.zh}</span><b className="text-sm tabular-nums">{levelOf(m.profile!.skills[s.key])}</b></div>)}</div>
                  <p className="mt-3 text-sm">{daily ? `Ôn gần nhất ${viDay(daily.date)}: nhớ ${daily.correct}/${daily.total}. ` : 'Chưa làm bài ôn nào. '}{m.profile.forgotten.length > 0 && <>Hay quên: <span lang="zh" className="zh font-bold text-verm">{m.profile.forgotten.slice(0, 6).map((w) => w.word).join('、')}</span></>}</p>
                </>
              ) : <p className="muted mt-3 text-sm">Chưa tạo nhân vật. Học viên cần đăng nhập vào bản mới.</p>}
              {editing === m.user.id ? (
                <Note m={m} onCancel={() => setEditing(null)} onSave={(evaluation) => act(() => updateDoc(doc(db, 'users', m.user.id), { evaluation, lessonsCount: m.lessons }), 'Đã lưu lời nhắn').then(() => setEditing(null))} />
              ) : (
                <>
                  {m.user.evaluation && <p className="mt-3 rounded-xl bg-mist px-4 py-2.5 text-sm">{m.user.evaluation}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
                    <span className="muted font-normal">{m.lessons} buổi đã học</span>
                    <button className="py-1.5 text-teal underline underline-offset-4" onClick={() => setEditing(m.user.id)}>{m.user.evaluation ? 'Sửa lời nhắn' : 'Viết lời nhắn'}</button>
                    <button className="py-1.5 text-teal underline underline-offset-4" onClick={() => confirm(`Cấp quyền giáo viên cho ${m.user.displayName} (${m.user.email})?\n\nNgười này sẽ giao bài, duyệt điểm và xem dữ liệu của cả lớp.`) && act(() => setRole(m, 'teacher'), `${m.user.displayName} đã là giáo viên`)}>Cấp quyền giáo viên</button>
                    <button className="py-1.5 text-verm underline underline-offset-4" onClick={() => confirm(`Xóa ${m.user.displayName} khỏi lớp? Hồ sơ nhân vật và lịch học của người này sẽ mất vĩnh viễn.`) && act(() => remove(m), 'Đã xóa khỏi lớp')}>Xóa khỏi lớp</button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <h2 className="mb-3 mt-8 text-lg font-bold">Giáo viên</h2>
      <ul className="panel divide-y divide-line !py-2">
        {teachers.map((m) => (
          <li key={m.user.id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0"><b>{m.user.displayName}</b><span className="muted block truncate text-sm">{m.user.email}</span></span>
            {m.user.id !== me.id && !TEACHER_EMAILS.includes(m.user.email.toLowerCase()) && <button className="btn btn-quiet" onClick={() => confirm(`Thu lại quyền giáo viên của ${m.user.displayName}?`) && act(() => setRole(m, 'student'), 'Đã thu lại quyền')}>Thu lại quyền</button>}
          </li>
        ))}
      </ul>
    </>
  );
}

function Note({ m, onSave, onCancel }: { m: Member; onSave: (t: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(m.user.evaluation ?? '');
  return (
    <form className="mt-3" onSubmit={(e) => { e.preventDefault(); onSave(text.trim()); }}>
      <textarea autoFocus aria-label="Lời nhắn cho học viên" className="field" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex gap-2"><button className="btn btn-teal">Lưu lời nhắn</button><button type="button" className="btn btn-quiet" onClick={onCancel}>Thôi</button></div>
    </form>
  );
}
