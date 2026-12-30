import type { Avatar, Profile, RoleKey, SkillKey, Skills } from '../types';

/**
 * Skill points run 0..5999. Every 100 points is one level, every 10 levels is one HSK band,
 * so Lv 1-10 is HSK 1 work, Lv 11-20 is HSK 2 work, and so on up to Lv 60.
 */
export const MAX_POINTS = 5999;
export const SKILLS: { key: SkillKey; zh: string; vi: string; hint: string }[] = [
  { key: 'vocab', zh: '词', vi: 'Từ vựng', hint: 'Tăng khi chơi game, ôn mỗi ngày' },
  { key: 'grammar', zh: '法', vi: 'Ngữ pháp', hint: 'Tăng khi xếp câu, làm bài tập' },
  { key: 'listening', zh: '听', vi: 'Nghe', hint: 'Tăng khi chơi Tai thính' },
  { key: 'speaking', zh: '说', vi: 'Nói', hint: 'Tăng khi luyện nói với AI' },
  { key: 'reading', zh: '读', vi: 'Đọc', hint: 'Tăng khi đọc câu, làm bài tập' },
  { key: 'writing', zh: '写', vi: 'Viết', hint: 'Tăng khi nộp bài tập được duyệt' },
];
export const EMPTY_SKILLS: Skills = { vocab: 0, grammar: 0, listening: 0, speaking: 0, reading: 0, writing: 0 };

export const levelOf = (points: number) => Math.floor(Math.min(MAX_POINTS, Math.max(0, points)) / 100) + 1;
export const bandOf = (points: number) => Math.min(6, Math.floor((levelOf(points) - 1) / 10) + 1);
export const averagePoints = (s: Skills) => Math.round(SKILLS.reduce((sum, k) => sum + (s[k.key] || 0), 0) / SKILLS.length);
export const charLevel = (s: Skills) => levelOf(averagePoints(s));
export const charBand = (s: Skills) => bandOf(averagePoints(s));

/** Practising content below your own band is worth less, so grinding HSK 1 can't max a skill. */
export function gainFor(points: number, contentBand: number, base: number) {
  const diff = contentBand - bandOf(points);
  const factor = diff >= 1 ? 1.3 : diff === 0 ? 1 : diff === -1 ? 0.4 : 0.1;
  return Math.max(1, Math.round(base * factor));
}

export const ROLES: Record<RoleKey, { zh: string; pinyin: string; vi: string; blurb: string }> = {
  sinh: { zh: '生', pinyin: 'shēng', vi: 'Sinh', blurb: 'Võ tướng điềm tĩnh, đánh chắc từng câu.' },
  dan: { zh: '旦', pinyin: 'dàn', vi: 'Đán', blurb: 'Đào chính uyển chuyển, nói năng lưu loát.' },
  tinh: { zh: '净', pinyin: 'jìng', vi: 'Tịnh', blurb: 'Mặt vẽ dữ dằn, ra đòn áp đảo.' },
  suu: { zh: '丑', pinyin: 'chǒu', vi: 'Sửu', blurb: 'Vai hề lanh lợi, luôn có chiêu bất ngờ.' },
};
export const COLORS = ['#e23d32', '#0f8f8c', '#f2b01e', '#e9739b', '#3b5bb5', '#2f3e46'];
export const DEFAULT_AVATAR: Avatar = { role: 'sinh', paint: 0, color: COLORS[0] };

const TITLES = ['Tập sự hậu đài', 'Diễn viên quần chúng', 'Vai phụ có thoại', 'Vai chính một màn', 'Đào kép trứ danh', 'Danh gia lê viên', 'Tông sư'];
export const titleOf = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 10))];

/** Attack grows with vocabulary, critical hits with grammar. Small on purpose: answers decide the duel. */
export const battleStats = (s: Skills) => ({
  attack: 10 + Math.round(levelOf(s.vocab) / 15),
  crit: 5 + Math.round(levelOf(s.grammar) / 12),
});

export const displayStreak = (p: Profile, today: string, yesterday: string) =>
  p.lastActive === today || p.lastActive === yesterday ? p.streak : 0;
