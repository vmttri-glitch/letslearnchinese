import { useState, useEffect } from 'react';
import { HSKWord, speakChinese, playSound, shuffleArray } from '../../data/hskService';
import { Volume2, ArrowRight, Zap, Sparkles } from 'lucide-react';

interface SpeedQuizGameProps {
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

interface QuestionItem {
  word: HSKWord;
  promptType: 'hanzi_to_meaning' | 'meaning_to_hanzi' | 'pinyin_to_hanzi';
  questionPrompt: string;
  correctAnswer: string;
  options: string[];
}

export default function SpeedQuizGame({ words, allWords, onComplete, onExit }: SpeedQuizGameProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [practicedWords, setPracticedWords] = useState<Array<{ word: HSKWord; isCorrect: boolean }>>([]);
  const [startTime] = useState(Date.now());

  const [currentQuestion, setCurrentQuestion] = useState<QuestionItem | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(12); // 12 seconds per question

  const currentWord = words[currentIndex];

  useEffect(() => {
    if (!currentWord) return;

    // Randomize question prompt style
    const styles: Array<'hanzi_to_meaning' | 'meaning_to_hanzi' | 'pinyin_to_hanzi'> = [
      'hanzi_to_meaning',
      'meaning_to_hanzi',
      'pinyin_to_hanzi'
    ];
    const promptType = styles[Math.floor(Math.random() * styles.length)];

    let questionPrompt = '';
    let correctAnswer = '';
    let distractors: string[] = [];

    const otherWords = allWords.filter(w => w.word !== currentWord.word);

    if (promptType === 'hanzi_to_meaning') {
      questionPrompt = currentWord.word;
      correctAnswer = currentWord.meaning;
      distractors = shuffleArray(otherWords.map(w => w.meaning)).slice(0, 3);
    } else if (promptType === 'meaning_to_hanzi') {
      questionPrompt = currentWord.meaning;
      correctAnswer = currentWord.word;
      distractors = shuffleArray(otherWords.map(w => w.word)).slice(0, 3);
    } else {
      questionPrompt = currentWord.pinyin;
      correctAnswer = currentWord.word;
      distractors = shuffleArray(otherWords.map(w => w.word)).slice(0, 3);
    }

    const options = shuffleArray([correctAnswer, ...distractors]);

    setCurrentQuestion({
      word: currentWord,
      promptType,
      questionPrompt,
      correctAnswer,
      options
    });

    setSelectedAnswer(null);
    setIsAnswered(false);
    setTimeLeft(12);
  }, [currentIndex, currentWord, allWords]);

  // Timer countdown
  useEffect(() => {
    if (isAnswered || !currentQuestion) return;

    if (timeLeft <= 0) {
      handleTimeout();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isAnswered, currentQuestion]);

  const handleTimeout = () => {
    setIsAnswered(true);
    playSound('wrong');
    setStreak(0);
    setPracticedWords(prev => [...prev, { word: currentWord, isCorrect: false }]);
  };

  const handleSelectAnswer = (option: string) => {
    if (isAnswered || !currentQuestion) return;

    setSelectedAnswer(option);
    setIsAnswered(true);

    const isCorrect = option === currentQuestion.correctAnswer;

    if (isCorrect) {
      playSound('correct');
      speakChinese(currentWord.word);

      // Speed bonus: remaining time * 5 + streak bonus
      const speedBonus = timeLeft * 5;
      const streakBonus = streak * 25;
      const points = 100 + speedBonus + streakBonus;

      setScore(s => s + points);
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

  if (!currentWord || !currentQuestion) return null;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-200">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 font-bold text-rose-800 text-sm">
            {currentIndex + 1}/{words.length}
          </span>
          <div>
            <p className="text-xs font-semibold text-stone-700">Trắc nghiệm tốc độ</p>
            <p className="text-[11px] text-stone-400">Chọn đáp án nhanh nhất để nhân bội số điểm</p>
          </div>
        </div>

        {/* Timer Bar */}
        <div className="flex items-center gap-2">
          <Zap size={16} className={timeLeft <= 3 ? 'text-rose-500 animate-bounce' : 'text-amber-500'} />
          <div className="h-2.5 w-24 md:w-36 overflow-hidden rounded-full bg-stone-100">
            <div
              className={`h-full transition-all duration-1000 ${
                timeLeft <= 3 ? 'bg-rose-500' : timeLeft <= 6 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${(timeLeft / 12) * 100}%` }}
            />
          </div>
          <span className={`text-xs font-bold ${timeLeft <= 3 ? 'text-rose-600 animate-pulse' : 'text-stone-600'}`}>
            {timeLeft}s
          </span>
        </div>

        {/* Score & Streak */}
        <div className="flex items-center gap-3">
          {streak > 1 && (
            <span className="flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800 animate-pulse">
              🔥 {streak}x Combo!
            </span>
          )}
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-stone-400">Điểm</span>
            <p className="text-base font-black text-rose-600">{score}</p>
          </div>
        </div>
      </div>

      {/* Main Question Box */}
      <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white p-6 md:p-8 shadow-sm">
        {/* Question Header */}
        <div className="text-center">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
            {currentQuestion.promptType === 'hanzi_to_meaning' && 'Nghĩa tiếng Việt của từ này là gì?'}
            {currentQuestion.promptType === 'meaning_to_hanzi' && 'Chữ Hán nào tương ứng với nghĩa dưới đây?'}
            {currentQuestion.promptType === 'pinyin_to_hanzi' && 'Chữ Hán nào có phiên âm dưới đây?'}
          </span>

          <div className="my-6 flex items-center justify-center gap-3">
            <h2 className="text-3xl md:text-5xl font-black text-stone-900">
              {currentQuestion.questionPrompt}
            </h2>
            {currentQuestion.promptType === 'hanzi_to_meaning' && (
              <button
                onClick={() => speakChinese(currentWord.word)}
                className="rounded-full bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
              >
                <Volume2 size={20} />
              </button>
            )}
          </div>

          {currentQuestion.promptType === 'hanzi_to_meaning' && (
            <p className="text-sm font-semibold text-rose-700">[{currentWord.pinyin}]</p>
          )}
        </div>

        {/* 4 Choices Grid */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl mx-auto">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedAnswer === option;
            const isCorrect = option === currentQuestion.correctAnswer;

            let cardStyle = 'border-stone-200 bg-stone-50 text-stone-800 hover:border-rose-400 hover:bg-rose-50/40';

            if (isAnswered) {
              if (isCorrect) {
                cardStyle = 'border-emerald-500 bg-emerald-500 text-white font-bold shadow-md scale-102';
              } else if (isSelected && !isCorrect) {
                cardStyle = 'border-rose-500 bg-rose-500 text-white font-bold opacity-80';
              } else {
                cardStyle = 'border-stone-200 bg-stone-100 text-stone-400 opacity-40';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelectAnswer(option)}
                disabled={isAnswered}
                className={`flex min-h-[64px] items-center justify-center rounded-2xl border-2 p-4 text-center text-lg md:text-xl font-bold shadow-xs transition-all active:scale-95 ${cardStyle}`}
              >
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback bar */}
        {isAnswered && (
          <div className="mt-6 flex flex-col items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
            <div className="text-center text-xs text-stone-600">
              Từ chuẩn: <strong className="text-stone-900 font-bold">{currentWord.word}</strong> ({currentWord.pinyin}) - {currentWord.meaning}
            </div>

            <button
              onClick={handleNext}
              className="flex items-center gap-2 rounded-2xl bg-rose-600 px-8 py-3 text-sm font-bold text-white shadow-lg hover:bg-rose-700 active:scale-95 animate-bounce"
            >
              <span>{currentIndex + 1 < words.length ? 'Câu tiếp theo' : 'Xem kết quả'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
