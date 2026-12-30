import type { HSKWord } from '../../data/hskService';
import type { SkillKey } from '../../types';

export interface GameResult { score: number; correct: number; total: number; missed: HSKWord[] }
export interface GameProps { band: number; words: HSKWord[]; onDone: (r: GameResult) => void }

export interface GameInfo { id: string; zh: string; name: string; blurb: string; skills: Partial<Record<SkillKey, number>> }
/** `skills` is points per correct answer */
export const GAMES: GameInfo[] = [
  { id: 'noi-chu', zh: '连', name: 'Nối chữ với nghĩa', blurb: 'Kéo dây giữa chữ Hán và nghĩa. Nối càng nhanh điểm càng cao.', skills: { vocab: 2 } },
  { id: 'noi-tu', zh: '龙', name: 'Nối từ', blurb: 'Từ sau bắt đầu bằng chữ cuối của từ trước. Đấu với máy đến khi hết mạng.', skills: { vocab: 3, writing: 2 } },
  { id: 'xep-cau', zh: '句', name: 'Xếp câu', blurb: 'Ghép các từ rời thành câu đúng trật tự ngữ pháp.', skills: { grammar: 5, writing: 3 } },
  { id: 'tai-thinh', zh: '耳', name: 'Tai thính', blurb: 'Nghe rồi chọn. Nhớ bật loa trước khi vào.', skills: { listening: 4 } },
  { id: 'nhin-hinh', zh: '图', name: 'Nhìn hình đoán chữ', blurb: 'Một hình, bốn chữ, chỉ một chữ đúng.', skills: { vocab: 3 } },
  { id: 'phan-xa', zh: '快', name: 'Phản xạ', blurb: 'Từ vựng, pinyin, điền câu trộn lẫn. Mười giây mỗi câu.', skills: { vocab: 2, reading: 3 } },
];
/** Which word sources each game accepts. Band 0 is the learner's own notebook. */
export const OWN_WORD_GAMES = ['noi-chu'];
