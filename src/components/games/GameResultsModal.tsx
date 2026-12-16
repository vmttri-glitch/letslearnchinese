import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { HSKWord, speakChinese } from '../../data/hskService';
import { UserBadgeProgress } from '../../data/badgeService';
import { Trophy, RotateCcw, ArrowRight, Volume2, Sparkles, CheckCircle2, XCircle, Award, Star, Flame } from 'lucide-react';

interface GameResultsModalProps {
  isOpen: boolean;
  score: number;
  totalWords: number;
  correctCount: number;
  timeSpentSeconds: number;
  maxStreak: number;
  practicedWords: Array<{ word: HSKWord; isCorrect: boolean; userAttempt?: string }>;
  gameTitle: string;
  levelName: string;
  unlockedBadges?: UserBadgeProgress[];
  onPlayAgain: () => void;
  onRetryMistakes?: () => void;
  onChooseNewGame: () => void;
}

export default function GameResultsModal({
  isOpen,
  score,
  totalWords,
  correctCount,
  timeSpentSeconds,
  maxStreak,
  practicedWords,
  gameTitle,
  levelName,
  unlockedBadges = [],
  onPlayAgain,
  onRetryMistakes,
  onChooseNewGame
}: GameResultsModalProps) {
  const accuracy = totalWords > 0 ? Math.round((correctCount / totalWords) * 100) : 0;
  const mistakes = practicedWords.filter(p => !p.isCorrect);

  useEffect(() => {
    if (isOpen) {
      if (accuracy >= 60 || unlockedBadges.length > 0) {
        // Confetti effect
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  }, [isOpen, accuracy, unlockedBadges]);

  if (!isOpen) return null;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem < 10 ? '0' : ''}${rem}s`;
  };

  const getRankBadge = () => {
    if (accuracy >= 90) {
      return { title: 'Xuất Sắc! 🌟', desc: 'Trí nhớ siêu đỉnh, bạn đã nắm vững toàn bộ từ vựng!', bg: 'bg-amber-100 text-amber-800 border-amber-300' };
    }
    if (accuracy >= 75) {
      return { title: 'Rất Tốt! 👏', desc: 'Thành tích rất ấn tượng, tiếp tục phát huy nhé!', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
    }
    if (accuracy >= 50) {
      return { title: 'Hoàn Thành! 👍', desc: 'Bạn đã hoàn thành tốt, hãy ôn thêm các từ còn sai nhé!', bg: 'bg-blue-100 text-blue-800 border-blue-300' };
    }
    return { title: 'Cố Gắng Lên! 💪', desc: 'Luyện tập thêm một vài lần sẽ ghi nhớ chuẩn xác hơn!', bg: 'bg-orange-100 text-orange-800 border-orange-300' };
  };

  const rank = getRankBadge();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/70 p-4 backdrop-blur-md overflow-y-auto">
      <div className="my-8 flex max-h-[92vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-orange-500 via-amber-500 to-rose-500 p-6 text-center text-white">
          <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/10 blur-xl"></div>
          <div className="absolute -left-6 -bottom-6 h-32 w-32 rounded-full bg-black/10 blur-xl"></div>

          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 shadow-inner backdrop-blur-md">
            <Trophy size={36} className="text-yellow-200 animate-bounce" />
          </div>

          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
            {gameTitle} • {levelName}
          </span>
          <h2 className="mt-2 text-2xl font-black md:text-3xl">Hoàn Thành Trò Chơi!</h2>
          <p className="mt-1 text-xs text-orange-100">{rank.desc}</p>
        </div>

        {/* Newly Unlocked Badges Banner (if any) */}
        {unlockedBadges.length > 0 && (
          <div className="bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 p-3 text-amber-950 shadow-inner">
            <div className="flex items-center justify-center gap-2">
              <Sparkles size={18} className="text-amber-900 animate-spin" />
              <span className="text-xs font-black uppercase tracking-wider">
                Chúc Mừng! Bạn Vừa Mở Khóa {unlockedBadges.length} Huy Hiệu Mới:
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {unlockedBadges.map(b => (
                <div
                  key={b.id}
                  className="flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1 text-xs font-black text-amber-950 shadow-xs ring-1 ring-amber-500/30"
                >
                  <span className="text-base">{b.icon}</span>
                  <span>{b.title}</span>
                  <span className="rounded-full bg-amber-200 px-1.5 py-0.2 text-[10px] text-amber-900 font-bold">
                    +{b.xpReward} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 border-b border-stone-200 bg-stone-50 p-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-xs">
            <span className="text-[11px] font-medium text-stone-500 uppercase">Tổng điểm</span>
            <p className="text-2xl font-black text-orange-600">+{score} đ</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-xs">
            <span className="text-[11px] font-medium text-stone-500 uppercase">Độ chính xác</span>
            <p className="text-2xl font-black text-emerald-600">{accuracy}%</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-xs">
            <span className="text-[11px] font-medium text-stone-500 uppercase">Chuỗi đúng max</span>
            <p className="text-2xl font-black text-amber-500">🔥 {maxStreak}</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-xs">
            <span className="text-[11px] font-medium text-stone-500 uppercase">Thời gian</span>
            <p className="text-2xl font-black text-blue-600">{formatTime(timeSpentSeconds)}</p>
          </div>
        </div>

        {/* Review list */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-stone-800">
              <Award size={16} className="text-orange-500" />
              Tổng kết từ vựng đã ôn luyện ({practicedWords.length} từ)
            </h4>
            <span className="text-xs text-stone-500">
              Đúng: <strong className="text-emerald-600">{correctCount}</strong> | Chưa đúng: <strong className="text-red-500">{mistakes.length}</strong>
            </span>
          </div>

          <div className="space-y-2">
            {practicedWords.map((item, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                  item.isCorrect
                    ? 'border-emerald-100 bg-emerald-50/40'
                    : 'border-rose-200 bg-rose-50/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0">
                    {item.isCorrect ? (
                      <CheckCircle2 size={20} className="text-emerald-600" />
                    ) : (
                      <XCircle size={20} className="text-rose-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-stone-900">{item.word.word}</span>
                      <span className="text-xs font-semibold text-orange-600">{item.word.pinyin}</span>
                      {item.word.emoji && <span className="text-base">{item.word.emoji}</span>}
                    </div>
                    <p className="truncate text-xs text-stone-600">{item.word.meaning}</p>
                    {item.word.exampleZh && (
                      <p className="mt-0.5 truncate text-[11px] text-stone-400 italic">
                        {item.word.exampleZh} ({item.word.exampleVi})
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => speakChinese(item.word.word)}
                  title="Nghe phát âm chuẩn"
                  className="shrink-0 rounded-lg p-2 text-stone-400 hover:bg-white hover:text-orange-600 hover:shadow-xs"
                >
                  <Volume2 size={18} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="border-t border-stone-200 bg-stone-50 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={onChooseNewGame}
              className="flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
            >
              Chọn trò chơi khác
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              {mistakes.length > 0 && onRetryMistakes && (
                <button
                  onClick={onRetryMistakes}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 sm:flex-initial"
                >
                  <RotateCcw size={15} />
                  Luyện {mistakes.length} từ sai
                </button>
              )}

              <button
                onClick={onPlayAgain}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-orange-700 sm:flex-initial"
              >
                <Sparkles size={16} />
                Chơi ván mới
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
