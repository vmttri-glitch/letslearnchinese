import { Word, User } from '../types';
import { GameRecord, GameType, HSKLevelKey } from './hskService';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond';
export type BadgeCategory = 'vocab' | 'games' | 'special';

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: BadgeCategory;
  tier: BadgeTier;
  icon: string;
  targetCount: number;
  xpReward: number;
}

export interface UserBadgeProgress extends BadgeDefinition {
  currentCount: number;
  isUnlocked: boolean;
  unlockedAt?: string;
  progressPercent: number;
}

export interface UserLevelInfo {
  level: number;
  title: string;
  currentXP: number;
  minXP: number;
  nextLevelXP: number;
  progressPercent: number;
  badgeCount: number;
  totalBadges: number;
  totalVocab: number;
  totalGames: number;
  totalScore: number;
  maxStreak: number;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // --- VOCABULARY COUNT BADGES ---
  {
    id: 'vocab_10',
    title: 'Tân Thủ Khởi Đầu',
    description: 'Học và lưu trữ 10 từ vựng đầu tiên trong sổ từ.',
    category: 'vocab',
    tier: 'bronze',
    icon: '🌱',
    targetCount: 10,
    xpReward: 50
  },
  {
    id: 'vocab_30',
    title: 'Chăm Chỉ Tích Lũy',
    description: 'Tích lũy đạt 30 từ vựng tiếng Trung.',
    category: 'vocab',
    tier: 'bronze',
    icon: '📚',
    targetCount: 30,
    xpReward: 100
  },
  {
    id: 'vocab_50',
    title: 'Nhà Thu Thập Từ',
    description: 'Đạt mốc 50 từ vựng trong kho học tập.',
    category: 'vocab',
    tier: 'silver',
    icon: '🗂️',
    targetCount: 50,
    xpReward: 200
  },
  {
    id: 'vocab_100',
    title: 'Bách Khoa Từ Vựng',
    description: 'Nắm vững 100 từ vựng tiếng Trung đa dạng.',
    category: 'vocab',
    tier: 'silver',
    icon: '📖',
    targetCount: 100,
    xpReward: 350
  },
  {
    id: 'vocab_200',
    title: 'Đại Sư Hán Tự',
    description: 'Chinh phục 200 từ vựng cho kỳ thi HSK.',
    category: 'vocab',
    tier: 'gold',
    icon: '📜',
    targetCount: 200,
    xpReward: 600
  },
  {
    id: 'vocab_500',
    title: 'Kho Báu Ngôn Ngữ',
    description: 'Làm chủ hơn 500 từ vựng tiếng Trung đỉnh cao.',
    category: 'vocab',
    tier: 'diamond',
    icon: '👑',
    targetCount: 500,
    xpReward: 1200
  },

