import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useStore } from '../lib/store';
import { battleStats, charBand, charLevel, DEFAULT_AVATAR, SKILLS, titleOf } from '../lib/skills';
import { orderPuzzles, wordQuestion, grammarQuestion, type Question } from '../lib/questions';
import { wordsOf, type HSKWord } from '../data/hskService';
import { playSound } from '../lib/audio';
import { dayKey } from '../lib/date';
import type { Avatar, Profile, SkillKey, Skills } from '../types';
import AvatarEditor from '../ui/AvatarEditor';
import Character from '../ui/Character';
import OrderPuzzle from '../ui/OrderPuzzle';
import Waves from '../ui/Waves';
import { errorText, Progress, QuestionCard, Radar, SkillRow, Verdict } from '../ui/bits';

const GOALS = ['Thi chứng chỉ HSK', 'Công việc', 'Du học', 'Du lịch và giao tiếp', 'Xem phim, nghe nhạc', 'Vì thích thôi'];
const SELF = ['Mới bắt đầu, biết vài câu chào', 'Nói được câu đơn giản hằng ngày', 'Trò chuyện chậm về việc quen thuộc', 'Bàn được nhiều chủ đề', 'Đọc báo, xem phim không quá khó', 'Dùng thoải mái trong công việc'];
const SPEAK = ['Chào hỏi, giới thiệu tên', 'Mua đồ, hỏi đường', 'Kể lại một ngày của mình', 'Nêu ý kiến và giải thích lý do', 'Thuyết trình một chủ đề quen', 'Tranh luận trôi chảy'];

/** How a skill estimate moves through the test: up after a right answer, down after a wrong one. */
const PLAN: SkillKey[] = ['vocab', 'reading', 'listening', 'grammar', 'vocab', 'writing', 'reading', 'listening', 'grammar', 'vocab', 'reading', 'listening', 'grammar', 'writing', 'vocab', 'grammar', 'listening', 'reading', 'writing'];

type Item = { skill: SkillKey; band: number; q?: Question; order?: { tokens: string[]; mixed: string[]; word: HSKWord } };
const toPoints = (estimate: number) => Math.round(Math.min(5900, Math.max(40, estimate * 1000 - 350)));

