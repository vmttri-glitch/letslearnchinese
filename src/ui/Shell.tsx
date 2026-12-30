import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { db } from '../firebase';
import { useMe } from '../lib/store';
import { dayKey } from '../lib/date';
import { charLevel, ROLES } from '../lib/skills';
import type { Booking } from '../types';
import Character from './Character';

const NAV = [
  { to: '/', zh: '我', vi: 'Nhân vật' },
  { to: '/bai-hoc', zh: '学', vi: 'Bài học' },
  { to: '/on-tap', zh: '温', vi: 'Ôn mỗi ngày' },
  { to: '/choi', zh: '玩', vi: 'Khu trò chơi' },
  { to: '/dau-truong', zh: '战', vi: 'Đấu trường' },
  { to: '/bai-tap', zh: '作', vi: 'Bài tập' },
  { to: '/luyen-noi', zh: '说', vi: 'Luyện nói' },
  { to: '/so-tu', zh: '词', vi: 'Sổ từ' },
  { to: '/lich-hoc', zh: '课', vi: 'Lịch học' },
];
const DOCK = ['/', '/on-tap', '/choi', '/bai-tap'];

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
  const [open, setOpen] = useState(false);
  const next = useNextLesson();
  const [dismissed, setDismissed] = useState('');
  const nav = user.role === 'teacher' ? [...NAV, { to: '/lop-hoc', zh: '班', vi: 'Lớp học' }] : NAV;

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const item = (n: (typeof NAV)[number]) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.to === '/'}
      className={({ isActive }) =>
        `flex min-h-11 items-center gap-3 rounded-xl px-2 py-1 text-[.95rem] font-semibold transition-colors ${isActive ? 'bg-white/12 text-white [&>.glyph]:bg-gold [&>.glyph]:text-ink' : 'text-[#c4dedc] hover:bg-white/8'}`
      }
    >
      <span className="glyph bg-white/8" aria-hidden="true">{n.zh}</span>
      {n.vi}
    </NavLink>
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
        <nav className="flex flex-1 flex-col gap-1" aria-label="Chính">{nav.map(item)}</nav>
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
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pt-8 lg:pb-12">{children}</main>

      {/* phone and tablet dock */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex bg-stage px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Chính">
        {nav.filter((n) => DOCK.includes(n.to)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[.7rem] font-semibold ${isActive ? 'text-gold' : 'text-[#c4dedc]'}`}>
            <span className="zh text-xl font-black leading-tight" aria-hidden="true">{n.zh}</span>
            {n.vi}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[.7rem] font-semibold text-[#c4dedc]">
          <Menu size={24} className="h-[1.6rem]" /> Thêm
        </button>
      </nav>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-stage p-5 lg:hidden" role="dialog" aria-label="Tất cả mục">
          <div className="mb-6 flex items-center justify-between">
            {identity}
            <button onClick={() => setOpen(false)} aria-label="Đóng" className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-white"><X /></button>
          </div>
          <nav className="grid gap-1 sm:grid-cols-2">{nav.map(item)}</nav>
          <button onClick={logout} className="btn btn-stage mt-6 self-start"><LogOut size={18} /> Đăng xuất</button>
        </div>
      )}
    </div>
  );
}
