import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, getDocs, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { Send, X } from 'lucide-react';
import { db } from '../firebase';
import { useMe } from '../lib/store';
import { weekStart } from '../lib/date';
import { charBand, charLevel } from '../lib/skills';
import type { GameRecord, Profile } from '../types';
import Character from '../ui/Character';
import { BandPicker, errorText, PageHead } from '../ui/bits';
import { GAMES } from './games/types';

export default function Games() {
  const { profile } = useMe();
  const [band, setBand] = useState(() => Number(sessionStorage.getItem('band')) || charBand(profile.skills));
  const pickBand = (n: number) => {
    sessionStorage.setItem('band', String(n));
    setBand(n);
  };
  return (
    <>
      <PageHead title="Khu trò chơi" action={<BandPicker value={band} onChange={pickBand} />}>Chọn cấp HSK rồi vào chơi. Điểm tính vào bảng xếp hạng tuần.</PageHead>
      <Link to="/dau-truong" className="stage group mb-5 flex items-end justify-between gap-2 rounded-[1.5rem] px-6 pt-6 md:px-9">
        <div className="pb-7">
          <h2 className="poster text-3xl md:text-4xl">Đấu trường</h2>
          <p className="muted mt-1 max-w-sm">Trả lời đúng để ra đòn. Đấu với sáu nhân vật kinh kịch hoặc bạn cùng lớp.</p>
          <span className="btn btn-main mt-4 group-hover:bg-[#b32520]">Vào trận</span>
        </div>
        <div className="flex items-end" aria-hidden="true">
          <Character look={profile.avatar} level={charLevel(profile.skills)} className="w-28 sm:w-44" />
          <Character look={{ role: 'tinh', paint: 0, color: '#23262b' }} level={25} className="-ml-4 hidden w-44 sm:block" />
        </div>
      </Link>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.id}>
            <Link to={`/choi/${g.id}/${band}`} className="group flex h-full items-start gap-4 rounded-[1.125rem] bg-paper p-5 transition-colors hover:bg-white">
              <span className="glyph !h-14 !w-14 !rounded-2xl !text-3xl bg-[#dff1ef] text-teal transition-colors group-hover:bg-gold group-hover:text-ink" aria-hidden="true">{g.zh}</span>
              <span><b className="text-lg">{g.name}</b><span className="muted mt-0.5 block text-sm">{g.blurb}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Leaderboard band={band} />
        <Lobby />
      </div>
    </>
  );
}