export default function Onboarding({ retest }: { retest?: boolean }) {
  const { user, profile, toast, logout } = useStore();
  const me = user!;
  const go = useNavigate();
  const known = Number(me.hskLevel?.match(/\d/)?.[0]) || 1;
  const [step, setStep] = useState<'who' | 'avatar' | 'level' | 'test' | 'result'>(retest ? 'level' : 'who');
  const [name, setName] = useState(profile?.displayName || me.displayName);
  const [goals, setGoals] = useState<string[]>(profile?.goal ? profile.goal.split(', ') : []);
  const [avatar, setAvatar] = useState<Avatar>(profile?.avatar ?? DEFAULT_AVATAR);
  const [self, setSelf] = useState(known);
  const [spoken, setSpoken] = useState(known);
  const [n, setN] = useState(0);
  const [bands, setBands] = useState<Record<SkillKey, number>>({} as Record<SkillKey, number>);
  const [log, setLog] = useState<{ skill: SkillKey; band: number; right: boolean }[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [orderRight, setOrderRight] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const seen = useMemo(() => new Set<string>(), []);

  const item = useMemo<Item | null>(() => {
    if (step !== 'test' || n >= PLAN.length) return null;
    const skill = PLAN[n];
    const band = bands[skill] ?? self;
    if (skill === 'grammar') return { skill, band, q: grammarQuestion(band, Math.random, seen) };
    if (skill === 'writing') return { skill, band, order: orderPuzzles(band, 1)[0] };
    const pool = wordsOf(band);
    const word = pool[Math.floor(Math.random() * pool.length)];
    const kind = skill === 'vocab' ? (n % 2 ? 'hanzi' : 'meaning') : skill === 'listening' ? (n % 2 ? 'listen' : 'listenSentence') : n % 2 ? 'cloze' : 'read';
    return { skill, band, q: { ...wordQuestion(kind, word, band), skill } };
    // `bands` changes when an answer is recorded; the question must stay put until `n` moves on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, n]);

  const record = (right: boolean) => {
    playSound(right ? 'correct' : 'wrong');
    setLog((l) => [...l, { skill: item!.skill, band: item!.band, right }]);
    setBands((b) => ({ ...b, [item!.skill]: Math.min(6, Math.max(1, item!.band + (right ? 1 : -1))) }));
  };
  const onPick = useCallback(
    (i: number) => {
      if (picked !== null || !item?.q) return;
      setPicked(i);
      record(i === item.q.answer);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked, item],
  );
  const next = () => {
    setPicked(null);
    setOrderRight(null);
    if (n + 1 >= PLAN.length) {
      playSound('win');
      setStep('result');
    } else setN(n + 1);
  };

  const skills = useMemo<Skills>(() => {
    const out = {} as Skills;
    for (const { key } of SKILLS) {
      // Start from what they told us, then let the later (better aimed) answers decide
      const marks = log.filter((l) => l.skill === key).slice(-3).map((l) => (l.right ? l.band : l.band - 1));
      out[key] = key === 'speaking' ? toPoints(spoken - 0.35) : marks.length ? toPoints(marks.reduce((a, b) => a + b, 0) / marks.length) : toPoints(self - 0.4);
    }
    return out;
  }, [log, spoken, self]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const hskLevel = `HSK ${charBand(skills)}`;
      if (profile) {
        await updateDoc(doc(db, 'profiles', me.id), { skills });
      } else {
        const fresh: Omit<Profile, 'id'> = {
          displayName: name.trim().slice(0, 60),
          photoURL: me.photoURL,
          role: me.role,
          avatar,
          goal: goals.join(', '),
          skills,
          xp: 0,
          streak: 0,
          lastActive: '',
          days: {},
          learned: 0,
          remembered: 0,
          forgotten: [],
          daily: null,
          arena: { wins: 0, losses: 0, rating: 1000 },
          createdAt: dayKey(),
        };
        await setDoc(doc(db, 'profiles', me.id), fresh);
      }
      await updateDoc(doc(db, 'users', me.id), { hskLevel, updatedAt: new Date().toISOString() });
      if (retest) {
        toast('Đã cập nhật trình độ mới');
        go('/');
      }
    } catch (e) {
      console.error(e);
      setError(errorText(e));
      setSaving(false);
    }
  };

  const steps = retest ? ['level', 'test', 'result'] : ['who', 'avatar', 'level', 'test', 'result'];
  const body = {
    who: (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setStep('avatar');
        }}
      >
        <h1 className="poster text-3xl">Nghệ danh của bạn là gì?</h1>
        <p className="muted mt-2">Tên này hiện trên nhân vật và bảng xếp hạng.</p>
        <label className="label mt-6" htmlFor="name">Tên hiển thị</label>
        <input id="name" className="field" value={name} maxLength={60} required onChange={(e) => setName(e.target.value)} />
        <fieldset className="mt-6">
          <legend className="label">Bạn học tiếng Trung để làm gì?</legend>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button key={g} type="button" aria-pressed={goals.includes(g)} onClick={() => setGoals((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]))} className="pick min-h-11 !py-2 font-medium">{g}</button>
            ))}
          </div>
        </fieldset>
        <button className="btn btn-main mt-8" disabled={!name.trim()}>Chọn vai diễn</button>
      </form>
    ),
    avatar: (
      <>
        <h1 className="poster text-3xl">Bạn sẽ vào vai nào?</h1>
        <p className="muted mt-2 mb-5">Vai chỉ đổi ngoại hình, bạn có thể thay bất cứ lúc nào.</p>
        <AvatarEditor value={avatar} onChange={setAvatar} />
        <button className="btn btn-main mt-8" onClick={() => setStep('level')}>Vẽ xong rồi</button>
      </>
    ),
    level: (
      <>
        <h1 className="poster text-3xl">Bạn đang ở đâu?</h1>
        <p className="muted mt-2">Đoán thôi cũng được. Bài kiểm tra 19 câu sẽ tự điều chỉnh khó dễ theo câu trả lời của bạn, mất khoảng 5 phút.</p>
        <fieldset className="mt-6">
          <legend className="label">Trình độ chung</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SELF.map((t, i) => (
              <button key={t} type="button" aria-pressed={self === i + 1} onClick={() => setSelf(i + 1)} className="pick"><b className="text-teal">HSK {i + 1}</b><span className="block text-sm">{t}</span></button>
            ))}
          </div>
        </fieldset>
        <label className="label mt-6" htmlFor="spoken">Việc khó nhất bạn nói được bằng tiếng Trung</label>
        <select id="spoken" className="field" value={spoken} onChange={(e) => setSpoken(Number(e.target.value))}>
          {SPEAK.map((t, i) => <option key={t} value={i + 1}>{t}</option>)}
        </select>
        <div className="mt-8 flex flex-wrap gap-3">
          <button className="btn btn-main" onClick={() => setStep('test')}>Bắt đầu kiểm tra</button>
          {!retest && <button className="btn btn-quiet" onClick={() => setStep('result')}>Bỏ qua, dùng mức tự chọn</button>}
        </div>
      </>
    ),
    test: item && (
      <>
        <div className="mb-5 flex items-center gap-4">
          <div className="flex-1"><Progress value={n} max={PLAN.length} /></div>
          <span className="text-sm font-semibold tabular-nums">{n + 1}/{PLAN.length}</span>
        </div>
        {item.q && <QuestionCard q={item.q} picked={picked} onPick={onPick} />}
        {item.q && picked !== null && <Verdict right={picked === item.q.answer} explain={item.q.explain} onNext={next} />}
        {item.order && <OrderPuzzle key={n} tokens={item.order.tokens} mixed={item.order.mixed} hint={item.order.word.exampleVi!} onDone={(r) => { setOrderRight(r); record(r); }} />}
        {item.order && orderRight !== null && <Verdict right={orderRight} explain={`Câu mẫu: ${item.order.word.exampleZh}`} onNext={next} />}
      </>
    ),
    result: (
      <>
        <p className="font-semibold text-teal">Cấp {charLevel(skills)}, tương đương HSK {charBand(skills)}</p>
        <h1 className="poster mt-1 text-3xl">{titleOf(charLevel(skills))}</h1>
        <div className="mt-6 grid gap-4">{SKILLS.map((s) => <SkillRow key={s.key} skill={s.key} points={skills[s.key]} />)}</div>
        <p className="muted mt-5 text-sm">Đòn đánh {battleStats(skills).attack}, bạo kích {battleStats(skills).crit}. Kỹ năng Nói lấy theo mức bạn tự chọn, AI sẽ chỉnh lại khi bạn luyện nói.</p>
        {error && <p className="notice mt-4" role="alert">{error}</p>}
        <button className="btn btn-main mt-6" disabled={saving} onClick={save}>{saving ? 'Đang lưu…' : retest ? 'Lưu trình độ mới' : 'Bước lên sân khấu'}</button>
      </>
    ),
  }[step];

  return (
    <div className={retest ? '' : 'stage flex min-h-screen flex-col'}>
      <div className={`mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 ${retest ? '' : 'px-4 py-8 md:px-8'} ${step === 'test' ? '' : 'lg:grid-cols-[1fr_1.35fr]'}`}>
        {step !== 'test' && (
          <div className={`self-end text-center ${retest ? 'stage rounded-[1.125rem] px-4 pt-6' : ''}`}>
            {step === 'result' && <Radar skills={skills} />}
            <Character look={avatar} level={step === 'result' ? charLevel(skills) : 5} className={`mx-auto ${step === 'result' ? 'w-44' : 'w-44 sm:w-56 lg:w-80'}`} />
          </div>
        )}
        <section key={step} className={`panel rise relative z-10 text-ink [&_.muted]:!text-soft ${step === 'test' ? 'mx-auto w-full max-w-3xl' : ''}`}>
          <div className="mb-5 flex items-center justify-between">
            <div className="flex gap-1.5" aria-label={`Bước ${steps.indexOf(step) + 1} trên ${steps.length}`}>
              {steps.map((s, i) => <span key={s} className={`h-1.5 w-8 rounded-full ${i <= steps.indexOf(step) ? 'bg-verm' : 'bg-line'}`} />)}
            </div>
            {!retest && <button onClick={logout} className="text-sm text-soft underline underline-offset-4">Đăng xuất</button>}
          </div>
          {body}
        </section>
      </div>
      {!retest && <Waves />}
    </div>
  );
}