  // --- GAME MASTERY BADGES ---
  {
    id: 'game_first_win',
    title: 'Chiến Thắng Đầu Tiên',
    description: 'Hoàn thành ván trò chơi từ vựng đầu tiên.',
    category: 'games',
    tier: 'bronze',
    icon: '🎯',
    targetCount: 1,
    xpReward: 50
  },
  {
    id: 'game_veteran_10',
    title: 'Chiến Binh Luyện Tập',
    description: 'Hoàn thành tổng cộng 10 ván trò chơi từ vựng.',
    category: 'games',
    tier: 'silver',
    icon: '🎖️',
    targetCount: 10,
    xpReward: 250
  },
  {
    id: 'game_legend_30',
    title: 'Huyền Thoại Game Từ',
    description: 'Hoàn thành xuất sắc 30 ván trò chơi từ vựng.',
    category: 'games',
    tier: 'gold',
    icon: '🏆',
    targetCount: 30,
    xpReward: 700
  },
  {
    id: 'streak_5',
    title: 'Chuỗi Bất Bại 5+',
    description: 'Đạt chuỗi trả lời đúng 5 câu liên tiếp trong một ván.',
    category: 'games',
    tier: 'bronze',
    icon: '🔥',
    targetCount: 5,
    xpReward: 100
  },
  {
    id: 'streak_10',
    title: 'Bậc Thầy Chuỗi Combo 10+',
    description: 'Đạt chuỗi trả lời đúng 10 câu liên tiếp không sai.',
    category: 'games',
    tier: 'gold',
    icon: '💥',
    targetCount: 10,
    xpReward: 400
  },
  {
    id: 'high_score_500',
    title: 'Kỷ Lục Điểm Cao 500+',
    description: 'Ghi được từ 500 điểm trở lên trong một ván trò chơi.',
    category: 'games',
    tier: 'gold',
    icon: '⚡',
    targetCount: 500,
    xpReward: 300
  },
  {
    id: 'perfect_accuracy',
    title: 'Bách Phát Bách Trúng',
    description: 'Đạt độ chính xác tuyệt đối 100% trong một ván trò chơi (từ 10 từ).',
    category: 'games',
    tier: 'silver',
    icon: '🌟',
    targetCount: 1,
    xpReward: 200
  },
  {
    id: 'speed_quiz_ace',
    title: 'Tia Chớp Phản Xạ',
    description: 'Hoàn thành 3 ván Trắc nghiệm tốc độ (Speed Quiz).',
    category: 'games',
    tier: 'silver',
    icon: '⚡',
    targetCount: 3,
    xpReward: 180
  },
  {
    id: 'scramble_master',
    title: 'Kỳ Thủ Ghép Chữ',
    description: 'Hoàn thành 3 ván trò chơi Ghép chữ Hán tự.',
    category: 'games',
    tier: 'silver',
    icon: '🧩',
    targetCount: 3,
    xpReward: 180
  },
  {
    id: 'picture_expert',
    title: 'Mắt Thần Đoán Ảnh',
    description: 'Hoàn thành 3 ván trò chơi Nối từ và Ảnh minh họa.',
    category: 'games',
    tier: 'silver',
    icon: '🖼️',
    targetCount: 3,
    xpReward: 180
  },

  // --- SPECIAL & DIVERSITY BADGES ---
  {
    id: 'all_rounder',
    title: 'Học Viên Đa Năng',
    description: 'Đã trải nghiệm ít nhất 4 thể loại trò chơi khác nhau.',
    category: 'special',
    tier: 'gold',
    icon: '💎',
    targetCount: 4,
    xpReward: 500
  },
  {
    id: 'hsk_explorer',
    title: 'Thám Hiểm HSK',
    description: 'Thử thách trò chơi ở ít nhất 3 cấp độ HSK khác nhau.',
    category: 'special',
    tier: 'gold',
    icon: '🚀',
    targetCount: 3,
    xpReward: 400
  }
];

const LEVEL_TIERS: Array<{ level: number; title: string; minXP: number; maxXP: number }> = [
  { level: 1, title: 'Tân Thủ Nhập Môn', minXP: 0, maxXP: 100 },
  { level: 2, title: 'Đồng Môn Sơ Cấp', minXP: 100, maxXP: 250 },
  { level: 3, title: 'Học Giả Chăm Chỉ', minXP: 250, maxXP: 500 },
  { level: 4, title: 'Trí Thức Triển Vọng', minXP: 500, maxXP: 900 },
  { level: 5, title: 'Cao Thủ Luyện Từ', minXP: 900, maxXP: 1500 },
  { level: 6, title: 'Bậc Thầy Phản Xạ', minXP: 1500, maxXP: 2300 },
  { level: 7, title: 'Tinh Anh Hán Ngữ', minXP: 2300, maxXP: 3300 },
  { level: 8, title: 'Đại Sư Khẩu Ngữ', minXP: 3300, maxXP: 4500 },
  { level: 9, title: 'Tông Sư HSK', minXP: 4500, maxXP: 6000 },
  { level: 10, title: 'Huyền Thoại Hoa Ngữ', minXP: 6000, maxXP: 100000 }
];

