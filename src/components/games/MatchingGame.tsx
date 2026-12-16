import { useState, useEffect } from 'react';
import { HSKWord, speakChinese, playSound, shuffleArray } from '../../data/hskService';
import { Volume2, CheckCircle2, Sparkles, Trophy } from 'lucide-react';

interface MatchingGameProps {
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

interface CardItem {
  id: string;
  wordId: string;
  type: 'hanzi' | 'meaning';
  content: string;
  subContent?: string;
  isMatched: boolean;
  rawWord: HSKWord;
}

export default function MatchingGame({ words, onComplete, onExit }: MatchingGameProps) {
  // We divide words into manageable rounds of 5 words
  const ROUND_SIZE = 5;
  const totalRounds = Math.ceil(words.length / ROUND_SIZE);

  const [currentRound, setCurrentRound] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Array<{ word: HSKWord; isCorrect: boolean }>>([]);
  const [startTime] = useState(Date.now());

  const [hanziCards, setHanziCards] = useState<CardItem[]>([]);
  const [meaningCards, setMeaningCards] = useState<CardItem[]>([]);
  
  const [selectedHanzi, setSelectedHanzi] = useState<CardItem | null>(null);
  const [selectedMeaning, setSelectedMeaning] = useState<CardItem | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [mismatchIds, setMismatchIds] = useState<string[]>([]);

  // Load round cards
  useEffect(() => {
    const roundWords = words.slice(currentRound * ROUND_SIZE, (currentRound + 1) * ROUND_SIZE);
    if (roundWords.length === 0) return;

    const left: CardItem[] = roundWords.map(w => ({
      id: `hanzi_${w.word}`,
      wordId: w.word,
      type: 'hanzi',
      content: w.word,
      subContent: w.pinyin,
      isMatched: false,
      rawWord: w
    }));

    const right: CardItem[] = roundWords.map(w => ({
      id: `meaning_${w.word}`,
      wordId: w.word,
      type: 'meaning',
      content: w.meaning,
      subContent: w.pinyin,
      isMatched: false,
      rawWord: w
    }));

    setHanziCards(shuffleArray(left));
    setMeaningCards(shuffleArray(right));
    setSelectedHanzi(null);
    setSelectedMeaning(null);
    setMismatchIds([]);
  }, [currentRound, words]);

  const handleCardClick = (card: CardItem) => {
    if (card.isMatched || isChecking) return;
    playSound('click');

    if (card.type === 'hanzi') {
      speakChinese(card.content);
      if (selectedHanzi?.id === card.id) {
        setSelectedHanzi(null);
      } else {
        setSelectedHanzi(card);
        if (selectedMeaning) {
          checkPair(card, selectedMeaning);
        }
      }
    } else {
      if (selectedMeaning?.id === card.id) {
        setSelectedMeaning(null);
      } else {
        setSelectedMeaning(card);
        if (selectedHanzi) {
          checkPair(selectedHanzi, card);
        }
      }
    }
  };

  const checkPair = (hanzi: CardItem, meaning: CardItem) => {
    setIsChecking(true);

    if (hanzi.wordId === meaning.wordId) {
      // Match found!
      playSound('correct');
      setHanziCards(prev => prev.map(c => (c.id === hanzi.id ? { ...c, isMatched: true } : c)));
      setMeaningCards(prev => prev.map(c => (c.id === meaning.id ? { ...c, isMatched: true } : c)));

      const streakBonus = streak * 15;
      setScore(s => s + 80 + streakBonus);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > maxStreak) setMaxStreak(nextStreak);
      setCorrectCount(c => c + 1);

      setPracticedWords(prev => [...prev, { word: hanzi.rawWord, isCorrect: true }]);

      setSelectedHanzi(null);
      setSelectedMeaning(null);
      setIsChecking(false);

      // Check if all in current round are matched
      const allLeftMatched = hanziCards.filter(c => c.id !== hanzi.id).every(c => c.isMatched);
      if (allLeftMatched) {
        // Completed this round
        setTimeout(() => {
          if (currentRound + 1 < totalRounds) {
            setCurrentRound(r => r + 1);
          } else {
            // Completed all
            const timeSpent = Math.round((Date.now() - startTime) / 1000);
            playSound('win');
            onComplete({
              score: score + 100,
              totalWords: words.length,
              correctCount: correctCount + 1,
              timeSpentSeconds: timeSpent,
              maxStreak: Math.max(maxStreak, nextStreak),
              practicedWords: [...practicedWords, { word: hanzi.rawWord, isCorrect: true }]
            });
          }
        }, 600);
      }
    } else {
      // Mismatch
      playSound('wrong');
      setMismatchIds([hanzi.id, meaning.id]);
      setStreak(0);

      setTimeout(() => {
        setSelectedHanzi(null);
        setSelectedMeaning(null);
        setMismatchIds([]);
        setIsChecking(false);
      }, 700);
    }
  };

