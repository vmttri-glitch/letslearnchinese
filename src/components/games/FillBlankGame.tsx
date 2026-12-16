import { useState, useEffect } from 'react';
import { HSKWord, speakChinese, playSound, shuffleArray } from '../../data/hskService';
import { Volume2, Check, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';

interface FillBlankGameProps {
  words: HSKWord[];
  allWords: HSKWord[];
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

interface QuestionData {
  word: HSKWord;
  missingCharIndex: number;
  missingChar: string;
  displayWordWithBlank: string[];
  options: string[];
}

export default function FillBlankGame({ words, allWords, onComplete, onExit }: FillBlankGameProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Array<{ word: HSKWord; isCorrect: boolean }>>([]);
  
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [startTime] = useState(Date.now());
  const [currentQuestion, setCurrentQuestion] = useState<QuestionData | null>(null);

  const currentWord = words[currentIndex];

  useEffect(() => {
    if (!currentWord) return;

    const chars = currentWord.word.split('');
    const missingIndex = chars.length > 1 ? Math.floor(Math.random() * chars.length) : 0;
    const correctChar = chars[missingIndex];

    // Pick 3 distractor characters from other words
    const otherChars = allWords
      .filter(w => w.word !== currentWord.word)
      .flatMap(w => w.word.split(''))
      .filter(c => c !== correctChar && c.trim().length > 0);

    const shuffledOthers = shuffleArray(Array.from(new Set(otherChars))).slice(0, 3);
    const options = shuffleArray([correctChar, ...shuffledOthers]);

    const display = chars.map((c, i) => (i === missingIndex ? '___' : c));

    setCurrentQuestion({
      word: currentWord,
      missingCharIndex: missingIndex,
      missingChar: correctChar,
      displayWordWithBlank: display,
      options
    });

    setSelectedOption(null);
    setIsAnswered(false);
  }, [currentIndex, currentWord, allWords]);

  if (!currentWord || !currentQuestion) return null;

  const handleSelectOption = (option: string) => {
    if (isAnswered) return;

    setSelectedOption(option);
    setIsAnswered(true);

    const isCorrect = option === currentQuestion.missingChar;

    if (isCorrect) {
      playSound('correct');
      speakChinese(currentWord.word);

      const streakBonus = streak * 20;
      setScore(s => s + 100 + streakBonus);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > maxStreak) setMaxStreak(nextStreak);
      setCorrectCount(c => c + 1);

      setPracticedWords(prev => [...prev, { word: currentWord, isCorrect: true }]);
    } else {
      playSound('wrong');
      setStreak(0);
      setPracticedWords(prev => [...prev, { word: currentWord, isCorrect: false }]);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < words.length) {
      setCurrentIndex(i => i + 1);
    } else {
      const timeSpent = Math.round((Date.now() - startTime) / 1000);
      playSound('win');
      onComplete({
        score,
        totalWords: words.length,
        correctCount,
        timeSpentSeconds: timeSpent,
        maxStreak,
        practicedWords
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 font-bold text-emerald-800 text-sm">
            {currentIndex + 1}/{words.length}
          </span>
          <div>
            <p className="text-xs font-semibold text-stone-700">Điền chữ còn thiếu</p>
            <p className="text-[11px] text-stone-400">Chọn ký tự Hán tự chính xác để hoàn thiện từ</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-32 md:w-52 overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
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
            <p className="text-base font-black text-emerald-600">{score}</p>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white p-6 md:p-8 shadow-sm">
        {/* Vietnamese Meaning Prompt */}
        <div className="text-center">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            Nghĩa tiếng Việt
          </span>
          <h2 className="mt-2 text-2xl md:text-3xl font-black text-stone-900">
            "{currentWord.meaning}"
          </h2>
          <div className="mt-2 flex items-center justify-center gap-2 text-sm font-semibold text-stone-500">
            <span>Phiên âm: <strong className="text-emerald-700">{currentWord.pinyin}</strong></span>
            <button
              onClick={() => speakChinese(currentWord.word)}
              className="rounded-full bg-stone-100 p-1 text-stone-600 hover:bg-emerald-100 hover:text-emerald-700"
            >
              <Volume2 size={15} />
            </button>
          </div>
        </div>

        {/* Word Display with Blank */}
        <div className="my-8 flex justify-center items-center gap-2">
          {currentQuestion.displayWordWithBlank.map((char, idx) => (
            <div
              key={idx}
              className={`flex h-20 min-w-16 px-3 items-center justify-center rounded-2xl text-3xl md:text-4xl font-black transition-all ${
                char === '___'
                  ? selectedOption
                    ? selectedOption === currentQuestion.missingChar
                      ? 'border-2 border-emerald-500 bg-emerald-100 text-emerald-800 shadow-md scale-105'
                      : 'border-2 border-rose-500 bg-rose-100 text-rose-800 animate-shake'
                    : 'border-2 border-dashed border-emerald-400 bg-emerald-50/50 text-emerald-600 animate-pulse'
                  : 'border-2 border-stone-200 bg-stone-50 text-stone-900'
              }`}
            >
              {char === '___' ? (selectedOption || '?') : char}
            </div>
          ))}
        </div>

        {/* Option Grid */}
        <div className="space-y-3">
          <p className="text-center text-xs font-medium text-stone-500">
            Chọn chữ Hán thích hợp điền vào ô trống:
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === currentQuestion.missingChar;

              let btnStyle = 'border-stone-200 bg-stone-50 hover:border-emerald-400 hover:bg-emerald-50/40 text-stone-800';

              if (isAnswered) {
                if (isCorrect) {
                  btnStyle = 'border-emerald-500 bg-emerald-500 text-white font-bold shadow-md scale-102';
                } else if (isSelected && !isCorrect) {
                  btnStyle = 'border-rose-400 bg-rose-500 text-white font-bold opacity-80';
                } else {
                  btnStyle = 'border-stone-200 bg-stone-100 text-stone-400 opacity-40';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(option)}
                  disabled={isAnswered}
                  className={`flex h-20 flex-col items-center justify-center rounded-2xl border-2 text-2xl md:text-3xl font-bold shadow-xs transition-all active:scale-95 ${btnStyle}`}
                >
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Area */}
        {isAnswered && (
          <div className="mt-6 animate-in fade-in slide-in-from-bottom-2">
            {selectedOption === currentQuestion.missingChar ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-emerald-800 font-bold text-sm">
                  <Sparkles size={16} />
                  <span>Chính xác tuyệt đối!</span>
                </div>
                {currentWord.exampleZh && (
                  <p className="mt-1 text-sm text-stone-800">
                    Ví dụ: <strong className="text-emerald-900">{currentWord.exampleZh}</strong> ({currentWord.exampleVi})
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
                <div className="flex items-center justify-center gap-1.5 text-rose-700 font-bold text-sm">
                  <AlertCircle size={16} />
                  <span>Đáp án đúng là chữ "{currentQuestion.missingChar}"</span>
                </div>
                <p className="mt-1 text-xs text-stone-600">
                  Từ hoàn chỉnh: <strong className="text-stone-900 font-bold">{currentWord.word}</strong> ({currentWord.pinyin}) - {currentWord.meaning}
                </p>
              </div>
            )}

            <div className="mt-4 flex justify-center">
              <button
                onClick={handleNext}
                className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3 text-sm font-bold text-white shadow-lg hover:bg-emerald-700 active:scale-95 animate-bounce"
              >
                <span>{currentIndex + 1 < words.length ? 'Câu tiếp theo' : 'Xem kết quả'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
