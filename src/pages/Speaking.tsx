import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Keyboard, Mic, Square } from 'lucide-react';
import { speakTurn, type Line, type SpeakReply } from '../lib/api';
import { speak, startRecording } from '../lib/audio';
import { charBand } from '../lib/skills';
import { useMe } from '../lib/store';
import Character, { type Look } from '../ui/Character';
import { BandPicker, errorText, PageHead, Speaker } from '../ui/bits';

interface Scene { title: string; zh: string; scene: string; partner: string; from: number; look: Look; open: Line }
const SCENES: Scene[] = [
  { title: 'Làm quen', zh: '认', from: 1, partner: 'Tiểu Mai, bạn học mới', scene: 'hai người gặp nhau lần đầu ở lớp tiếng Trung', look: { role: 'dan', paint: 2, color: '#e9739b' }, open: { zh: '你好！我叫小梅。你叫什么名字？', pinyin: 'Nǐ hǎo! Wǒ jiào Xiǎoméi. Nǐ jiào shénme míngzi?', vi: 'Xin chào! Mình là Tiểu Mai. Bạn tên gì?' } },
  { title: 'Gọi món', zh: '吃', from: 1, partner: 'Phục vụ quán ăn', scene: 'khách vào quán ăn nhỏ ở Thành Đô gọi món', look: { role: 'suu', paint: 1, color: '#f2b01e' }, open: { zh: '欢迎光临！您想吃什么？', pinyin: 'Huānyíng guānglín! Nín xiǎng chī shénme?', vi: 'Chào mừng quý khách! Anh chị muốn ăn gì?' } },
  { title: 'Mặc cả ở chợ', zh: '买', from: 2, partner: 'Chủ sạp quần áo', scene: 'khách mua áo ở chợ và muốn mặc cả', look: { role: 'suu', paint: 2, color: '#3b5bb5' }, open: { zh: '这件衣服很漂亮，一百八十块。你喜欢吗？', pinyin: 'Zhè jiàn yīfu hěn piàoliang, yìbǎi bāshí kuài. Nǐ xǐhuan ma?', vi: 'Cái áo này đẹp lắm, 180 tệ. Bạn thích không?' } },
  { title: 'Hỏi đường', zh: '路', from: 2, partner: 'Người qua đường', scene: 'khách du lịch lạc đường ở Bắc Kinh hỏi đường ra ga tàu điện', look: { role: 'sinh', paint: 0, color: '#0f8f8c' }, open: { zh: '你好，你要去哪儿？我可以帮你。', pinyin: 'Nǐ hǎo, nǐ yào qù nǎr? Wǒ kěyǐ bāng nǐ.', vi: 'Chào bạn, bạn muốn đi đâu? Tôi giúp được.' } },
  { title: 'Đi khám bệnh', zh: '医', from: 3, partner: 'Bác sĩ Vương', scene: 'bệnh nhân mô tả triệu chứng cho bác sĩ', look: { role: 'sinh', paint: 2, color: '#3b5bb5' }, open: { zh: '请坐。你哪儿不舒服？什么时候开始的？', pinyin: 'Qǐng zuò. Nǐ nǎr bù shūfu? Shénme shíhou kāishǐ de?', vi: 'Mời ngồi. Bạn khó chịu ở đâu? Bắt đầu từ khi nào?' } },
  { title: 'Phỏng vấn xin việc', zh: '职', from: 4, partner: 'Giám đốc Lý', scene: 'phỏng vấn xin việc tại công ty thương mại Trung Quốc', look: { role: 'tinh', paint: 0, color: '#23262b' }, open: { zh: '请先介绍一下你自己，再说说你为什么想来我们公司。', pinyin: 'Qǐng xiān jièshào yíxià nǐ zìjǐ, zài shuōshuo nǐ wèishénme xiǎng lái wǒmen gōngsī.', vi: 'Hãy giới thiệu bản thân, rồi nói vì sao bạn muốn vào công ty chúng tôi.' } },
  { title: 'Đàm phán hợp đồng', zh: '商', from: 5, partner: 'Đối tác họ Trần', scene: 'thương lượng giá và thời hạn giao hàng với nhà cung cấp', look: { role: 'tinh', paint: 2, color: '#f4f1ea' }, open: { zh: '关于这次合作，你们对价格和交货时间有什么要求？', pinyin: 'Guānyú zhè cì hézuò, nǐmen duì jiàgé hé jiāohuò shíjiān yǒu shénme yāoqiú?', vi: 'Về lần hợp tác này, bên bạn yêu cầu gì về giá và thời gian giao hàng?' } },
  { title: 'Tranh luận', zh: '辩', from: 5, partner: 'Đối thủ hùng biện', scene: 'tranh luận về chủ đề: mạng xã hội làm con người gần nhau hơn hay xa nhau hơn', look: { role: 'sinh', paint: 1, color: '#e23d32' }, open: { zh: '我认为社交媒体让人们越来越疏远。你同意吗？为什么？', pinyin: 'Wǒ rènwéi shèjiāo méitǐ ràng rénmen yuèláiyuè shūyuǎn. Nǐ tóngyì ma? Wèishénme?', vi: 'Tôi cho rằng mạng xã hội khiến người ta ngày càng xa cách. Bạn đồng ý không? Vì sao?' } },
];

