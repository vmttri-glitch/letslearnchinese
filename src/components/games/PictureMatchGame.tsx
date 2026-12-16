import { useState, useEffect } from 'react';
import { HSKWord, speakChinese, playSound, shuffleArray } from '../../data/hskService';
import { Volume2, CheckCircle2, Image as ImageIcon, Sparkles } from 'lucide-react';

interface PictureMatchGameProps {
  words: HSKWord[];
  onComplete: (results: {
    score: number;
    totalWords: number;
    correctCount: number;
    timeSpentSeconds: number;
    maxStreak: number;
    practicedWords: Array<{ word: HSKWord; isCorrect: boolean }>;
  }) => void;
  onExit: () => void;
}

interface PictureCardItem {
  id: string;
  word: string;
  emoji: string;
  meaning: string;
  isMatched: boolean;
  rawWord: HSKWord;
}

interface HanziCardItem {
  id: string;
  word: string;
  pinyin: string;
  isMatched: boolean;
  rawWord: HSKWord;
}

export default function PictureMatchGame({ words, onComplete, onExit }: PictureMatchGameProps) {
  const ROUND_SIZE = 4; // 4 visual cards per round for clear visual layout
  const totalRounds = Math.ceil(words.length / ROUND_SIZE);

  const [currentRound, setCurrentRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Array<{ word: HSKWord; isCorrect: boolean }>>([]);
  const [startTime] = useState(Date.now());

  const [pictureCards, setPictureCards] = useState<PictureCardItem[]>([]);
  const [hanziCards, setHanziCards] = useState<HanziCardItem[]>([]);
  
  const [selectedPicture, setSelectedPicture] = useState<PictureCardItem | null>(null);
  const [selectedHanzi, setSelectedHanzi] = useState<HanziCardItem | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [mismatchIds, setMismatchIds] = useState<string[]>([]);

  useEffect(() => {
    const roundWords = words.slice(currentRound * ROUND_SIZE, (currentRound + 1) * ROUND_SIZE);
    if (roundWords.length === 0) return;

    const pics: PictureCardItem[] = roundWords.map(w => ({
      id: `pic_${w.word}`,
      word: w.word,
      emoji: w.emoji || '✨',
      meaning: w.meaning,
      isMatched: false,
      rawWord: w
    }));

    const hanzis: HanziCardItem[] = roundWords.map(w => ({
      id: `hz_${w.word}`,
      word: w.word,
      pinyin: w.pinyin,
      isMatched: false,
      rawWord: w
    }));

    setPictureCards(shuffleArray(pics));
    setHanziCards(shuffleArray(hanzis));
    setSelectedPicture(null);
    setSelectedHanzi(null);
    setMismatchIds([]);
  }, [currentRound, words]);

  const handlePictureClick = (card: PictureCardItem) => {
    if (card.isMatched || isChecking) return;
    playSound('click');

    if (selectedPicture?.id === card.id) {
      setSelectedPicture(null);
    } else {
      setSelectedPicture(card);
      if (selectedHanzi) {
        checkMatch(card, selectedHanzi);
      }
    }
  };

  const handleHanziClick = (card: HanziCardItem) => {
    if (card.isMatched || isChecking) return;
    playSound('click');
    speakChinese(card.word);

    if (selectedHanzi?.id === card.id) {
      setSelectedHanzi(null);
    } else {
      setSelectedHanzi(card);
      if (selectedPicture) {
        checkMatch(selectedPicture, card);
      }
    }
  };

  const checkMatch = (pic: PictureCardItem, hz: HanziCardItem) => {
    setIsChecking(true);

    if (pic.word === hz.word) {
      playSound('correct');
      setPictureCards(prev => prev.map(p => p.id === pic.id ? { ...p, isMatched: true } : p));
      setHanziCards(prev => prev.map(h => h.id === hz.id ? { ...h, isMatched: true } : h));

      const streakBonus = streak * 20;
      setScore(s => s + 90 + streakBonus);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > maxStreak) setMaxStreak(nextStreak);
      setCorrectCount(c => c + 1);

      setPracticedWords(prev => [...prev, { word: hz.rawWord, isCorrect: true }]);

      setSelectedPicture(null);
      setSelectedHanzi(null);
      setIsChecking(false);

      const allMatched = pictureCards.filter(p => p.id !== pic.id).every(p => p.isMatched);
      if (allMatched) {
        setTimeout(() => {
          if (currentRound + 1 < totalRounds) {
            setCurrentRound(r => r + 1);
          } else {
            const timeSpent = Math.round((Date.now() - startTime) / 1000);
            playSound('win');
            onComplete({
              score: score + 120,
              totalWords: words.length,
              correctCount: correctCount + 1,
              timeSpentSeconds: timeSpent,
              maxStreak: Math.max(maxStreak, nextStreak),
              practicedWords: [...practicedWords, { word: hz.rawWord, isCorrect: true }]
            });
          }
        }, 600);
      }
    } else {
      playSound('wrong');
      setMismatchIds([pic.id, hz.id]);
      setStreak(0);

      setTimeout(() => {
        setSelectedPicture(null);
        setSelectedHanzi(null);
        setMismatchIds([]);
        setIsChecking(false);
      }, 700);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-100 font-bold text-pink-800 text-sm">
            {currentRound + 1}/{totalRounds}
          </span>
          <div>
            <p className="text-xs font-semibold text-stone-700">Trò chơi Nối từ & Ảnh minh họa</p>
            <p className="text-[11px] text-stone-400">Khám phá từ vựng qua hình ảnh trực quan</p>
          </div>
        </div>

        {/* Score & Streak */}
        <div className="flex items-center gap-3">
          {streak > 1 && (
            <span className="flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-1 text-xs font-bold text-pink-800 animate-pulse">
              🔥 {streak} Streak!
            </span>
          )}
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-stone-400">Điểm</span>
            <p className="text-base font-black text-pink-600">{score}</p>
          </div>
        </div>
      </div>

      {/* Main Board */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 md:p-8 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Picture Cards Grid */}
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-pink-700">
                <ImageIcon size={16} />
                Hình ảnh minh họa
              </span>
              <span className="text-xs text-stone-400">Chạm để chọn</span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {pictureCards.map(card => {
                const isSelected = selectedPicture?.id === card.id;
                const isMismatch = mismatchIds.includes(card.id);

                return (
                  <button
                    key={card.id}
                    onClick={() => handlePictureClick(card)}
                    disabled={card.isMatched || isChecking}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border-2 p-4 text-center transition-all ${
                      card.isMatched
                        ? 'border-emerald-200 bg-emerald-50 opacity-40 cursor-default scale-95'
                        : isMismatch
                        ? 'border-rose-400 bg-rose-50 text-rose-700 animate-shake'
                        : isSelected
                        ? 'border-pink-500 bg-pink-50/80 shadow-lg scale-105 ring-4 ring-pink-300/40'
                        : 'border-stone-200 bg-stone-50 hover:border-pink-300 hover:bg-pink-50/30 hover:scale-102 active:scale-95'
                    }`}
                  >
                    <span className="text-5xl md:text-6xl drop-shadow-sm transition-transform duration-200 hover:scale-110">
                      {card.emoji}
                    </span>
                    <span className="mt-2 text-xs font-semibold text-stone-700">
                      {card.meaning}
                    </span>

                    {card.isMatched && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-emerald-500/20 backdrop-blur-xs">
                        <CheckCircle2 size={32} className="text-emerald-600 bg-white rounded-full" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hanzi Cards Grid */}
          <div>
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-pink-700">
                Chữ Hán & Phiên âm
              </span>
              <span className="text-xs text-stone-400">Chạm để nối</span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {hanziCards.map(card => {
                const isSelected = selectedHanzi?.id === card.id;
                const isMismatch = mismatchIds.includes(card.id);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleHanziClick(card)}
                    disabled={card.isMatched || isChecking}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border-2 p-4 text-center transition-all min-h-[120px] ${
                      card.isMatched
                        ? 'border-emerald-200 bg-emerald-50 opacity-40 cursor-default scale-95'
                        : isMismatch
                        ? 'border-rose-400 bg-rose-50 text-rose-700 animate-shake'
                        : isSelected
                        ? 'border-pink-500 bg-pink-50/80 shadow-lg scale-105 ring-4 ring-pink-300/40'
                        : 'border-stone-200 bg-stone-50 hover:border-pink-300 hover:bg-pink-50/30 hover:scale-102 active:scale-95'
                    }`}
                  >
                    <span className="text-3xl md:text-4xl font-black text-stone-900">
                      {card.word}
                    </span>
                    <span className="mt-1 text-xs font-bold text-pink-600">
                      {card.pinyin}
                    </span>

                    {card.isMatched && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-emerald-500/20 backdrop-blur-xs">
                        <CheckCircle2 size={32} className="text-emerald-600 bg-white rounded-full" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