type Board = 'week' | 'xp' | 'arena';
function Leaderboard({ band }: { band: number }) {
  const { user } = useMe();
  const [board, setBoard] = useState<Board>('week');
  const [scope, setScope] = useState<'all' | 'band'>('all');
  const [game, setGame] = useState('all');
  const [people, setPeople] = useState<Profile[]>([]);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      getDocs(query(collection(db, 'profiles'), limit(300))),
      getDocs(query(collection(db, 'game_records'), where('playedAt', '>=', weekStart().toISOString()), orderBy('playedAt', 'desc'), limit(1000))),
    ])
      .then(([p, r]) => {
        setPeople(p.docs.map((d) => ({ ...(d.data() as Profile), id: d.id })));
        setRecords(r.docs.map((d) => d.data() as GameRecord));
      })
      .catch((e) => {
        console.error(e);
        setFailed(true);
      });
  }, []);

  const rows = useMemo(() => {
    const score = new Map<string, number>();
    if (board === 'week')
      for (const r of records) if ((scope === 'all' || r.level === `HSK${band}`) && (game === 'all' || r.gameType === game)) score.set(r.studentId, (score.get(r.studentId) ?? 0) + r.score);
    return people
      .map((p) => ({ p, score: board === 'week' ? (score.get(p.id) ?? 0) : board === 'xp' ? p.xp : p.arena.wins + p.arena.losses ? p.arena.rating : 0 }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
  }, [board, scope, game, band, people, records]);

  const tab = (on: boolean) => `min-h-10 rounded-lg px-3 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-mist hover:bg-[#d2e2df]'}`;
  return (
    <section className="panel">
      <h2 className="text-xl font-bold">Bảng xếp hạng</h2>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {([['week', 'Game tuần này'], ['xp', 'Tổng XP'], ['arena', 'Đấu trường']] as const).map(([k, v]) => <button key={k} aria-pressed={board === k} className={tab(board === k)} onClick={() => setBoard(k)}>{v}</button>)}
      </div>
      {board === 'week' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <select aria-label="Cấp HSK" className="field !w-auto !py-1.5 text-sm" value={scope} onChange={(e) => setScope(e.target.value as 'all' | 'band')}><option value="all">Mọi cấp HSK</option><option value="band">Chỉ HSK {band}</option></select>
          <select aria-label="Trò chơi" className="field !w-auto !py-1.5 text-sm" value={game} onChange={(e) => setGame(e.target.value)}><option value="all">Mọi trò chơi</option>{GAMES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        </div>
      )}
      {failed && <p className="notice mt-4">Không tải được bảng xếp hạng.</p>}
      {!failed && rows.length === 0 && <p className="muted mt-5">Chưa có ai ghi điểm ở bảng này. Chơi một ván để mở hàng.</p>}
      <ol className="mt-3">
        {rows.map((r, i) => (
          <li key={r.p.id}>
            <Link to={`/nhan-vat/${r.p.id}`} className={`flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-mist ${r.p.id === user.id ? 'bg-[#fff4d6]' : ''}`}>
              <span className={`poster w-9 text-center text-xl ${i < 3 ? 'text-verm' : 'text-soft'}`}>{i + 1}</span>
              <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#dff1ef]"><Character look={r.p.avatar} className="w-11" /></span>
              <span className="min-w-0 flex-1"><b className="block truncate">{r.p.displayName}</b><span className="muted text-sm">Cấp {charLevel(r.p.skills)}, HSK {charBand(r.p.skills)}</span></span>
              <b className="tabular-nums">{r.score.toLocaleString('vi')}</b>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

interface Msg { id: string; uid: string; name: string; text: string; at: string }
function Lobby() {
  const { user, profile, toast } = useMe();
  const [list, setList] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'lobby_messages'), orderBy('at', 'desc'), limit(30)),
        (s) => setList(s.docs.map((d) => ({ ...(d.data() as Msg), id: d.id }))),
        (e) => console.error(e),
      ),
    [],
  );
  return (
    <section className="panel flex max-h-[34rem] flex-col">
      <h2 className="text-xl font-bold">Trò chuyện</h2>
      <ul className="mt-3 flex min-h-32 flex-1 flex-col-reverse gap-3 overflow-y-auto">
        {list.length === 0 && <li className="muted">Rủ ai đó đấu một trận, hoặc chào cả lớp bằng tiếng Trung.</li>}
        {list.map((m) => (
          <li key={m.id} className="group flex items-start gap-2">
            <p className="min-w-0 flex-1 break-words"><Link to={`/nhan-vat/${m.uid}`} className="font-bold text-teal hover:underline">{m.name}</Link> {m.text}</p>
            {(m.uid === user.id || user.role === 'teacher') && (
              <button aria-label="Xóa tin nhắn" className="p-1 text-soft opacity-60 hover:text-verm hover:opacity-100" onClick={() => deleteDoc(doc(db, 'lobby_messages', m.id)).catch((e) => toast(errorText(e), true))}><X size={15} /></button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t) return;
          setText('');
          addDoc(collection(db, 'lobby_messages'), { uid: user.id, name: profile.displayName, text: t, at: new Date().toISOString() }).catch((x) => {
            setText(t);
            toast(errorText(x), true);
          });
        }}
      >
        <input aria-label="Tin nhắn" className="field" maxLength={200} placeholder="大家好！" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-teal !px-3.5" aria-label="Gửi" disabled={!text.trim()}><Send size={18} /></button>
      </form>
    </section>
  );
}