type Turn = { who: 'bot'; line: Line } | { who: 'me'; zh: string; spoken: boolean; score: number; tip: string; better: string };

export default function Speaking() {
  const { profile } = useMe();
  const [band, setBand] = useState(Math.max(1, charBand(profile.skills)));
  const [scene, setScene] = useState<Scene | null>(null);
  if (scene) return <Talk scene={scene} band={band} onExit={() => setScene(null)} />;
  return (
    <>
      <PageHead title="Luyện nói với AI" action={<BandPicker value={band} onChange={setBand} />}>Chọn một vai đối diện. AI nghe bạn nói, chấm phát âm và trả lời đúng trình độ HSK {band}.</PageHead>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SCENES.map((s) => (
          <li key={s.title}>
            <button className="group flex h-full w-full flex-col overflow-hidden rounded-[1.125rem] bg-paper text-left transition-colors hover:bg-white" onClick={() => setScene(s)}>
              <span className="relative flex w-full items-end justify-center bg-[#d5e9e6] pt-5 transition-colors group-hover:bg-[#bfe0dc]">
                <span className="zh absolute left-3 top-1 text-5xl font-black text-white" aria-hidden="true">{s.zh}</span>
                <Character look={s.look} level={5} className="relative w-28 sm:w-40" />
              </span>
              <span className="block p-4"><b className="block text-lg leading-snug">{s.title}</b><span className="muted text-sm">{s.partner}. Hợp từ HSK {s.from}.</span></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Talk({ scene, band, onExit }: { scene: Scene; band: number; onExit: () => void }) {
  const { profile, award } = useMe();
  const [turns, setTurns] = useState<Turn[]>([{ who: 'bot', line: scene.open }]);
  const [suggest, setSuggest] = useState<Line[]>([]);
  const [showVi, setShowVi] = useState(true);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'recording' | 'thinking'>('idle');
  const [error, setError] = useState('');
  const rec = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const alive = useRef(true);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    alive.current = true;
    speak(scene.open.zh);
    return () => {
      alive.current = false;
      rec.current?.cancel();
      window.speechSynthesis?.cancel();
    };
  }, [scene]);
  useEffect(() => {
    // braces matter: newer Chrome returns a promise here, which React would treat as a cleanup function
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, state]);

  const send = async (audio?: Blob, typed = '') => {
    setState('thinking');
    setError('');
    try {
      const history = turns.slice(-10).map((t) => (t.who === 'bot' ? { who: 'bot', zh: t.line.zh } : { who: 'me', zh: t.zh }));
      const r: SpeakReply = await speakTurn({ scene: scene.scene, partner: scene.partner, band, history, text: typed }, audio);
      if (!alive.current) return;
      setTurns((t) => [...t, ...(r.heard ? [{ who: 'me' as const, zh: r.heard, spoken: !!audio, score: r.score, tip: r.tip, better: r.better }] : []), { who: 'bot', line: r.reply }]);
      setSuggest(r.suggest);
      setText('');
      speak(r.reply.zh);
      // Typing trains writing, only real speech trains speaking
      if (r.heard) award({ xp: 6, band, skills: audio ? { speaking: Math.max(2, Math.round(r.score / 9)), listening: 2 } : { writing: 3 } }).catch(console.error);
    } catch (e: any) {
      if (!alive.current) return;
      if (e?.reason === 'type_instead') setTyping(true);
      setError(errorText(e));
    } finally {
      if (alive.current) setState('idle');
    }
  };

  const mic = async () => {
    setError('');
    if (state === 'recording') {
      setState('thinking');
      try {
        const wav = await rec.current!.stop();
        rec.current = null;
        if (wav.size < 16_000) {
          setState('idle');
          return setError('Đoạn ghi quá ngắn. Bấm micro, nói hết câu rồi bấm lần nữa.');
        }
        await send(wav);
      } catch {
        setState('idle');
        setError('Không ghi được âm thanh. Hãy thử lại hoặc gõ chữ.');
      }
      return;
    }
    window.speechSynthesis?.cancel();
    try {
      rec.current = await startRecording();
      if (!alive.current) return rec.current.cancel();
      setState('recording');
    } catch {
      setTyping(true);
      setError('Trình duyệt chưa cho dùng micro. Hãy cấp quyền micro cho trang này, hoặc gõ câu trả lời.');
    }
  };
  // Stop on its own so a forgotten microphone can't build an oversized upload
  useEffect(() => {
    if (state !== 'recording') return;
    const t = setTimeout(mic, 45_000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><button aria-label="Thoát" className="btn btn-quiet !bg-paper !px-3" onClick={onExit}><ArrowLeft size={18} /></button><h1 className="text-xl font-bold">{scene.title} <span className="muted font-normal">HSK {band}</span></h1></div>
        <button aria-pressed={showVi} className="btn btn-quiet !bg-paper" onClick={() => setShowVi((v) => !v)}>{showVi ? 'Ẩn nghĩa' : 'Hiện nghĩa'}</button>
      </div>
      <div className="grid gap-4">
        {turns.map((t, i) =>
          t.who === 'bot' ? (
            <div key={i} className="rise flex items-end gap-3">
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#cfe6e3]"><Character look={scene.look} className="w-16" /></span>
              <div className="max-w-[80%] rounded-2xl rounded-bl-sm bg-paper p-4">
                <div className="flex items-start gap-3"><p lang="zh" className="zh text-xl font-bold leading-relaxed">{t.line.zh}</p><Speaker text={t.line.zh} /></div>
                {showVi && <p className="muted mt-1 text-sm">{t.line.pinyin}<br />{t.line.vi}</p>}
              </div>
            </div>
          ) : (
            <div key={i} className="rise flex items-end justify-end gap-3">
              <div className="max-w-[80%]">
                <div className="rounded-2xl rounded-br-sm bg-stage p-4 text-white">
                  <p lang="zh" className="zh text-xl font-bold leading-relaxed">{t.zh}</p>
                </div>
                <div className="mt-1.5 rounded-xl bg-[#fff1cc] px-4 py-2.5 text-sm">
                  <b>{t.spoken ? 'Phát âm và ngữ pháp' : 'Ngữ pháp'}: {t.score}/100.</b> {t.tip}
                  {t.better && <p className="mt-1 flex items-center gap-2"><span>Tự nhiên hơn: <b lang="zh" className="zh text-base">{t.better}</b></span><Speaker text={t.better} /></p>}
                </div>
              </div>
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#cfe6e3] max-sm:hidden"><Character look={profile.avatar} className="w-16" /></span>
            </div>
          ),
        )}
        {state === 'thinking' && <p className="muted text-center font-semibold" role="status">AI đang nghe lại câu của bạn…</p>}
      </div>
      {error && <p className="notice mt-4" role="alert">{error}</p>}
      <div ref={end} className="h-44 lg:h-36" />
      <div className="fixed inset-x-0 bottom-[4.2rem] z-30 bg-gradient-to-t from-mist via-mist to-transparent px-4 pb-3 pt-8 lg:bottom-0 lg:left-60 lg:pb-5">
        <div className="mx-auto max-w-3xl">
          {suggest.length > 0 && state === 'idle' && (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {suggest.map((s) => <button key={s.zh} title={s.vi} className="pick shrink-0 !py-1.5 text-sm" onClick={() => speak(s.zh)}><b lang="zh" className="zh text-base">{s.zh}</b><span className="muted block">{showVi ? s.vi : s.pinyin}</span></button>)}
            </div>
          )}
          {typing ? (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(undefined, text.trim()); }}>
              <button type="button" aria-label="Dùng micro" className="btn btn-quiet !bg-paper !px-3" onClick={() => setTyping(false)}><Mic size={20} /></button>
              <input autoFocus lang="zh" aria-label="Câu trả lời" className="field zh" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="用中文回答…" />
              <button className="btn btn-main" disabled={state !== 'idle' || !text.trim()}>Gửi</button>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-4">
              <button className={`btn min-h-16 !rounded-full px-8 text-lg ${state === 'recording' ? 'bg-ink text-white' : 'btn-main'}`} disabled={state === 'thinking'} onClick={mic}>
                {state === 'recording' ? <><Square size={20} className="animate-pulse fill-verm text-verm" /> Nói xong, gửi đi</> : <><Mic size={22} /> Bấm để nói</>}
              </button>
              <button aria-label="Gõ chữ thay vì nói" className="btn btn-quiet min-h-16 !rounded-full !bg-paper !px-5" disabled={state !== 'idle'} onClick={() => setTyping(true)}><Keyboard size={22} /></button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