/**
 * Calculate all badge progress for a student based on word list and game records
 */
export function calculateUserBadges(
  userWords: Word[],
  gameRecords: GameRecord[]
): { badges: UserBadgeProgress[]; levelInfo: UserLevelInfo } {
  const vocabCount = userWords.length;
  const gamesCount = gameRecords.length;
  const totalScore = gameRecords.reduce((sum, r) => sum + (r.score || 0), 0);
  const maxStreak = gameRecords.reduce((max, r) => {
    // In record we might have maxStreak or we estimate from accuracy
    return Math.max(max, (r as any).maxStreak || 0);
  }, 0);

  // Distinct game types played
  const playedGameTypes = new Set(gameRecords.map(r => r.gameType));
  // Distinct levels played
  const playedLevels = new Set(gameRecords.map(r => r.level));

  // Count by game types
  const speedCount = gameRecords.filter(r => r.gameType === 'speed_quiz').length;
  const scrambleCount = gameRecords.filter(r => r.gameType === 'scramble').length;
  const pictureCount = gameRecords.filter(r => r.gameType === 'picture_match').length;

  // Max score in a single game
  const maxSingleScore = gameRecords.reduce((max, r) => Math.max(max, r.score || 0), 0);
  // Perfect games (100% accuracy with >= 10 words)
  const perfectGamesCount = gameRecords.filter(r => (r.accuracy >= 100 || (r.correctWords === r.totalWords && r.totalWords >= 10))).length;

  const badges: UserBadgeProgress[] = BADGE_DEFINITIONS.map(def => {
    let current = 0;

    switch (def.id) {
      case 'vocab_10':
      case 'vocab_30':
      case 'vocab_50':
      case 'vocab_100':
      case 'vocab_200':
      case 'vocab_500':
        current = vocabCount;
        break;
      case 'game_first_win':
      case 'game_veteran_10':
      case 'game_legend_30':
        current = gamesCount;
        break;
      case 'streak_5':
      case 'streak_10':
        current = maxStreak;
        break;
      case 'high_score_500':
        current = maxSingleScore;
        break;
      case 'perfect_accuracy':
        current = perfectGamesCount;
        break;
      case 'speed_quiz_ace':
        current = speedCount;
        break;
      case 'scramble_master':
        current = scrambleCount;
        break;
      case 'picture_expert':
        current = pictureCount;
        break;
      case 'all_rounder':
        current = playedGameTypes.size;
        break;
      case 'hsk_explorer':
        current = playedLevels.size;
        break;
      default:
        current = 0;
    }

    const isUnlocked = current >= def.targetCount;
    const progressPercent = Math.min(100, Math.round((current / def.targetCount) * 100));

    return {
      ...def,
      currentCount: current,
      isUnlocked,
      progressPercent
    };
  });

  // Calculate Total XP
  // Base XP: game scores + (words * 20) + (games * 15) + (unlocked badge rewards)
  const unlockedBadgesXP = badges.filter(b => b.isUnlocked).reduce((sum, b) => sum + b.xpReward, 0);
  const totalXP = totalScore + (vocabCount * 20) + (gamesCount * 15) + unlockedBadgesXP;

  // Determine user level
  let currentTier = LEVEL_TIERS[0];
  for (const tier of LEVEL_TIERS) {
    if (totalXP >= tier.minXP) {
      currentTier = tier;
    } else {
      break;
    }
  }

  const range = currentTier.maxXP - currentTier.minXP;
  const earnedInRange = totalXP - currentTier.minXP;
  const levelProgressPercent = Math.min(100, Math.max(0, Math.round((earnedInRange / range) * 100)));

  const levelInfo: UserLevelInfo = {
    level: currentTier.level,
    title: currentTier.title,
    currentXP: totalXP,
    minXP: currentTier.minXP,
    nextLevelXP: currentTier.maxXP,
    progressPercent: levelProgressPercent,
    badgeCount: badges.filter(b => b.isUnlocked).length,
    totalBadges: badges.length,
    totalVocab: vocabCount,
    totalGames: gamesCount,
    totalScore,
    maxStreak
  };

  return { badges, levelInfo };
}

