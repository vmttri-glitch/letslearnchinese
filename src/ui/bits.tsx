import { useEffect, useState, type ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import type { SkillKey, Skills } from '../types';
import { bandOf, levelOf, SKILLS } from '../lib/skills';
import { speak } from '../lib/audio';
import type { Gain } from '../lib/store';
import type { Question } from '../lib/questions';

export function Loading({ full }: { full?: boolean }) {
  return (
    <div className={`grid place-items-center ${full ? 'min-h-screen' : 'py-24'}`} role="status" aria-label="Đang tải">
      <div className="spinner" />
    </div>
  );
}

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="poster text-[1.75rem] md:text-4xl">{title}</h1>
        {children && <p className="muted mt-1.5">{children}</p>}
      </div>
      {action}
    </header>
  );
}

export function Speaker({ text, dark, big }: { text: string; dark?: boolean; big?: boolean }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speak(text);
      }}
      aria-label={`Nghe ${text}`}
      className={`inline-grid shrink-0 place-items-center rounded-full transition-colors ${big ? 'h-20 w-20' : 'h-9 w-9'} ${dark ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-mist text-teal hover:bg-[#d2e2df]'}`}
    >
      <Volume2 size={big ? 36 : 18} />
    </button>
  );
}

export function BandPicker({ value, onChange, dark }: { value: number; onChange: (n: number) => void; dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Cấp HSK">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          className={`min-h-11 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
            value === n ? 'bg-gold text-ink' : dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-paper text-ink hover:bg-white'
          }`}
        >
          HSK {n}
        </button>
      ))}
    </div>
  );
}

/** Ten beads per HSK band: finished levels are solid, the one in progress fills up. */
export function SkillRow({ skill, points, dark }: { skill: SkillKey; points: number; dark?: boolean }) {
  const s = SKILLS.find((x) => x.key === skill)!;
  const level = levelOf(points);
  const inBand = (level - 1) % 10;
  return (
    <div className="flex items-center gap-3" title={s.hint}>
      <span className={`glyph ${dark ? 'bg-white/10 text-gold' : 'bg-mist text-teal'}`} aria-hidden="true">{s.zh}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-semibold">{s.vi}</span>
          <span className="muted tabular-nums">
            HSK {bandOf(points)} <b className={`ml-1.5 ${dark ? 'text-white' : 'text-ink'}`}>Lv {level}</b>
          </span>
        </div>
        <div className="mt-1.5 flex gap-1" role="img" aria-label={`Level ${level}`}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`h-2 flex-1 overflow-hidden rounded-full ${dark ? 'bg-white/12' : 'bg-line'}`}>
              <span className="block h-full rounded-full bg-gold" style={{ width: i < inBand ? '100%' : i === inBand ? `${Math.max(6, points % 100)}%` : 0 }} />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Radar({ skills }: { skills: Skills }) {
  const R = 88;
  const at = (i: number, r: number) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    return [130 + Math.cos(a) * r, 122 + Math.sin(a) * r] as const;
  };
  const ring = (r: number) => SKILLS.map((_, i) => at(i, r).join(',')).join(' ');
  // Scale to the band of the best skill, so a beginner's shape is still readable
  const top = Math.max(...SKILLS.map((s) => bandOf(skills[s.key])));
  const shape = SKILLS.map((s, i) => at(i, Math.max(6, (skills[s.key] / (top * 1000)) * R)).join(',')).join(' ');
  return (
    <svg viewBox="0 0 260 244" className="mx-auto w-full max-w-[17rem]" role="img" aria-label="Biểu đồ sáu kỹ năng">
      {Array.from({ length: top }, (_, i) => (
        <polygon key={i} points={ring((R * (i + 1)) / top)} fill={i === top - 1 ? '#ffffff0d' : 'none'} stroke="#ffffff30" />
      ))}
      <polygon points={shape} fill="#e9739bb0" stroke="#ffd1df" strokeWidth="2.5" strokeLinejoin="round" />
      {SKILLS.map((s, i) => {
        const [x, y] = at(i, R + 20);
        return (
          <text key={s.key} x={x} y={y + 6} textAnchor="middle" className="zh" fontSize="19" fontWeight="900" fill="#f2b01e">
            {s.zh}
          </text>
        );
      })}
    </svg>
  );
}

export function QuestionCard({ q, picked, onPick, dark, noText }: { q: Question; picked: number | null; onPick: (i: number) => void; dark?: boolean; noText?: boolean }) {
  const [textMode, setTextMode] = useState(false);
  useEffect(() => {
    setTextMode(false);
    if (q.audio) speak(q.audio);
  }, [q]);
  useEffect(() => {
    if (picked !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea')) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < q.options.length) onPick(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, picked, onPick]);

  const hidden = q.audio && picked === null && !textMode;
  const long = q.show.length > 6;
  return (
    <div>
      <p className="muted text-center text-sm font-semibold">{q.ask}</p>
      <div className="grid min-h-32 place-items-center py-4 text-center">
        {hidden ? (
          <div className="grid justify-items-center gap-2">
            <Speaker text={q.audio!} dark={dark} big />
            {!noText && (
              <button type="button" className="muted text-sm underline underline-offset-4" onClick={() => setTextMode(true)}>
                Không nghe được? Hiện chữ
              </button>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-center gap-3">
              <p lang={q.showZh ? 'zh' : 'vi'} className={`${q.showZh ? 'zh font-black' : 'font-bold'} ${long || !q.showZh ? 'text-2xl leading-relaxed md:text-3xl' : 'text-5xl md:text-6xl'}`}>
                {q.show}
              </p>
              {q.showZh && (picked !== null || !q.show.includes('＿')) && q.ask !== 'Đọc thế nào?' && !noText && <Speaker text={q.show.replace('＿＿', q.options[q.answer])} dark={dark} />}
            </div>
            {q.sub && <p className="muted mt-2">{q.sub}</p>}
          </div>
        )}
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const state = picked === null ? '' : i === q.answer ? '!border-good !bg-[#d9f2e4]' : i === picked ? '!border-verm !bg-[#fde3de]' : 'opacity-55';
          return (
            <button key={i} type="button" disabled={picked !== null} onClick={() => onPick(i)} className={`pick flex min-h-14 items-center gap-3 ${state}`}>
              <span className="text-sm font-semibold text-soft tabular-nums">{i + 1}</span>
              <span lang={q.optionsZh ? 'zh' : 'vi'} className={q.optionsZh ? 'zh text-xl font-semibold' : 'font-medium'}>{o}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Verdict({ right, explain, onNext, label = 'Câu tiếp theo' }: { right: boolean; explain: string; onNext: () => void; label?: string }) {
  return (
    <div className={`rise mt-4 flex flex-col gap-3 rounded-xl p-4 text-ink sm:flex-row sm:items-center sm:justify-between ${right ? 'bg-[#d9f2e4]' : 'bg-[#fde3de]'}`}>
      <p>
        <b>{right ? 'Đúng rồi. ' : 'Chưa đúng. '}</b>
        {explain}
      </p>
      <button className="btn btn-teal shrink-0" onClick={onNext} autoFocus>{label}</button>
    </div>
  );
}

export function GainList({ gain }: { gain: Gain }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <span className="chip bg-gold text-ink">+{gain.xp} XP</span>
      {gain.skills.map((g) => {
        const s = SKILLS.find((x) => x.key === g.key)!;
        return (
          <span key={g.key} className="chip bg-mist text-ink">
            <span className="zh">{s.zh}</span> {s.vi} +{g.points}
            {g.levelUp && <b className="text-verm">lên cấp</b>}
          </span>
        );
      })}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel grid justify-items-center py-12 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="muted mt-1 max-w-md">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Progress({ value, max, dark }: { value: number; max: number; dark?: boolean }) {
  return (
    <div className={`h-2.5 overflow-hidden rounded-full ${dark ? 'bg-white/15' : 'bg-line'}`} role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className="h-full rounded-full bg-gold transition-[width] duration-300" style={{ width: `${(value / Math.max(1, max)) * 100}%` }} />
    </div>
  );
}

export const errorText = (e: unknown) => {
  const code = (e as { code?: string })?.code;
  if (code === 'permission-denied') return 'Firestore từ chối thao tác này. Có thể luật bảo mật mới chưa được publish.';
  return code ? 'Không lưu được. Hãy kiểm tra mạng rồi thử lại.' : (e as Error)?.message || 'Có lỗi xảy ra. Vui lòng thử lại.';
};
