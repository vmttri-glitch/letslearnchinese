import { useState } from 'react';
import { LeaderboardEntry } from '../../data/badgeService';
import { GameRecord, GAME_TYPE_INFO, HSK_LEVEL_INFO } from '../../data/hskService';
import { User } from '../../types';
import {
  Trophy,
  Medal,
  Flame,
  BookOpen,
  Zap,
  Star,
  Gamepad2,
  TrendingUp,
  Award,
  Crown,
  Filter
} from 'lucide-react';

interface LeaderboardSectionProps {
  currentUser: User;
  leaderboardEntries: LeaderboardEntry[];
  rawRecords: GameRecord[];
  loading: boolean;
  onRefresh: () => void;
}

export type LeaderboardMetric = 'total_score' | 'vocab_count' | 'highest_score' | 'max_streak';

export default function LeaderboardSection({
  currentUser,
  leaderboardEntries,
  rawRecords,
  loading,
  onRefresh
}: LeaderboardSectionProps) {
  const [metric, setMetric] = useState<LeaderboardMetric>('total_score');
  const [selectedGameType, setSelectedGameType] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');

  // Filter raw records if gameType or level filter is applied
  let displayList: LeaderboardEntry[] = [...leaderboardEntries];

  if (selectedGameType !== 'all' || selectedLevel !== 'all') {
    const filteredRecords = rawRecords.filter(r => {
      const matchType = selectedGameType === 'all' || r.gameType === selectedGameType;
      const matchLvl = selectedLevel === 'all' || r.level === selectedLevel || (selectedLevel === 'CUSTOM' && r.level === 'Sổ từ vựng');
      return matchType && matchLvl;
    });

    const userMap: Record<string, {
      studentId: string;
      studentName: string;
      scores: number[];
      accuracies: number[];
      streaks: number[];
    }> = {};

    filteredRecords.forEach(r => {
      if (!userMap[r.studentId]) {
        userMap[r.studentId] = {
          studentId: r.studentId,
          studentName: r.studentName,
          scores: [],
          accuracies: [],
          streaks: []
        };
      }
      userMap[r.studentId].scores.push(r.score);
      userMap[r.studentId].accuracies.push(r.accuracy);
      if ((r as any).maxStreak) {
        userMap[r.studentId].streaks.push((r as any).maxStreak);
      }
    });

    displayList = Object.values(userMap).map(u => {
      const totalScore = u.scores.reduce((a, b) => a + b, 0);
      const highestScore = Math.max(...u.scores);
      const avgAcc = Math.round(u.accuracies.reduce((a, b) => a + b, 0) / u.accuracies.length);
      const maxStreak = u.streaks.length > 0 ? Math.max(...u.streaks) : 0;
      const orig = leaderboardEntries.find(e => e.studentId === u.studentId);

      return {
        studentId: u.studentId,
        studentName: u.studentName,
        totalScore,
        gamesPlayed: u.scores.length,
        vocabCount: orig?.vocabCount || 0,
        highestScore,
        averageAccuracy: avgAcc,
        maxStreak,
        levelTitle: orig?.levelTitle || 'Tân Thủ',
        levelNumber: orig?.levelNumber || 1,
        badgeCount: orig?.badgeCount || 0,
        lastPlayedAt: orig?.lastPlayedAt || new Date().toISOString()
      };
    });
  }

  // Sort according to active metric
  displayList.sort((a, b) => {
    if (metric === 'total_score') return b.totalScore - a.totalScore;
    if (metric === 'vocab_count') return b.vocabCount - a.vocabCount;
    if (metric === 'highest_score') return b.highestScore - a.highestScore;
    if (metric === 'max_streak') return b.maxStreak - a.maxStreak;
    return 0;
  });

  // Current user's index in sorted list
  const userRankIndex = displayList.findIndex(e => e.studentId === currentUser.id);
  const currentUserEntry = userRankIndex !== -1 ? displayList[userRankIndex] : null;

  const top1 = displayList[0];
  const top2 = displayList[1];
  const top3 = displayList[2];

  const getMetricValue = (entry: LeaderboardEntry) => {
    switch (metric) {
      case 'total_score':
        return { val: entry.totalScore.toLocaleString(), unit: 'điểm', sub: `${entry.gamesPlayed} ván đã chơi` };
      case 'vocab_count':
        return { val: entry.vocabCount.toLocaleString(), unit: 'từ vựng', sub: `Cấp ${entry.levelNumber} - ${entry.levelTitle}` };
      case 'highest_score':
        return { val: entry.highestScore.toLocaleString(), unit: 'điểm kỷ lục', sub: `Độ chính xác: ${entry.averageAccuracy}%` };
      case 'max_streak':
        return { val: `${entry.maxStreak}`, unit: 'câu đúng liên tiếp', sub: `🔥 Chuỗi kỷ lục` };
    }
  };

  return (
    <div className="space-y-6">
      {/* Metric Selector Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          {
            id: 'total_score' as LeaderboardMetric,
            title: 'Tổng Điểm Game',
            desc: 'Tích lũy từ mọi trò chơi',
            icon: <Trophy className="text-amber-500" size={20} />,
            color: 'border-amber-300 bg-amber-50/50'
          },
          {
            id: 'vocab_count' as LeaderboardMetric,
            title: 'Kho Từ Vựng',
            desc: 'Số từ đã học & lưu trữ',
            icon: <BookOpen className="text-emerald-500" size={20} />,
            color: 'border-emerald-300 bg-emerald-50/50'
          },
          {
            id: 'highest_score' as LeaderboardMetric,
            title: 'Kỷ Lục Ván Đơn',
            desc: 'Điểm số 1 ván cao nhất',
            icon: <Zap className="text-blue-500" size={20} />,
            color: 'border-blue-300 bg-blue-50/50'
          },
          {
            id: 'max_streak' as LeaderboardMetric,
            title: 'Chuỗi Bất Bại Max',
            desc: 'Số câu đúng liên tiếp',
            icon: <Flame className="text-rose-500" size={20} />,
            color: 'border-rose-300 bg-rose-50/50'
          }
        ].map(item => {
          const isSelected = metric === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setMetric(item.id)}
              className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition-all ${
                isSelected
                  ? 'border-orange-500 bg-orange-50/80 shadow-md ring-2 ring-orange-300/40 scale-102'
                  : 'border-stone-200 bg-white hover:border-orange-200 hover:bg-stone-50'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="rounded-xl bg-white p-2 shadow-xs">{item.icon}</div>
                {isSelected && (
                  <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Đang xem
                  </span>
                )}
              </div>
              <h3 className={`mt-3 text-sm font-bold ${isSelected ? 'text-orange-950 font-black' : 'text-stone-800'}`}>
                {item.title}
              </h3>
              <p className="text-[11px] text-stone-500">{item.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-600">
            <Filter size={15} className="text-orange-600" />
            <span>Bộ lọc:</span>
          </div>

          <select
            value={selectedGameType}
            onChange={e => setSelectedGameType(e.target.value)}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="all">🎮 Tất cả loại trò chơi</option>
            <option value="scramble">🧩 Ghép chữ Hán</option>
            <option value="fill_blank">✏️ Điền chữ còn thiếu</option>
            <option value="matching">🔗 Nối từ Hán tự</option>
            <option value="picture_match">🖼️ Nối từ và Ảnh</option>
            <option value="speed_quiz">⚡ Trắc nghiệm tốc độ</option>
          </select>

          <select
            value={selectedLevel}
            onChange={e => setSelectedLevel(e.target.value)}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
          >
            <option value="all">📚 Tất cả cấp độ HSK</option>
            <option value="HSK1">HSK 1</option>
            <option value="HSK2">HSK 2</option>
            <option value="HSK3">HSK 3</option>
            <option value="HSK4">HSK 4</option>
            <option value="HSK5">HSK 5</option>
            <option value="HSK6">HSK 6</option>
            <option value="CUSTOM">Sổ từ vựng cá nhân</option>
          </select>
        </div>

        <button
          onClick={onRefresh}
          className="rounded-xl border border-stone-200 px-3.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 hover:text-stone-900 transition-colors"
        >
          Làm mới bảng
        </button>
      </div>

      {/* Top 3 Podium (Only when at least 2 or 3 records exist) */}
      {displayList.length >= 2 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-6 pb-2">
          {/* Top 2 Silver */}
          {top2 && (
            <div className="flex flex-col items-center">
              <div className="relative flex flex-col items-center">
                <span className="text-2xl mb-1">🥈</span>
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-200 to-slate-400 text-stone-800 font-bold text-base shadow-md ring-2 ring-slate-300">
                  {top2.studentName.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="mt-2 w-full rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-slate-100/90 p-3 sm:p-4 text-center shadow-xs">
                <p className="truncate text-xs sm:text-sm font-bold text-stone-900">{top2.studentName}</p>
                <p className="mt-0.5 text-[10px] text-stone-500 font-medium">{top2.levelTitle}</p>
                <div className="mt-2 rounded-xl bg-white/80 py-1.5 px-2 border border-slate-200/60">
                  <p className="text-xs sm:text-sm font-black text-slate-700">{getMetricValue(top2).val}</p>
                  <p className="text-[9px] text-stone-400 uppercase">{getMetricValue(top2).unit}</p>
                </div>
              </div>
            </div>
          )}

          {/* Top 1 Gold (Champion) */}
          {top1 && (
            <div className="flex flex-col items-center">
              <div className="relative flex flex-col items-center">
                <div className="absolute -top-7 text-amber-500 animate-bounce">
                  <Crown size={28} />
                </div>
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 font-black text-xl shadow-xl ring-4 ring-amber-300/60">
                  {top1.studentName.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="mt-2 w-full rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 via-yellow-50 to-amber-100/80 p-3.5 sm:p-5 text-center shadow-md">
                <span className="inline-block rounded-full bg-amber-400/30 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-amber-900 uppercase tracking-wider mb-1">
                  Quán Quân 🥇
                </span>
                <p className="truncate text-xs sm:text-base font-black text-stone-900">{top1.studentName}</p>
                <p className="text-[10px] text-amber-800 font-bold">{top1.levelTitle}</p>
                <div className="mt-2.5 rounded-xl bg-white py-2 px-2.5 shadow-xs border border-amber-200">
                  <p className="text-sm sm:text-lg font-black text-amber-600">{getMetricValue(top1).val}</p>
                  <p className="text-[10px] text-stone-500 font-bold uppercase">{getMetricValue(top1).unit}</p>
                </div>
              </div>
            </div>
          )}

          {/* Top 3 Bronze */}
          {top3 && (
            <div className="flex flex-col items-center">
              <div className="relative flex flex-col items-center">
                <span className="text-2xl mb-1">🥉</span>
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-400 text-white font-bold text-base shadow-md ring-2 ring-orange-300">
                  {top3.studentName.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="mt-2 w-full rounded-2xl border border-orange-200 bg-gradient-to-b from-orange-50 to-stone-50 p-3 sm:p-4 text-center shadow-xs">
                <p className="truncate text-xs sm:text-sm font-bold text-stone-900">{top3.studentName}</p>
                <p className="mt-0.5 text-[10px] text-stone-500 font-medium">{top3.levelTitle}</p>
                <div className="mt-2 rounded-xl bg-white/80 py-1.5 px-2 border border-orange-200/60">
                  <p className="text-xs sm:text-sm font-black text-orange-700">{getMetricValue(top3).val}</p>
                  <p className="text-[9px] text-stone-400 uppercase">{getMetricValue(top3).unit}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Current User Standing Card */}
      {currentUserEntry && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 p-4 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-base font-black shadow-inner">
                #{userRankIndex + 1}
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-100">
                  Vị trí của bạn
                </span>
                <h4 className="text-base font-black">{currentUser.displayName || 'Bạn'}</h4>
                <p className="text-xs text-orange-100">
                  Danh hiệu: <strong className="text-yellow-200">{currentUserEntry.levelTitle}</strong> (Cấp {currentUserEntry.levelNumber})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 self-end sm:self-center">
              <div className="text-right">
                <p className="text-lg font-black text-white">{getMetricValue(currentUserEntry).val}</p>
                <p className="text-[11px] text-orange-100">{getMetricValue(currentUserEntry).unit}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Leaderboard List */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-stone-900 mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Medal size={18} className="text-orange-600" />
            Bảng Xếp Hạng Toàn Bộ Học Viên ({displayList.length})
          </span>
          <span className="text-xs text-stone-400 font-normal">Xếp hạng theo thành tích thực tế</span>
        </h3>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
          </div>
        ) : displayList.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center text-stone-400 text-sm">
            <Trophy size={32} className="mb-2 text-stone-300" />
            Chưa có dữ liệu cho bộ lọc này. Hãy chơi game hoặc thêm từ vựng để xuất hiện trên bảng vàng!
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayList.map((entry, idx) => {
              const isCurrentUser = entry.studentId === currentUser.id;
              const metricInfo = getMetricValue(entry);

              return (
                <div
                  key={entry.studentId}
                  className={`flex items-center justify-between rounded-2xl border p-4 transition-all ${
                    isCurrentUser
                      ? 'border-orange-400 bg-orange-50/70 shadow-sm ring-1 ring-orange-300'
                      : idx === 0
                      ? 'border-amber-300 bg-gradient-to-r from-amber-50/90 to-yellow-50/40'
                      : idx === 1
                      ? 'border-slate-200 bg-slate-50/70'
                      : idx === 2
                      ? 'border-orange-200 bg-orange-50/40'
                      : 'border-stone-100 bg-white hover:bg-stone-50'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                        idx === 0
                          ? 'bg-amber-400 text-white shadow-xs'
                          : idx === 1
                          ? 'bg-slate-400 text-white'
                          : idx === 2
                          ? 'bg-orange-400 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`truncate text-sm font-bold ${isCurrentUser ? 'text-orange-950 font-black' : 'text-stone-900'}`}>
                          {entry.studentName}
                        </p>
                        {isCurrentUser && (
                          <span className="rounded-full bg-orange-600 px-2 py-0.2 text-[10px] font-bold text-white">
                            Bạn
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        <span className="font-medium text-amber-700">{entry.levelTitle}</span>
                        <span>•</span>
                        <span>{entry.vocabCount} từ vựng</span>
                        <span>•</span>
                        <span>{entry.gamesPlayed} ván game</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-base font-black text-orange-600">{metricInfo.val}</p>
                    <p className="text-[11px] text-stone-500 font-medium">{metricInfo.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
