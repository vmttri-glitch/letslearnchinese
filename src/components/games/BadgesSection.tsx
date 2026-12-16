import { useState } from 'react';
import {
  BadgeDefinition,
  UserBadgeProgress,
  UserLevelInfo,
  BadgeCategory
} from '../../data/badgeService';
import {
  Award,
  Sparkles,
  Trophy,
  Flame,
  BookOpen,
  Gamepad2,
  Lock,
  CheckCircle2,
  Zap,
  Star,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { playSound } from '../../data/hskService';

interface BadgesSectionProps {
  levelInfo: UserLevelInfo;
  badges: UserBadgeProgress[];
  onGoToGames?: () => void;
  onGoToVocab?: () => void;
}

export default function BadgesSection({
  levelInfo,
  badges,
  onGoToGames,
  onGoToVocab
}: BadgesSectionProps) {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'unlocked' | 'vocab' | 'games' | 'special'>('all');
  const [selectedBadge, setSelectedBadge] = useState<UserBadgeProgress | null>(null);

  const filteredBadges = badges.filter(badge => {
    if (selectedFilter === 'unlocked') return badge.isUnlocked;
    if (selectedFilter === 'vocab') return badge.category === 'vocab';
    if (selectedFilter === 'games') return badge.category === 'games';
    if (selectedFilter === 'special') return badge.category === 'special';
    return true;
  });

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'diamond':
        return {
          border: 'border-cyan-400',
          bg: 'bg-gradient-to-br from-cyan-50 via-sky-50 to-blue-50',
          glow: 'shadow-cyan-200/50 shadow-lg ring-1 ring-cyan-300',
          tag: 'bg-cyan-100 text-cyan-800 border-cyan-300',
          label: 'Kim Cương 💎'
        };
      case 'gold':
        return {
          border: 'border-amber-400',
          bg: 'bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50',
          glow: 'shadow-amber-200/60 shadow-lg ring-1 ring-amber-300',
          tag: 'bg-amber-100 text-amber-800 border-amber-300',
          label: 'Vàng 🥇'
        };
      case 'silver':
        return {
          border: 'border-slate-300',
          bg: 'bg-gradient-to-br from-slate-50 via-stone-50 to-zinc-50',
          glow: 'shadow-slate-200/50 shadow-md',
          tag: 'bg-slate-100 text-slate-700 border-slate-300',
          label: 'Bạc 🥈'
        };
      case 'bronze':
      default:
        return {
          border: 'border-orange-300',
          bg: 'bg-gradient-to-br from-orange-50/60 via-amber-50/40 to-stone-50',
          glow: 'shadow-orange-100/50 shadow-xs',
          tag: 'bg-orange-100 text-orange-800 border-orange-200',
          label: 'Đồng 🥉'
        };
    }
  };

  const handleBadgeClick = (badge: UserBadgeProgress) => {
    playSound('click');
    setSelectedBadge(badge);
  };

  return (
    <div className="space-y-6">
      {/* Level & XP Overview Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-stone-800 to-orange-950 p-6 md:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-orange-500/20 blur-3xl"></div>
        <div className="absolute -left-12 -bottom-12 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Level Info */}
          <div className="flex items-center gap-5">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 p-1 shadow-lg ring-4 ring-orange-400/30">
              <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-stone-900/90 text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">CẤP ĐỘ</span>
                <span className="text-2xl font-black text-white">{levelInfo.level}</span>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/30 px-3 py-0.5 text-xs font-bold text-orange-300 border border-orange-400/30 backdrop-blur-sm">
                <Star size={13} className="text-yellow-300 fill-yellow-300" />
                <span>Danh hiệu: {levelInfo.title}</span>
              </div>
              <h2 className="mt-1.5 text-2xl font-black text-white md:text-3xl">
                {levelInfo.currentXP.toLocaleString()} <span className="text-sm font-semibold text-orange-300">XP Kinh Nghiệm</span>
              </h2>
              <p className="text-xs text-stone-300">
                Cần thêm <strong className="text-amber-300">{(levelInfo.nextLevelXP - levelInfo.currentXP).toLocaleString()} XP</strong> để đạt Cấp {levelInfo.level + 1}
              </p>
            </div>
          </div>

          {/* Quick Badges Count */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur-md border border-white/10">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Award size={28} />
            </div>
            <div>
              <span className="text-xs text-stone-300 font-medium">Huy hiệu đã đạt</span>
              <p className="text-xl font-black text-white">
                <span className="text-amber-300">{levelInfo.badgeCount}</span> / {levelInfo.totalBadges}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar to Next Level */}
        <div className="relative z-10 mt-6 pt-4 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-300 mb-1.5">
            <span>Tiến độ Cấp {levelInfo.level}</span>
            <span>{levelInfo.progressPercent}%</span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-stone-800 p-0.5 border border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-700 shadow-xs"
              style={{ width: `${Math.max(5, levelInfo.progressPercent)}%` }}
            />
          </div>
        </div>

        {/* 4 Quick Stat Pills */}
        <div className="relative z-10 mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-white/5 p-3 border border-white/5">
            <span className="text-[11px] text-stone-400 flex items-center gap-1.5">
              <BookOpen size={13} className="text-orange-400" /> Sổ từ vựng
            </span>
            <p className="mt-0.5 text-lg font-bold text-white">{levelInfo.totalVocab} từ</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3 border border-white/5">
            <span className="text-[11px] text-stone-400 flex items-center gap-1.5">
              <Gamepad2 size={13} className="text-blue-400" /> Ván game đã chơi
            </span>
            <p className="mt-0.5 text-lg font-bold text-white">{levelInfo.totalGames} ván</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3 border border-white/5">
            <span className="text-[11px] text-stone-400 flex items-center gap-1.5">
              <Trophy size={13} className="text-yellow-400" /> Tổng điểm game
            </span>
            <p className="mt-0.5 text-lg font-bold text-white">{levelInfo.totalScore.toLocaleString()} đ</p>
          </div>
          <div className="rounded-xl bg-white/5 p-3 border border-white/5">
            <span className="text-[11px] text-stone-400 flex items-center gap-1.5">
              <Flame size={13} className="text-rose-400" /> Chuỗi đúng max
            </span>
            <p className="mt-0.5 text-lg font-bold text-white">{levelInfo.maxStreak} câu</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'Tất Cả', count: badges.length },
            { id: 'unlocked', label: 'Đã Mở Khóa ✨', count: levelInfo.badgeCount },
            { id: 'vocab', label: 'Học Từ Vựng 📚', count: badges.filter(b => b.category === 'vocab').length },
            { id: 'games', label: 'Chiến Tích Game 🎮', count: badges.filter(b => b.category === 'games').length },
            { id: 'special', label: 'Đặc Biệt 💎', count: badges.filter(b => b.category === 'special').length }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedFilter(tab.id as any)}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                selectedFilter === tab.id
                  ? 'bg-orange-600 text-white shadow-sm scale-102'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50 hover:text-stone-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                selectedFilter === tab.id ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <span className="text-xs text-stone-500">
          Nhấp vào huy hiệu để xem chi tiết & phần thưởng XP
        </span>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBadges.map(badge => {
          const tier = getTierColor(badge.tier);

          return (
            <div
              key={badge.id}
              onClick={() => handleBadgeClick(badge)}
              className={`group relative cursor-pointer rounded-2xl border-2 p-5 transition-all duration-200 ${
                badge.isUnlocked
                  ? `${tier.border} ${tier.bg} ${tier.glow} hover:scale-102`
                  : 'border-stone-200 bg-stone-50/70 opacity-75 hover:opacity-100 hover:border-stone-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-inner transition-transform group-hover:scale-110 ${
                      badge.isUnlocked ? 'bg-white shadow-sm ring-2 ring-white/80' : 'bg-stone-200/80 grayscale'
                    }`}
                  >
                    {badge.icon}
                  </div>
                  <div>
                    <h3 className={`text-base font-black ${badge.isUnlocked ? 'text-stone-900' : 'text-stone-700'}`}>
                      {badge.title}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${tier.tag}`}>
                        {tier.label}
                      </span>
                      <span className="text-[11px] font-bold text-amber-600">
                        +{badge.xpReward} XP
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {badge.isUnlocked ? (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                      <CheckCircle2 size={16} />
                    </div>
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-300 text-stone-600">
                      <Lock size={14} />
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-3 text-xs text-stone-600 line-clamp-2">
                {badge.description}
              </p>

              {/* Progress Indicator */}
              <div className="mt-3 pt-3 border-t border-stone-200/60">
                <div className="flex items-center justify-between text-[11px] font-semibold text-stone-500 mb-1">
                  <span>Tiến độ</span>
                  <span className={badge.isUnlocked ? 'text-emerald-700 font-bold' : 'text-stone-700'}>
                    {badge.currentCount} / {badge.targetCount}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.isUnlocked
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : 'bg-orange-500'
                    }`}
                    style={{ width: `${badge.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl animate-in zoom-in-95">
            <div className="text-center">
              <div
                className={`mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-3xl text-4xl shadow-md ${
                  selectedBadge.isUnlocked
                    ? getTierColor(selectedBadge.tier).bg + ' ring-4 ring-amber-300/50'
                    : 'bg-stone-100 grayscale'
                }`}
              >
                {selectedBadge.icon}
              </div>

              <div className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider mb-1 border">
                {getTierColor(selectedBadge.tier).label} • {selectedBadge.category === 'vocab' ? 'Từ vựng' : selectedBadge.category === 'games' ? 'Trò chơi' : 'Đặc biệt'}
              </div>

              <h3 className="text-xl font-black text-stone-900">{selectedBadge.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{selectedBadge.description}</p>

              <div className="mt-4 rounded-2xl bg-stone-50 p-4 border border-stone-200">
                <div className="flex items-center justify-between text-xs font-bold text-stone-700 mb-2">
                  <span>Trạng thái</span>
                  <span className={selectedBadge.isUnlocked ? 'text-emerald-600' : 'text-orange-600'}>
                    {selectedBadge.isUnlocked ? '✨ Đã mở khóa thành công!' : `Đang thực hiện: ${selectedBadge.currentCount} / ${selectedBadge.targetCount}`}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      selectedBadge.isUnlocked ? 'bg-emerald-500' : 'bg-orange-500'
                    }`}
                    style={{ width: `${selectedBadge.progressPercent}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                  <span>Phần thưởng kinh nghiệm:</span>
                  <strong className="text-amber-600 font-black">+{selectedBadge.xpReward} XP</strong>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedBadge(null)}
                className="w-full rounded-xl bg-stone-800 py-3 text-sm font-bold text-white shadow-md hover:bg-stone-900 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
