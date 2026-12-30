import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { addDoc, collection, doc, limit, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useMe, type Gain } from '../lib/store';
import { bossFighter, BOSSES, eloChange, fighterOf, isOver, strike, TURN_SECONDS, type Boss } from '../lib/battle';
import { charBand, charLevel } from '../lib/skills';
import { playSound } from '../lib/audio';
import type { Fighter, Match } from '../types';
import Character, { type Look } from '../ui/Character';
import Fight from '../ui/Fight';
import Waves from '../ui/Waves';
import { BandPicker, Empty, errorText, GainList, Loading, PageHead } from '../ui/bits';

type Outcome = { r: 'win' | 'lose' | 'draw'; left: boolean; rating: number; gain: Gain | null; foe: string };

function useSettle() {
  const { profile, award, toast } = useMe();
  const latest = useRef(profile);
  latest.current = profile;
  return useCallback(
    async (r: Outcome['r'], correct: number, band: number, rating: number, matchId?: string) => {
      const a = latest.current.arena;
      playSound(r === 'win' ? 'win' : 'lose');
      try {
        return await award(
          { xp: (r === 'win' ? 40 : 15) + correct * 2, band, skills: { vocab: correct * 2, grammar: correct, reading: correct } },
          { arena: { wins: a.wins + (r === 'win' ? 1 : 0), losses: a.losses + (r === 'lose' ? 1 : 0), rating: Math.max(100, a.rating + rating), ...(matchId ? { last: matchId } : a.last ? { last: a.last } : {}) } },
        );
      } catch (e) {
        toast(errorText(e), true);
        return null;
      }
    },
    [award, toast],
  );
}

export default function Arena() {
  const { matchId } = useParams();
  const [boss, setBoss] = useState<Boss | null>(null);
  if (matchId) return <Online key={matchId} id={matchId} />;
  if (boss) return <BossFight boss={boss} onExit={() => setBoss(null)} />;
  return <Hall onBoss={setBoss} />;
}

