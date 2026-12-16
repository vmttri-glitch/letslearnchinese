import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Word } from '../types';
import {
  HSKWord,
  HSKLevelKey,
  GameType,
  HSK_LEVEL_INFO,
  GAME_TYPE_INFO,
  getWordsByLevel,
  getPictureWords,
  shuffleArray,
  speakChinese,
  playSound,
  GameRecord
} from '../data/hskService';
import {
  calculateUserBadges,
  buildLeaderboards,
  UserBadgeProgress,
  UserLevelInfo,
  LeaderboardEntry
} from '../data/badgeService';
import ScrambleGame from './games/ScrambleGame';
import FillBlankGame from './games/FillBlankGame';
import MatchingGame from './games/MatchingGame';
import PictureMatchGame from './games/PictureMatchGame';
import SpeedQuizGame from './games/SpeedQuizGame';
import WordSelectorModal from './games/WordSelectorModal';
import GameResultsModal from './games/GameResultsModal';
import BadgesSection from './games/BadgesSection';
import LeaderboardSection from './games/LeaderboardSection';
import {
  Gamepad2,
  Sparkles,
  Trophy,
  Sliders,
  ListFilter,
  Layers,
  Flame,
  Volume2,
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  BookOpen,
  Award,
  Star,
  ChevronRight
} from 'lucide-react';

interface VocabularyGamesTabProps {
  user: User;
}

