import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Bell, LogOut, X } from 'lucide-react';
import { db } from '../firebase';
import { useMe } from '../lib/store';
import { dayKey } from '../lib/date';
import { charLevel, ROLES } from '../lib/skills';
import type { Booking } from '../types';
import Character from './Character';

interface Section {
  zh: string;
  vi: string;
  /** first tab is where the menu item leads */
  tabs: { to: string; vi: string; teacher?: boolean }[];
}
const SECTIONS: Section[] = [
  { zh: '我', vi: 'Nhân vật', tabs: [{ to: '/', vi: 'Nhân vật' }] },
  {
    zh: '学',
    vi: 'Học',
    tabs: [
      { to: '/bai-hoc', vi: 'Bài học' },
      { to: '/on-tap', vi: 'Ôn mỗi ngày' },
      { to: '/luyen-noi', vi: 'Luyện nói' },
      { to: '/so-tu', vi: 'Sổ từ' },
    ],
  },
  { zh: '玩', vi: 'Chơi', tabs: [{ to: '/choi', vi: 'Khu trò chơi' }, { to: '/dau-truong', vi: 'Đấu trường' }] },
  {
    zh: '课',
    vi: 'Lớp học',
    tabs: [{ to: '/bai-tap', vi: 'Bài tập' }, { to: '/lich-hoc', vi: 'Lịch học' }, { to: '/lop-hoc', vi: 'Học viên', teacher: true }],
  },
];
const under = (path: string, to: string) => path === to || path.startsWith(`${to}/`);
/** Pages outside every tab (a classmate's sheet, the level test) belong to the first section. */
const sectionOf = (path: string) => SECTIONS.find((s) => s.tabs.some((t) => t.to !== '/' && under(path, t.to))) ?? SECTIONS[0];

function useNextLesson() {
  const { user } = useMe();
  const [next, setNext] = useState<Booking | null>(null);
  useEffect(() => {
    let list: Booking[] = [];
    const check = () => {
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      setNext(
        list.find((b) => {
          const [h, m] = b.startTime.split(':').map(Number);
          const away = h * 60 + m - minutes;
          return b.status === 'approved' && b.date === dayKey() && away > 0 && away <= 30;
        }) ?? null,
      );
    };
    const all = collection(db, 'bookings');
    const stop = onSnapshot(
      user.role === 'teacher' ? query(all, where('date', '==', dayKey())) : query(all, where('studentId', '==', user.id)),
      (s) => {
        list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Booking);
        check();
      },
      (e) => console.warn('Lesson reminder is off:', e),
    );
    const timer = setInterval(check, 60_000);
    return () => {
      stop();
      clearInterval(timer);
    };
  }, [user.id, user.role]);
  return next;
}

export default function Shell({ children }: { children: ReactNode }) {
  const { user, profile, logout } = useMe();
  const { pathname } = useLocation();
  const next = useNextLesson();
  const [dismissed, setDismissed] = useState('');
  const current = sectionOf(pathname);
  const tabs = current.tabs.filter((t) => !t.teacher || user.role === 'teacher');
  // inside a game or a fight the tabs would only get in the way
  const showTabs = tabs.length > 1 && tabs.some((t) => t.to === pathname);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const item = (s: Section) => (
    <Link
      key={s.zh}
      to={s.tabs[0].to}
      aria-current={s === current ? 'true' : undefined}
      className={`flex min-h-12 items-center gap-3 rounded-xl px-2 py-1 font-semibold transition-colors ${s === current ? 'bg-white/12 text-white [&>.glyph]:bg-gold [&>.glyph]:text-ink' : 'text-[#c4dedc] hover:bg-white/8'}`}
    >
      <span className="glyph bg-white/8" aria-hidden="true">{s.zh}</span>
      {s.vi}
    </Link>
  );
  const identity = (
    <div className="flex items-center gap-3">
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-stage-2">
        <Character look={profile.avatar} level={1} className="-mt-0.5 w-12" />
      </div>
      <div className="min-w-0">
        <p className="truncate font-bold text-white">{profile.displayName}</p>
        <p className="text-sm text-[#a9cbc9]">
          {user.role === 'teacher' ? 'Giáo viên' : `${ROLES[profile.avatar.role].vi}, cấp ${charLevel(profile.skills)}`}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col overflow-y-auto bg-stage p-4 lg:flex">
        <div className="mb-5">{identity}</div>
        <nav className="flex flex-1 flex-col gap-1" aria-label="Chính">{SECTIONS.map(item)}</nav>
        <button onClick={logout} className="mt-4 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#a9cbc9] hover:bg-white/8">
          <LogOut size={18} /> Đăng xuất
        </button>
      </aside>

      {next && dismissed !== next.id && (
        <div className="flex items-center gap-3 bg-gold px-5 py-2.5 text-sm font-semibold text-ink">
          <Bell size={18} />
          <p className="flex-1">
            Buổi học {user.role === 'teacher' ? `với ${next.studentName} ` : ''}bắt đầu lúc {next.startTime}.
          </p>
          <button onClick={() => setDismissed(next.id)} aria-label="Đóng nhắc nhở" className="p-1"><X size={18} /></button>
        </div>
      )}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pt-8 lg:pb-12">
        {showTabs && (
          <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-ink/15" aria-label={current.vi}>
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  `-mb-px flex min-h-11 shrink-0 items-center border-b-[3px] px-2.5 text-sm font-semibold transition-colors sm:px-4 sm:text-base ${isActive ? 'border-verm text-ink' : 'border-transparent text-ink/65 hover:text-ink'}`
                }
              >
                {t.vi}
              </NavLink>
            ))}
          </nav>
        )}
        {children}
        {pathname === '/' && (
          <button onClick={logout} className="btn btn-quiet mt-6 w-full lg:hidden"><LogOut size={18} /> Đăng xuất</button>
        )}
      </main>

      {/* phone and tablet dock */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex bg-stage px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Chính">
        {SECTIONS.map((s) => (
          <Link key={s.zh} to={s.tabs[0].to} aria-current={s === current ? 'true' : undefined} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-semibold ${s === current ? 'text-gold' : 'text-[#c4dedc]'}`}>
            <span className="zh text-xl font-black leading-tight" aria-hidden="true">{s.zh}</span>
            {s.vi}
          </Link>
        ))}
      </nav>
    </div>
  );
}