function Hall({ onBoss }: { onBoss: (b: Boss) => void }) {
  const { user, profile, toast } = useMe();
  const go = useNavigate();
  const [band, setBand] = useState(charBand(profile.skills));
  const [rooms, setRooms] = useState<Match[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'matches'), where('status', '==', 'waiting'), limit(40)),
        (s) => setRooms(s.docs.map((d) => ({ ...(d.data() as Match), id: d.id }))),
        (e) => console.error(e),
      ),
    [],
  );
  const recent = rooms.filter((m) => Date.now() - Date.parse(m.createdAt) < 10 * 60_000);
  const open = async () => {
    setBusy(true);
    try {
      const mine = recent.find((m) => m.host.uid === user.id);
      if (mine) return go(`/dau-truong/${mine.id}`);
      const m: Omit<Match, 'id'> = { level: `HSK${band}`, seed: Math.floor(Math.random() * 2 ** 31), status: 'waiting', host: fighterOf(user, profile), guest: null, createdAt: new Date().toISOString() };
      go(`/dau-truong/${(await addDoc(collection(db, 'matches'), m)).id}`);
    } catch (e) {
      toast(errorText(e), true);
      setBusy(false);
    }
  };
  const join = async (m: Match) => {
    setBusy(true);
    try {
      await updateDoc(doc(db, 'matches', m.id), { guest: fighterOf(user, profile), status: 'playing' });
      go(`/dau-truong/${m.id}`);
    } catch {
      toast('Phòng này vừa có người vào rồi. Chọn phòng khác nhé.', true);
      setBusy(false);
    }
  };
  const others = recent.filter((m) => m.host.uid !== user.id);

  return (
    <>
      <PageHead title="Đấu trường">Mỗi câu đúng là một đòn. Trả lời nhanh đánh đau hơn, ba câu đúng liên tiếp ra bạo kích.</PageHead>
      <section className="stage rounded-[1.5rem]">
        <div className="grid items-end gap-6 px-6 pt-7 md:grid-cols-[auto_1fr] md:px-9">
          <Character look={profile.avatar} level={charLevel(profile.skills)} className="mx-auto w-44 max-md:order-2 md:w-60" />
          <div className="pb-7 md:pb-9">
            <h2 className="poster text-3xl">Đấu với bạn cùng lớp</h2>
            <p className="muted mb-4 mt-1">Điểm đấu hạng của bạn: <b className="text-white">{profile.arena.rating}</b></p>
            <BandPicker value={band} onChange={setBand} dark />
            <button className="btn btn-main mt-4" disabled={busy} onClick={open}>Mở phòng HSK {band}</button>
            <h3 className="mt-6 font-bold">Phòng đang chờ</h3>
            {others.length === 0 && <p className="muted mt-1">Chưa có phòng nào. Mở một phòng rồi rủ bạn vào.</p>}
            <ul className="mt-2 grid gap-2">
              {others.map((m) => (
                <li key={m.id} className="flex items-center gap-3 rounded-xl bg-white/8 p-2.5">
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stage-2"><Character look={m.host.avatar} className="w-12" /></span>
                  <span className="min-w-0 flex-1"><b className="block truncate">{m.host.name}</b><span className="muted text-sm">Cấp {m.host.level}, {m.level.replace('HSK', 'đề HSK ')}</span></span>
                  <button className="btn bg-gold text-ink" disabled={busy} onClick={() => join(m)}>Nhận đấu</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Waves />
      </section>
      <h2 className="poster mb-3 mt-8 text-2xl">Thách đấu nhân vật</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {BOSSES.map((b) => (
          <li key={b.band}>
            <button onClick={() => onBoss(b)} className="group flex h-full w-full flex-col overflow-hidden rounded-[1.125rem] bg-paper text-left transition-colors hover:bg-white">
              <span className="flex w-full items-end justify-center bg-[#d5e9e6] pt-5 transition-colors group-hover:bg-[#bfe0dc]"><Character look={b.look} level={b.band * 6} className="w-32 sm:w-44" /></span>
              <span className="block p-4">
                <span className="text-sm font-bold text-verm">HSK {b.band}</span>
                <b className="block text-lg leading-snug">{b.name} <span lang="zh" className="zh whitespace-nowrap">{b.zh}</span></b>
                <span className="muted mt-1 block text-sm">{b.line}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Result({ o, look, children }: { o: Outcome; look: Look; children: React.ReactNode }) {
  const { profile } = useMe();
  return (
    <section className="stage rounded-[1.5rem] text-center">
      <div className="grid justify-items-center px-6 pt-10">
        <h1 className="poster text-5xl text-gold md:text-6xl">{o.r === 'win' ? 'Thắng trận!' : o.r === 'draw' ? 'Hòa nhau' : 'Thua trận'}</h1>
        <p className="muted mt-2">{o.left ? `${o.foe} đã rời sân khấu.` : o.r === 'win' ? `Bạn đã hạ ${o.foe}.` : o.r === 'draw' ? `Ngang tài ngang sức với ${o.foe}.` : `${o.foe} mạnh hơn lần này. Ôn lại rồi phục thù.`}</p>
        {o.rating !== 0 && <p className="mt-2 font-bold">Điểm đấu hạng {o.rating > 0 ? '+' : ''}{o.rating}</p>}
        {o.gain && <div className="mt-4"><GainList gain={o.gain} /></div>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
        <Character look={look} level={o.r === 'win' ? Math.max(25, charLevel(profile.skills)) : 1} className="mt-6 w-56" />
      </div>
      <Waves />
    </section>
  );
}

function BossFight({ boss, onExit }: { boss: Boss; onExit: () => void }) {
  const { user, profile } = useMe();
  const settle = useSettle();
  const [go, setGo] = useState(0);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [me, setMe] = useState(() => fighterOf(user, profile));
  const [foe, setFoe] = useState(() => bossFighter(boss));
  const [out, setOut] = useState<Outcome | null>(null);

  useEffect(() => {
    if (!go || foe.done || isOver(me, foe)) return;
    const [min, max] = boss.pace;
    // no point making the learner watch him think once they have finished
    const wait = me.done ? 0.7 : min + Math.random() * (max - min);
    const t = setTimeout(() => setFoe((f) => strike(f, Math.random() < boss.accuracy, me.done ? 4 : TURN_SECONDS - wait)), wait * 1000);
    return () => clearTimeout(t);
    // the boss keeps his own rhythm: only his moves (or the end) restart the timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, foe, me.done, isOver(me, foe)]);

  if (out)
    return (
      <Result o={out} look={profile.avatar}>
        <button className="btn btn-main" onClick={() => { setMe(fighterOf(user, profile)); setFoe(bossFighter(boss)); setSeed(Math.floor(Math.random() * 2 ** 31)); setOut(null); setGo((g) => g + 1); }}>{out.r === 'win' ? 'Đấu lại' : 'Phục thù'}</button>
        <button className="btn btn-stage" onClick={onExit}>Chọn đối thủ khác</button>
      </Result>
    );
  if (!go)
    return (
      <section className="stage rounded-[1.5rem] text-center">
        <div className="grid justify-items-center px-6 pt-8">
          <p className="font-semibold text-aqua">HSK {boss.band}</p>
          <h1 className="poster text-4xl md:text-6xl">{boss.name}</h1>
          <p className="mt-3 text-xl">“{boss.line}”</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn btn-main min-h-13 px-7" onClick={() => setGo(1)}>Vào trận</button><button className="btn btn-stage" onClick={onExit}>Lui về</button></div>
          <Character look={boss.look} level={boss.band * 6} className="mt-6 w-72" />
        </div>
        <Waves />
      </section>
    );
  const end = async (r: Outcome['r'], left: boolean) => {
    const rating = r === 'win' && boss.band >= charBand(profile.skills) ? 8 : r === 'lose' ? -4 : 0;
    const o = { r, left, rating, foe: boss.name, gain: null };
    setOut(o);
    const gain = await settle(r, me.correct, boss.band, rating);
    setOut({ ...o, gain });
  };
  return <Fight key={go} band={boss.band} seed={seed} me={me} foe={foe} foeLook={boss.look} onMove={setMe} onEnd={end} onQuit={onExit} />;
}

function Online({ id }: { id: string }) {
  const { user, profile, toast } = useMe();
  const settle = useSettle();
  const go = useNavigate();
  const [m, setM] = useState<Match | null | undefined>();
  const [out, setOut] = useState<Outcome | null>(null);
  const [alreadyCounted] = useState(profile.arena.last === id);
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'matches', id),
        (s) => setM(s.exists() ? { ...(s.data() as Match), id } : null),
        () => setM(null),
      ),
    [id],
  );
  const side = m?.host.uid === user.id ? 'host' : m?.guest?.uid === user.id ? 'guest' : null;
  const move = useCallback((f: Fighter) => {
    if (side) updateDoc(doc(db, 'matches', id), { [side]: f }).catch((e) => toast(errorText(e), true));
  }, [id, side, toast]);

  if (m === undefined) return <Loading />;
  const back = <Link to="/dau-truong" className="btn btn-main">Về đấu trường</Link>;
  if (out) return <Result o={out} look={profile.avatar}>{back}</Result>;
  if (!m || !side || m.status === 'cancelled') return <Empty title="Phòng này không còn mở" action={back}>Có thể chủ phòng đã đóng, hoặc trận đấu đã đủ người.</Empty>;
  if (alreadyCounted) return <Empty title="Trận này đã kết thúc" action={back}>Kết quả đã được tính vào hồ sơ của bạn.</Empty>;
  if (m.status === 'waiting' || !m.guest)
    return (
      <section className="stage rounded-[1.5rem] text-center">
        <div className="grid justify-items-center px-6 pt-10">
          <h1 className="poster text-3xl md:text-4xl">Đang chờ đối thủ</h1>
          <p className="muted mt-2 max-w-md">Phòng HSK {m.level.replace('HSK', '')} đã hiện trong Đấu trường của mọi người. Giữ trang này mở, trận đấu tự bắt đầu khi có người nhận.</p>
          <button className="btn btn-stage mt-5" onClick={() => updateDoc(doc(db, 'matches', id), { status: 'cancelled' }).then(() => go('/dau-truong')).catch((e) => toast(errorText(e), true))}>Đóng phòng</button>
          <Character look={profile.avatar} level={charLevel(profile.skills)} className="mt-6 w-60" />
        </div>
        <Waves />
      </section>
    );
  const me = m[side]!;
  const foe = m[side === 'host' ? 'guest' : 'host']!;
  const band = Number(m.level.replace('HSK', '')) || 1;
  const end = async (r: Outcome['r'], left: boolean) => {
    const rating = eloChange(profile.arena.rating, foe.rating, r);
    const o = { r, left, rating, foe: foe.name, gain: null };
    setOut(o);
    const gain = await settle(r, me.correct, band, rating, id);
    setOut({ ...o, gain });
  };
  return <Fight band={band} seed={m.seed} me={me} foe={foe} foeLook={foe.avatar} onMove={move} onEnd={end} onQuit={() => move({ ...me, quit: true })} />;
}