export default function VocabularyGamesTab({ user }: VocabularyGamesTabProps) {
  // Game Configuration State
  const [selectedLevel, setSelectedLevel] = useState<HSKLevelKey>('HSK1');
  const [selectedGameType, setSelectedGameType] = useState<GameType>('scramble');
  const [wordCountOption, setWordCountOption] = useState<number>(10);
  const [customSelectedWords, setCustomSelectedWords] = useState<HSKWord[]>([]);
  const [isWordSelectorOpen, setIsWordSelectorOpen] = useState(false);

  // User custom words from Firebase
  const [myVocabWords, setMyVocabWords] = useState<HSKWord[]>([]);
  const [rawUserWords, setRawUserWords] = useState<Word[]>([]);
  const [loadingCustomWords, setLoadingCustomWords] = useState(false);

  // Game Engine State
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'completed'>('lobby');
  const [activeWords, setActiveWords] = useState<HSKWord[]>([]);
  const [allLevelWords, setAllLevelWords] = useState<HSKWord[]>([]);
  
  // Results State
  const [gameResults, setGameResults] = useState<{
    score: number;
    totalWords: number;
    correctCount: number;
    timeSpentSeconds: number;
    maxStreak: number;
    practicedWords: Array<{ word: HSKWord; isCorrect: boolean }>;
  } | null>(null);
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<UserBadgeProgress[]>([]);

  // Navigation Sub-tabs: 'play' | 'leaderboard' | 'badges' | 'history'
  const [activeSubTab, setActiveSubTab] = useState<'play' | 'leaderboard' | 'badges' | 'history'>('play');
  
  // Records & Leaderboard Data
  const [allGameRecords, setAllGameRecords] = useState<GameRecord[]>([]);
  const [userHistory, setUserHistory] = useState<GameRecord[]>([]);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);

  // Badge and Level state for current user
  const [userBadges, setUserBadges] = useState<UserBadgeProgress[]>([]);
  const [userLevelInfo, setUserLevelInfo] = useState<UserLevelInfo | null>(null);

  // Fetch custom vocabulary from Firebase for "Từ vựng của tôi"
  useEffect(() => {
    const fetchUserWords = async () => {
      setLoadingCustomWords(true);
      try {
        const wordsRef = collection(db, 'words');
        let q;
        if (user.role === 'teacher') {
          q = query(wordsRef, limit(200));
        } else {
          q = query(wordsRef, where('userId', '==', user.id));
        }
        const snap = await getDocs(q);
        const rawWords: Word[] = snap.docs.map(docSnap => ({ id: docSnap.id, ...(docSnap.data() as any) }));
        setRawUserWords(rawWords);

        const list: HSKWord[] = snap.docs.map((docSnap, idx) => {
          const d = docSnap.data() as Word;
          return {
            id: docSnap.id,
            stt: idx + 1,
            word: d.word,
            pinyin: d.pinyin,
            meaning: d.meaning,
            exampleZh: d.example,
            exampleVi: d.teacherExample || '',
            level: 'CUSTOM'
          };
        });
        setMyVocabWords(list);
      } catch (e) {
        console.error('Error fetching custom words:', e);
      } finally {
        setLoadingCustomWords(false);
      }
    };

    fetchUserWords();
  }, [user]);

  // Load level words when level changes
  useEffect(() => {
    if (selectedLevel === 'CUSTOM') {
      setAllLevelWords(myVocabWords);
    } else {
      const words = selectedGameType === 'picture_match'
        ? getPictureWords(selectedLevel)
        : getWordsByLevel(selectedLevel);
      setAllLevelWords(words);
    }
    // Clear custom selected when changing level to avoid cross-level mismatches
    setCustomSelectedWords([]);
  }, [selectedLevel, selectedGameType, myVocabWords]);

  // Fetch all game records and build leaderboard
  const fetchGameStats = async () => {
    setLoadingStats(true);
    try {
      const recsRef = collection(db, 'game_records');
      
      // Fetch recent game records
      const allQ = query(recsRef, limit(100));
      const allSnap = await getDocs(allQ);
      const allRecs = allSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as GameRecord[];
      setAllGameRecords(allRecs);

      // User's own history
      const myRecs = allRecs.filter(r => r.studentId === user.id);
      myRecs.sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
      setUserHistory(myRecs);

      // Fetch words count by user to feed leaderboard
      const wordsRef = collection(db, 'words');
      const wordsSnap = await getDocs(wordsRef);
      const wordCountByUser: Record<string, number> = {};
      wordsSnap.docs.forEach(doc => {
        const d = doc.data() as Word;
        if (d.userId) {
          wordCountByUser[d.userId] = (wordCountByUser[d.userId] || 0) + 1;
        }
      });

      // Fetch user profiles for display names
      const usersRef = collection(db, 'users');
      const usersSnap = await getDocs(usersRef);
      const userMap: Record<string, { displayName?: string; photoURL?: string }> = {};
      usersSnap.docs.forEach(doc => {
        const u = doc.data() as User;
        userMap[doc.id] = { displayName: u.displayName, photoURL: u.photoURL };
      });

      const lb = buildLeaderboards(allRecs, wordCountByUser, userMap);
      setLeaderboardEntries(lb);

      // Calculate badges and level for current user
      const { badges, levelInfo } = calculateUserBadges(rawUserWords, myRecs);
      setUserBadges(badges);
      setUserLevelInfo(levelInfo);
    } catch (e) {
      console.error('Error fetching game records:', e);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchGameStats();
  }, [user.id, rawUserWords.length]);

  // Start game session
  const handleStartGame = () => {
    playSound('click');
    let pool: HSKWord[] = [];

    if (customSelectedWords.length > 0) {
      pool = [...customSelectedWords];
    } else {
      const available = selectedGameType === 'picture_match'
        ? (allLevelWords.length > 0 ? allLevelWords : getPictureWords(selectedLevel))
        : allLevelWords;

      if (available.length === 0) {
        alert('Chưa có từ vựng phù hợp cho danh mục này. Vui lòng chọn cấp độ khác hoặc thêm từ vào sổ từ vựng!');
        return;
      }
      pool = shuffleArray(available).slice(0, Math.min(wordCountOption, available.length));
    }

    if (pool.length === 0) {
      alert('Vui lòng chọn ít nhất 1 từ để bắt đầu chơi!');
      return;
    }

    setActiveWords(pool);
    setGameState('playing');
  };

  // Complete game session
  const handleGameComplete = async (results: {
    score: number;
    totalWords: number;
    correctCount: number;
    timeSpentSeconds: number;
    maxStreak: number;
    practicedWords: Array<{ word: HSKWord; isCorrect: boolean }>;
  }) => {
    // Check previous badges before adding this record
    const prevUnlockedIds = new Set(userBadges.filter(b => b.isUnlocked).map(b => b.id));

    const newRecord: GameRecord = {
      studentId: user.id,
      studentName: user.displayName || 'Học viên',
      gameType: selectedGameType,
      level: selectedLevel === 'CUSTOM' ? 'Sổ từ vựng' : selectedLevel,
      score: results.score,
      accuracy: results.totalWords > 0 ? Math.round((results.correctCount / results.totalWords) * 100) : 0,
      totalWords: results.totalWords,
      correctWords: results.correctCount,
      timeSpentSeconds: results.timeSpentSeconds,
      playedAt: new Date().toISOString()
    };
    (newRecord as any).maxStreak = results.maxStreak;

    // Check newly unlocked badges with this new game result
    const updatedHistory = [newRecord, ...userHistory];
    const { badges: updatedBadges, levelInfo: updatedLevelInfo } = calculateUserBadges(rawUserWords, updatedHistory);
    
    const newlyUnlocked = updatedBadges.filter(b => b.isUnlocked && !prevUnlockedIds.has(b.id));
    setNewlyUnlockedBadges(newlyUnlocked);

    if (newlyUnlocked.length > 0) {
      playSound('win');
    }

    setUserBadges(updatedBadges);
    setUserLevelInfo(updatedLevelInfo);
    setGameResults(results);
    setGameState('completed');

    // Save record to Firestore
    try {
      await addDoc(collection(db, 'game_records'), newRecord);
      // Refresh background stats
      fetchGameStats();
    } catch (e) {
      console.error('Error saving game record:', e);
    }
  };

  const handleRetryMistakes = () => {
    if (!gameResults) return;
    const mistakes = gameResults.practicedWords.filter(p => !p.isCorrect).map(p => p.word);
    if (mistakes.length === 0) return;

    setActiveWords(mistakes);
    setGameResults(null);
    setGameState('playing');
  };

  const handlePlayAgain = () => {
    setGameResults(null);
    handleStartGame();
  };

  const handleBackToLobby = () => {
    setGameState('lobby');
    setGameResults(null);
  };

  const currentGameInfo = GAME_TYPE_INFO[selectedGameType];
  const currentLevelInfo = HSK_LEVEL_INFO[selectedLevel] || HSK_LEVEL_INFO.HSK1;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-600 via-amber-600 to-rose-600 p-6 md:p-8 text-white shadow-lg">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -left-10 -bottom-10 h-48 w-48 rounded-full bg-black/10 blur-2xl"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
              <Gamepad2 size={15} />
              Trò Chơi Học Từ HSK 1-6
            </div>
            <h1 className="mt-2 text-2xl md:text-3xl font-black">
              Game Học Từ Vựng & Đua Top Hán Ngữ
            </h1>
            <p className="mt-1 text-sm text-orange-100 leading-relaxed">
              Vừa chơi vừa nhớ từ vựng siêu nhanh với hơn 5.000+ từ HSK1 – HSK6, bảng xếp hạng vinh danh và hệ thống huy hiệu tạo động lực học tập!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => { setActiveSubTab('play'); playSound('click'); }}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                activeSubTab === 'play'
                  ? 'bg-white text-orange-700 shadow-md scale-105'
                  : 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
              }`}
            >
              <Gamepad2 size={16} />
              Chơi Game
            </button>
            <button
              onClick={() => { setActiveSubTab('leaderboard'); playSound('click'); }}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                activeSubTab === 'leaderboard'
                  ? 'bg-white text-orange-700 shadow-md scale-105'
                  : 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
              }`}
            >
              <Trophy size={16} />
              Bảng Xếp Hạng
            </button>
            <button
              onClick={() => { setActiveSubTab('badges'); playSound('click'); }}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                activeSubTab === 'badges'
                  ? 'bg-white text-orange-700 shadow-md scale-105'
                  : 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
              }`}
            >
              <Award size={16} />
              Huy Hiệu & Cấp Độ
              {userLevelInfo && (
                <span className="ml-1 rounded-full bg-amber-400 text-stone-900 px-1.5 py-0.2 text-[10px] font-black">
                  Lv.{userLevelInfo.level}
                </span>
              )}
            </button>
            <button
              onClick={() => { setActiveSubTab('history'); playSound('click'); }}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                activeSubTab === 'history'
                  ? 'bg-white text-orange-700 shadow-md scale-105'
                  : 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
              }`}
            >
              <History size={16} />
              Lịch Sử
            </button>
          </div>
        </div>
      </div>

      {/* Main Views */}
      {activeSubTab === 'play' && (
        <>
          {gameState === 'lobby' && (
            <div className="space-y-6">
              {/* STEP 1: CHOOSE HSK LEVEL */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-xs font-black text-orange-700">
                      1
                    </span>
                    <h2 className="text-base font-bold text-stone-900">
                      Chọn Level từ học (Cấp độ HSK)
                    </h2>
                  </div>
                  <span className="text-xs text-stone-500">
                    Kho từ: <strong className="text-orange-600">{allLevelWords.length}</strong> từ
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
                  {(['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6', 'CUSTOM'] as HSKLevelKey[]).map(lvl => {
                    const info = HSK_LEVEL_INFO[lvl];
                    const isSelected = selectedLevel === lvl;
                    const count = lvl === 'CUSTOM' ? myVocabWords.length : info.count;

                    return (
                      <button
                        key={lvl}
                        onClick={() => setSelectedLevel(lvl)}
                        className={`flex flex-col items-center justify-center rounded-2xl border-2 p-3.5 text-center transition-all ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/80 shadow-md scale-102 ring-2 ring-orange-300/40'
                            : 'border-stone-200 bg-stone-50 hover:border-orange-300 hover:bg-orange-50/30 active:scale-95'
                        }`}
                      >
                        <span className={`text-base font-black ${isSelected ? 'text-orange-700' : 'text-stone-800'}`}>
                          {lvl === 'CUSTOM' ? 'Từ của tôi' : lvl}
                        </span>
                        <span className="mt-1 text-[11px] font-medium text-stone-500">
                          {count} từ
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Level Details & Word Selector Trigger */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-stone-50 p-4 border border-stone-200/70">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="text-orange-600 shrink-0" />
                    <span className="text-xs font-medium text-stone-700">
                      {currentLevelInfo.desc}
                    </span>
                  </div>

                  {/* Optional Word Selector button */}
                  <button
                    onClick={() => setIsWordSelectorOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white px-3.5 py-1.5 text-xs font-bold text-orange-700 shadow-xs hover:bg-orange-50 transition-colors"
                  >
                    <ListFilter size={14} />
                    {customSelectedWords.length > 0 ? (
                      <span>Đã chọn ({customSelectedWords.length} từ cụ thể)</span>
                    ) : (
                      <span>Tự chọn danh sách từ cụ thể (Optional)</span>
                    )}
                  </button>
                </div>
              </div>

              {/* STEP 2: CHOOSE GAME TYPE */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-xs font-black text-orange-700">
                      2
                    </span>
                    <h2 className="text-base font-bold text-stone-900">
                      Chọn Loại trò chơi
                    </h2>
                  </div>
                  <span className="text-xs text-stone-400">5 thể loại vui nhộn</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(['scramble', 'fill_blank', 'matching', 'picture_match', 'speed_quiz'] as GameType[]).map(type => {
                    const info = GAME_TYPE_INFO[type];
                    const isSelected = selectedGameType === type;

                    return (
                      <div
                        key={type}
                        onClick={() => setSelectedGameType(type)}
                        className={`group relative cursor-pointer rounded-2xl border-2 p-5 transition-all ${
                          isSelected
                            ? 'border-orange-500 bg-orange-50/70 shadow-md ring-2 ring-orange-300/40 scale-102'
                            : 'border-stone-200 bg-white hover:border-orange-300 hover:bg-stone-50/70'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <span className="text-3xl">{info.icon}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${info.tagColor}`}>
                            {info.tag}
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-bold text-stone-900 group-hover:text-orange-600 transition-colors">
                          {info.title}
                        </h3>
                        <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                          {info.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* STEP 3: WORD COUNT & START BUTTON */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-xs font-black text-orange-700">
                        3
                      </span>
                      <h2 className="text-base font-bold text-stone-900">
                        Số lượng từ mỗi lượt chơi
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-stone-500">
                      {customSelectedWords.length > 0
                        ? `Đang áp dụng ${customSelectedWords.length} từ bạn đã chọn riêng.`
                        : 'Chọn số lượng từ ngẫu nhiên để luyện tập:'}
                    </p>

                    {customSelectedWords.length === 0 && (
                      <div className="mt-3 flex items-center gap-2">
                        {[5, 10, 15, 20].map(cnt => (
                          <button
                            key={cnt}
                            onClick={() => setWordCountOption(cnt)}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                              wordCountOption === cnt
                                ? 'bg-orange-600 text-white shadow-sm'
                                : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            {cnt} từ
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      onClick={handleStartGame}
                      className="group flex w-full md:w-auto items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 px-8 py-4 text-base font-black text-white shadow-lg transition-all hover:from-orange-700 hover:to-amber-700 hover:scale-105 active:scale-95"
                    >
                      <Sparkles size={20} className="text-yellow-200 animate-spin" />
                      <span>BẮT ĐẦU CHƠI NGAY</span>
                      <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE GAMEPLAY SCREEN */}
          {gameState === 'playing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={handleBackToLobby}
                  className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 shadow-xs hover:bg-stone-50"
                >
                  ← Thoát trò chơi
                </button>
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  {currentGameInfo.title} • {selectedLevel}
                </span>
              </div>

              {selectedGameType === 'scramble' && (
                <ScrambleGame
                  words={activeWords}
                  onComplete={handleGameComplete}
                  onExit={handleBackToLobby}
                />
              )}

              {selectedGameType === 'fill_blank' && (
                <FillBlankGame
                  words={activeWords}
                  allWords={allLevelWords}
                  onComplete={handleGameComplete}
                  onExit={handleBackToLobby}
                />
              )}

              {selectedGameType === 'matching' && (
                <MatchingGame
                  words={activeWords}
                  onComplete={handleGameComplete}
                  onExit={handleBackToLobby}
                />
              )}

              {selectedGameType === 'picture_match' && (
                <PictureMatchGame
                  words={activeWords}
                  onComplete={handleGameComplete}
                  onExit={handleBackToLobby}
                />
              )}

              {selectedGameType === 'speed_quiz' && (
                <SpeedQuizGame
                  words={activeWords}
                  allWords={allLevelWords}
                  onComplete={handleGameComplete}
                  onExit={handleBackToLobby}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* LEADERBOARD VIEW */}
      {activeSubTab === 'leaderboard' && (
        <LeaderboardSection
          currentUser={user}
          leaderboardEntries={leaderboardEntries}
          rawRecords={allGameRecords}
          loading={loadingStats}
          onRefresh={fetchGameStats}
        />
      )}

      {/* BADGES & LEVEL VIEW */}
      {activeSubTab === 'badges' && userLevelInfo && (
        <BadgesSection
          levelInfo={userLevelInfo}
          badges={userBadges}
          onGoToGames={() => setActiveSubTab('play')}
        />
      )}

      {/* HISTORY VIEW */}
      {activeSubTab === 'history' && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-xs">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <History size={20} className="text-blue-500" />
                Lịch Sử Luyện Tập Của Bạn ({userHistory.length} ván)
              </h2>
              <p className="text-xs text-stone-500">Ghi nhận tiến độ và các ván chơi gần nhất</p>
            </div>
            <button
              onClick={fetchGameStats}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Làm mới
            </button>
          </div>

          {loadingStats ? (
            <div className="flex h-40 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
            </div>
          ) : userHistory.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center text-stone-400 text-sm">
              <Gamepad2 size={32} className="mb-2 text-stone-300" />
              Bạn chưa tham gia ván game nào. Hãy nhấn "Chơi Game" để bắt đầu!
            </div>
          ) : (
            <div className="space-y-2.5">
              {userHistory.map((rec, idx) => (
                <div
                  key={rec.id || idx}
                  className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-xs hover:border-orange-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-xl">
                      {GAME_TYPE_INFO[rec.gameType]?.icon || '🎮'}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {GAME_TYPE_INFO[rec.gameType]?.title || rec.gameType}
                      </p>
                      <p className="text-xs text-stone-500">
                        {rec.level} • {rec.correctWords}/{rec.totalWords} từ đúng • {rec.timeSpentSeconds}s
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-black text-orange-600">+{rec.score} đ</p>
                    <p className="text-[11px] text-emerald-600 font-semibold">{rec.accuracy}% đúng</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Word Selector Modal */}
      <WordSelectorModal
        isOpen={isWordSelectorOpen}
        onClose={() => setIsWordSelectorOpen(false)}
        availableWords={allLevelWords}
        selectedWords={customSelectedWords}
        onApplySelection={words => setCustomSelectedWords(words)}
        levelName={currentLevelInfo.name}
      />

      {/* Results Modal */}
      {gameResults && (
        <GameResultsModal
          isOpen={gameState === 'completed'}
          score={gameResults.score}
          totalWords={gameResults.totalWords}
          correctCount={gameResults.correctCount}
          timeSpentSeconds={gameResults.timeSpentSeconds}
          maxStreak={gameResults.maxStreak}
          practicedWords={gameResults.practicedWords}
          gameTitle={currentGameInfo.title}
          levelName={currentLevelInfo.name}
          unlockedBadges={newlyUnlockedBadges}
          onPlayAgain={handlePlayAgain}
          onRetryMistakes={handleRetryMistakes}
          onChooseNewGame={handleBackToLobby}
        />
      )}
    </div>
  );
}