export interface LeaderboardEntry {
  studentId: string;
  studentName: string;
  totalScore: number;
  gamesPlayed: number;
  vocabCount: number;
  highestScore: number;
  averageAccuracy: number;
  maxStreak: number;
  levelTitle: string;
  levelNumber: number;
  badgeCount: number;
  lastPlayedAt: string;
}

/**
 * Aggregates all game records and vocab lists to produce comprehensive leaderboard
 */
export function buildLeaderboards(
  records: GameRecord[],
  wordsByUser: Record<string, number>,
  userMap: Record<string, { displayName?: string; photoURL?: string }> = {}
): LeaderboardEntry[] {
  const aggregated: Record<string, {
    studentId: string;
    studentName: string;
    scores: number[];
    accuracies: number[];
    streaks: number[];
    lastPlayedAt: string;
  }> = {};

  records.forEach(r => {
    if (!aggregated[r.studentId]) {
      aggregated[r.studentId] = {
        studentId: r.studentId,
        studentName: userMap[r.studentId]?.displayName || r.studentName || 'Học viên',
        scores: [],
        accuracies: [],
        streaks: [],
        lastPlayedAt: r.playedAt
      };
    }
    aggregated[r.studentId].scores.push(r.score || 0);
    aggregated[r.studentId].accuracies.push(r.accuracy || 0);
    if ((r as any).maxStreak) {
      aggregated[r.studentId].streaks.push((r as any).maxStreak);
    }
    if (new Date(r.playedAt).getTime() > new Date(aggregated[r.studentId].lastPlayedAt).getTime()) {
      aggregated[r.studentId].lastPlayedAt = r.playedAt;
    }
  });

  // Also include users who added words even if they haven't played a game yet
  Object.keys(wordsByUser).forEach(uid => {
    if (!aggregated[uid]) {
      aggregated[uid] = {
        studentId: uid,
        studentName: userMap[uid]?.displayName || 'Học viên',
        scores: [0],
        accuracies: [0],
        streaks: [0],
        lastPlayedAt: new Date().toISOString()
      };
    }
  });

  const list: LeaderboardEntry[] = Object.values(aggregated).map(item => {
    const totalScore = item.scores.reduce((a, b) => a + b, 0);
    const highestScore = item.scores.length > 0 ? Math.max(...item.scores) : 0;
    const avgAcc = item.accuracies.length > 0 ? Math.round(item.accuracies.reduce((a, b) => a + b, 0) / item.accuracies.length) : 0;
    const maxStr = item.streaks.length > 0 ? Math.max(...item.streaks) : 0;
    const vocabCount = wordsByUser[item.studentId] || 0;
    const gamesCount = item.scores.filter(s => s > 0).length || (item.scores.length > 0 && totalScore > 0 ? item.scores.length : 0);

    const xp = totalScore + (vocabCount * 20) + (gamesCount * 15);
    let level = LEVEL_TIERS[0];
    for (const tier of LEVEL_TIERS) {
      if (xp >= tier.minXP) level = tier;
      else break;
    }

    return {
      studentId: item.studentId,
      studentName: item.studentName,
      totalScore,
      gamesPlayed: gamesCount,
      vocabCount,
      highestScore,
      averageAccuracy: avgAcc,
      maxStreak: maxStr,
      levelTitle: level.title,
      levelNumber: level.level,
      badgeCount: Math.min(18, Math.floor(xp / 250)),
      lastPlayedAt: item.lastPlayedAt
    };
  });

  return list;
}
