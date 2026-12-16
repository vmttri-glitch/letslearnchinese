import { useState, useEffect } from 'react';
import { HSKWord, speakChinese, playSound, shuffleArray } from '../../data/hskService';
import { Volume2, Lightbulb, Check, HelpCircle, ArrowRight, Sparkles, RefreshCw } from 'lucide-react';

interface ScrambleGameProps {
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

interface TileItem {
  id: string;
  char: string;
  isUsed: boolean;
}

export default function ScrambleGame({ words, onComplete, onExit }: ScrambleGameProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Array<{ word: HSKWord; isCorrect: boolean }>>([]);
  
  const [availableTiles, setAvailableTiles] = useState<TileItem[]>([]);
  const [selectedTiles, setSelectedTiles] = useState<TileItem[]>([]);
  const [showPinyinHint, setShowPinyinHint] = useState(false);
  const [showExampleHint, setShowExampleHint] = useState(false);
  const [answerStatus, setAnswerStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [startTime] = useState(Date.now());
  const [hintsUsedCount, setHintsUsedCount] = useState(0);

  const currentWord = words[currentIndex];

  // Initialize round
  useEffect(() => {
    if (!currentWord) return;

    const chars = currentWord.word.split('');
    
    // Add 1-2 random distractor characters if word is short
    const distractors = ['的', '了', '在', '是', '我', '有', '和', '人', '大', '中', '好'];
    const extraChars: string[] = [];
    if (chars.length <= 2) {
      const unusedDistractors = distractors.filter(d => !chars.includes(d));
      const randomDistractor = unusedDistractors[Math.floor(Math.random() * unusedDistractors.length)];
      if (randomDistractor) extraChars.push(randomDistractor);
    }

    const allChars = shuffleArray([...chars, ...extraChars]);
    setAvailableTiles(allChars.map((c, i) => ({ id: `tile_${i}_${c}`, char: c, isUsed: false })));
    setSelectedTiles([]);
    setShowPinyinHint(false);
    setShowExampleHint(false);
    setAnswerStatus('idle');
  }, [currentIndex, currentWord]);

  if (!currentWord) return null;

  const targetChars = currentWord.word.split('');

  const handleTileClick = (tile: TileItem) => {
    if (answerStatus === 'correct') return;
    playSound('click');

    if (tile.isUsed) {
      // Remove from selected
      setSelectedTiles(prev => prev.filter(t => t.id !== tile.id));
      setAvailableTiles(prev => prev.map(t => t.id === tile.id ? { ...t, isUsed: false } : t));
    } else {
      // Add to selected if space available
      if (selectedTiles.length < targetChars.length) {
        setSelectedTiles(prev => [...prev, tile]);
        setAvailableTiles(prev => prev.map(t => t.id === tile.id ? { ...t, isUsed: true } : t));
      }
    }
  };

  const handleResetSlots = () => {
    playSound('click');
    setSelectedTiles([]);
    setAvailableTiles(prev => prev.map(t => ({ ...t, isUsed: false })));
    setAnswerStatus('idle');
  };

  const handleCheckAnswer = () => {
    const constructedWord = selectedTiles.map(t => t.char).join('');
    const isMatch = constructedWord === currentWord.word;

    if (isMatch) {
      playSound('correct');
      setAnswerStatus('correct');
      speakChinese(currentWord.word);

      const streakBonus = streak * 20;
      const hintPenalty = hintsUsedCount * 15;
      const pointsEarned = Math.max(50, 100 + streakBonus - hintPenalty);

      setScore(s => s + pointsEarned);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > maxStreak) setMaxStreak(nextStreak);
      setCorrectCount(c => c + 1);

      setPracticedWords(prev => [...prev, { word: currentWord, isCorrect: true }]);
    } else {
      playSound('wrong');
      setAnswerStatus('wrong');
      setStreak(0);
    }
  };

  const handleSkipOrNext = (wasCorrect: boolean) => {
    if (!wasCorrect && answerStatus !== 'correct') {
      setPracticedWords(prev => [...prev, { word: currentWord, isCorrect: false }]);
      setStreak(0);
    }

    if (currentIndex + 1 < words.length) {
      setCurrentIndex(i => i + 1);
      setHintsUsedCount(0);
    } else {
      // Finished game
      const timeSpent = Math.round((Date.now() - startTime) / 1000);
      playSound('win');
      onComplete({
        score,
        totalWords: words.length,
        correctCount: wasCorrect || answerStatus === 'correct' ? correctCount + (wasCorrect && answerStatus !== 'correct' ? 1 : 0) : correctCount,
        timeSpentSeconds: timeSpent,
        maxStreak,
        practicedWords: answerStatus === 'correct' ? practicedWords : [...practicedWords, { word: currentWord, isCorrect: wasCorrect }]
      });
    }
  };

  const handleAutoFillHint = () => {
    playSound('click');
    setHintsUsedCount(h => h + 1);
    setShowPinyinHint(true);
    
    // Auto fill the first missing correct character
    const target = currentWord.word.split('');
    const currentConstructed = selectedTiles.map(t => t.char);
    
    for (let i = 0; i < target.length; i++) {
      if (currentConstructed[i] !== target[i]) {
        // Find unused tile with target[i]
        const availableTile = availableTiles.find(t => !t.isUsed && t.char === target[i]);
        if (availableTile) {
          handleTileClick(availableTile);
        }
        break;
      }
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 font-bold text-orange-700 text-sm">
            {currentIndex + 1}/{words.length}
          </span>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-stone-700">Trò chơi Ghép chữ</p>
            <p className="text-[11px] text-stone-400">Chọn chữ Hán khớp với nghĩa</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-32 md:w-52 overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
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
            <p className="text-base font-black text-orange-600">{score}</p>
          </div>
        </div>
      </div>

      {/* Main Game Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white p-6 md:p-8 shadow-sm">
        {/* Vietnamese Meaning Prompt */}
        <div className="text-center">
          <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 border border-orange-200/60">
            Nghĩa tiếng Việt
          </span>
          <h2 className="mt-2 text-2xl md:text-3xl font-black text-stone-900">
            "{currentWord.meaning}"
          </h2>

          {/* Optional Pinyin hint display */}
          {showPinyinHint ? (
            <div className="mt-2 flex items-center justify-center gap-2 text-base font-bold text-orange-600 animate-in fade-in">
              <span>{currentWord.pinyin}</span>
              <button
                onClick={() => speakChinese(currentWord.word)}
                className="rounded-full bg-orange-100 p-1.5 text-orange-600 hover:bg-orange-200"
              >
                <Volume2 size={16} />
              </button>
            </div>
          ) : (
            <p className="mt-1 text-xs text-stone-400">
              ({targetChars.length} ký tự Hán tự)
            </p>
          )}
        </div>

        {/* Slots Area */}
        <div className="my-8 flex justify-center gap-3 md:gap-4">
          {targetChars.map((_, idx) => {
            const placedTile = selectedTiles[idx];
            return (
              <button
                key={idx}
                onClick={() => placedTile && handleTileClick(placedTile)}
                className={`flex h-16 w-16 md:h-20 md:w-20 items-center justify-center rounded-2xl text-2xl md:text-3xl font-bold transition-all ${
                  placedTile
                    ? answerStatus === 'correct'
                      ? 'border-2 border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md scale-105'
                      : answerStatus === 'wrong'
                      ? 'border-2 border-rose-500 bg-rose-50 text-rose-700 animate-shake'
                      : 'border-2 border-orange-400 bg-orange-50 text-orange-950 shadow-sm'
                    : 'border-2 border-dashed border-stone-300 bg-stone-50 text-stone-300'
                }`}
              >
                {placedTile ? placedTile.char : '?'}
              </button>
            );
          })}
        </div>

        {/* Character Tile Options Pool */}
        <div className="flex flex-col items-center gap-3">
          <p className="text-xs font-medium text-stone-500">Chạm vào chữ Hán để ghép:</p>
          <div className="flex flex-wrap justify-center gap-2.5 md:gap-3">
            {availableTiles.map(tile => (
              <button
                key={tile.id}
                onClick={() => !tile.isUsed && handleTileClick(tile)}
                disabled={tile.isUsed || answerStatus === 'correct'}
                className={`flex h-13 w-13 md:h-16 md:w-16 items-center justify-center rounded-2xl text-xl md:text-2xl font-bold transition-all ${
                  tile.isUsed
                    ? 'border border-stone-200 bg-stone-100 text-stone-300 cursor-not-allowed opacity-40 scale-95'
                    : 'border border-stone-300 bg-white text-stone-800 shadow-sm hover:border-orange-500 hover:bg-orange-50/50 hover:scale-105 active:scale-95'
                }`}
              >
                {tile.char}
              </button>
            ))}
          </div>
        </div>

        {/* Example sentence revelation on correct answer */}
        {answerStatus === 'correct' && currentWord.exampleZh && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center justify-center gap-2 text-emerald-800 font-bold text-sm">
              <Sparkles size={16} />
              <span>Chính xác! Câu ví dụ thực tế:</span>
            </div>
            <p className="mt-1 text-base font-semibold text-stone-900">{currentWord.exampleZh}</p>
            <p className="text-xs font-medium text-emerald-700">{currentWord.examplePinyin}</p>
            <p className="text-xs text-stone-600 mt-0.5">{currentWord.exampleVi}</p>
          </div>
        )}

        {/* Incorrect feedback */}
        {answerStatus === 'wrong' && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-semibold text-rose-700 animate-in fade-in">
            Chưa chính xác! Thử sắp xếp lại hoặc dùng gợi ý Pinyin nhé.
          </div>
        )}

        {/* Action Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-6">
          <div className="flex items-center gap-2">
            <button
              onClick={handleAutoFillHint}
              disabled={answerStatus === 'correct'}
              className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <Lightbulb size={14} className="text-amber-500" />
              Gợi ý Pinyin
            </button>
            <button
              onClick={handleResetSlots}
              disabled={selectedTiles.length === 0 || answerStatus === 'correct'}
              className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <RefreshCw size={14} />
              Xóa ghép lại
            </button>
          </div>

          <div className="flex items-center gap-2">
            {answerStatus !== 'correct' ? (
              <>
                <button
                  onClick={() => handleSkipOrNext(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-medium text-stone-500 hover:text-stone-800"
                >
                  Bỏ qua câu này
                </button>
                <button
                  onClick={handleCheckAnswer}
                  disabled={selectedTiles.length !== targetChars.length}
                  className="flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-orange-700 disabled:opacity-50"
                >
                  <Check size={16} />
                  Kiểm tra
                </button>
              </>
            ) : (
              <button
                onClick={() => handleSkipOrNext(true)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-2.5 text-sm font-bold text-white shadow-md hover:bg-emerald-700 animate-bounce"
              >
                Tiếp tục
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