  const matchedCountInRound = hanziCards.filter(c => c.isMatched).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 font-bold text-amber-800 text-sm">
            {currentRound + 1}/{totalRounds}
          </span>
          <div>
            <p className="text-xs font-semibold text-stone-700">Trò chơi Nối từ (Hán tự ↔ Nghĩa)</p>
            <p className="text-[11px] text-stone-400">Chạm thẻ Chữ Hán rồi chạm thẻ Nghĩa tương ứng</p>
          </div>
        </div>

        {/* Progress */}
        <div className="h-2.5 w-32 md:w-52 overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
            style={{
              width: `${(((currentRound * ROUND_SIZE) + matchedCountInRound) / words.length) * 100}%`
            }}
          />
        </div>

        {/* Score & Streak */}
        <div className="flex items-center gap-3">
          {streak > 1 && (
            <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 animate-pulse">
              🔥 {streak} Streak!
            </span>
          )}
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-stone-400">Điểm</span>
            <p className="text-base font-black text-amber-600">{score}</p>
          </div>
        </div>
      </div>

      {/* Main Matching Grid */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 md:p-8 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Hanzi */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                1. Thẻ Chữ Hán
              </span>
              <span className="text-[11px] text-stone-400">
                {hanziCards.filter(c => c.isMatched).length}/{hanziCards.length} đã nối
              </span>
            </div>

            <div className="space-y-2.5">
              {hanziCards.map(card => {
                const isSelected = selectedHanzi?.id === card.id;
                const isMismatch = mismatchIds.includes(card.id);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(card)}
                    disabled={card.isMatched || isChecking}
                    className={`flex w-full items-center justify-between rounded-2xl border-2 p-3.5 transition-all text-left ${
                      card.isMatched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 opacity-60 cursor-default'
                        : isMismatch
                        ? 'border-rose-400 bg-rose-50 text-rose-700 animate-shake'
                        : isSelected
                        ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-md scale-102 ring-2 ring-amber-400/40'
                        : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-300 hover:bg-amber-50/40 active:scale-98'
                    }`}
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="text-2xl font-black">{card.content}</span>
                      <span className="text-xs font-semibold text-stone-500">{card.subContent}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {card.isMatched ? (
                        <CheckCircle2 size={18} className="text-emerald-600" />
                      ) : (
                        <Volume2 size={16} className="text-stone-400 hover:text-amber-600" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Meanings */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                2. Thẻ Nghĩa Tiếng Việt
              </span>
              <span className="text-[11px] text-stone-400">Chạm thẻ tương ứng</span>
            </div>

            <div className="space-y-2.5">
              {meaningCards.map(card => {
                const isSelected = selectedMeaning?.id === card.id;
                const isMismatch = mismatchIds.includes(card.id);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(card)}
                    disabled={card.isMatched || isChecking}
                    className={`flex w-full items-center justify-between rounded-2xl border-2 p-3.5 transition-all text-left ${
                      card.isMatched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 opacity-60 cursor-default'
                        : isMismatch
                        ? 'border-rose-400 bg-rose-50 text-rose-700 animate-shake'
                        : isSelected
                        ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-md scale-102 ring-2 ring-amber-400/40'
                        : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-300 hover:bg-amber-50/40 active:scale-98'
                    }`}
                  >
                    <span className="text-sm md:text-base font-semibold text-stone-900 pr-2">
                      {card.content}
                    </span>

                    {card.isMatched && <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tip */}
        <div className="mt-6 text-center text-xs text-stone-400">
          💡 Mẹo: Nối đúng liên tiếp để nhận thêm điểm thưởng Combo Streak!
        </div>
      </div>
    </div>
  );
}
