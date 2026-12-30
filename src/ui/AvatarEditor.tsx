import { COLORS, ROLES } from '../lib/skills';
import type { Avatar, RoleKey } from '../types';

export default function AvatarEditor({ value, onChange }: { value: Avatar; onChange: (a: Avatar) => void }) {
  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="label">Vai diễn</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ROLES) as RoleKey[]).map((r) => (
            <button key={r} type="button" aria-pressed={value.role === r} onClick={() => onChange({ ...value, role: r })} className="pick">
              <span className="zh text-2xl font-black">{ROLES[r].zh}</span> <b>{ROLES[r].vi}</b>
              <span className="muted mt-0.5 block text-sm leading-snug">{ROLES[r].blurb}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">{value.role === 'tinh' ? 'Màu mặt nạ và áo' : 'Màu áo'}</legend>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((c, i) => (
            <button key={c} type="button" aria-label={`Màu ${i + 1}`} aria-pressed={value.color === c} onClick={() => onChange({ ...value, color: c })} style={{ background: c }} className={`h-11 w-11 rounded-full ${value.color === c ? 'ring-[3px] ring-ink ring-offset-3' : ''}`} />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Dấu vẽ trên trán</legend>
        <div className="flex gap-2">
          {(value.role === 'sinh' ? ['Không', 'Lửa', 'Hoa mai'] : ['Trăng khuyết', 'Lửa', 'Hoa mai']).map((n, i) => (
            <button key={n} type="button" aria-pressed={value.paint === i} onClick={() => onChange({ ...value, paint: i })} className="pick min-h-11 !py-2 text-sm font-semibold">{n}</button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
