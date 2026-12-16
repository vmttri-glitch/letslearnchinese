import { useState } from 'react';
import { HSKWord } from '../../data/hskService';
import { Search, Check, X, RotateCcw, Sparkles } from 'lucide-react';

interface WordSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableWords: HSKWord[];
  selectedWords: HSKWord[];
  onApplySelection: (words: HSKWord[]) => void;
  levelName: string;
}

export default function WordSelectorModal({
  isOpen,
  onClose,
  availableWords,
  selectedWords,
  onApplySelection,
  levelName
}: WordSelectorModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [tempSelected, setTempSelected] = useState<HSKWord[]>(selectedWords);

  if (!isOpen) return null;

  const filteredWords = availableWords.filter(w =>
    w.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.pinyin.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.meaning.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isSelected = (word: HSKWord) => tempSelected.some(w => w.word === word.word);

  const toggleWord = (word: HSKWord) => {
    if (isSelected(word)) {
      setTempSelected(tempSelected.filter(w => w.word !== word.word));
    } else {
      setTempSelected([...tempSelected, word]);
    }
  };

  const handleSelectRandom = (count: number) => {
    const shuffled = [...availableWords].sort(() => 0.5 - Math.random());
    setTempSelected(shuffled.slice(0, count));
  };

  const handleSelectAllFiltered = () => {
    const newItems = [...tempSelected];
    filteredWords.forEach(w => {
      if (!newItems.some(item => item.word === w.word)) {
        newItems.push(w);
      }
    });
    setTempSelected(newItems);
  };

  const handleClearAll = () => {
    setTempSelected([]);
  };

  const handleConfirm = () => {
    onApplySelection(tempSelected);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-sm">
      <div className="flex h-[90vh] max-h-[700px] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-stone-800">
              Chọn danh sách từ cụ thể ({levelName})
            </h3>
            <p className="text-xs text-stone-500">
              Đã chọn <span className="font-bold text-orange-600">{tempSelected.length}</span> từ / {availableWords.length} từ có sẵn
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar & Search */}
        <div className="border-b border-stone-200 p-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm theo Hán tự, Pinyin hoặc Nghĩa tiếng Việt..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-4 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-stone-500">Chọn nhanh:</span>
              <button
                onClick={() => handleSelectRandom(5)}
                className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-stone-700 hover:bg-orange-100 hover:text-orange-700"
              >
                5 từ
              </button>
              <button
                onClick={() => handleSelectRandom(10)}
                className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-stone-700 hover:bg-orange-100 hover:text-orange-700"
              >
                10 từ
              </button>
              <button
                onClick={() => handleSelectRandom(20)}
                className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium text-stone-700 hover:bg-orange-100 hover:text-orange-700"
              >
                20 từ
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSelectAllFiltered}
                className="font-medium text-orange-600 hover:underline"
              >
                Chọn tất cả {filteredWords.length} từ hiển thị
              </button>
              <span className="text-stone-300">|</span>
              <button
                onClick={handleClearAll}
                className="flex items-center gap-1 text-stone-500 hover:text-red-600"
              >
                <RotateCcw size={13} />
                Bỏ chọn hết
              </button>
            </div>
          </div>
        </div>

        {/* Word Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredWords.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center text-center text-stone-400">
              <p className="text-sm">Không tìm thấy từ vựng phù hợp với "{searchTerm}"</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredWords.map(word => {
                const selected = isSelected(word);
                return (
                  <div
                    key={word.word + word.pinyin}
                    onClick={() => toggleWord(word)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all ${
                      selected
                        ? 'border-orange-500 bg-orange-50/70 shadow-sm'
                        : 'border-stone-200 bg-white hover:border-orange-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-bold text-stone-900">{word.word}</span>
                        <span className="text-xs font-medium text-orange-600">{word.pinyin}</span>
                      </div>
                      <p className="truncate text-xs text-stone-600">{word.meaning}</p>
                    </div>
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all ${
                        selected
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {selected && <Check size={14} strokeWidth={3} />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-100"
          >
            Hủy bỏ
          </button>
          <button
            onClick={handleConfirm}
            disabled={tempSelected.length === 0}
            className="flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-orange-700 disabled:opacity-50"
          >
            <Sparkles size={16} />
            Xác nhận ({tempSelected.length} từ)
          </button>
        </div>
      </div>
    </div>
  );
}
