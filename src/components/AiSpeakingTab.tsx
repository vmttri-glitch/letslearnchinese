import { useState } from 'react';
import { Bot, ExternalLink, RefreshCw, Sparkles, Mic, MessageSquare, Volume2, ShieldCheck } from 'lucide-react';

export default function AiSpeakingTab() {
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const aiStudioUrl = 'https://noitiengtrung.ai.studio/';

  const handleRefresh = () => {
    setIframeKey(prev => prev + 1);
  };

  const handleOpenNewTab = () => {
    window.open(aiStudioUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 p-6 md:p-8 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 -mt-6 -mr-6 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm mb-3">
              <Sparkles size={14} className="text-yellow-200" />
              <span>Trợ lý ảo luyện khẩu ngữ 24/7</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Luyện Nói Tiếng Trung với AI
            </h2>
            <p className="mt-2 text-sm md:text-base text-orange-100 max-w-2xl leading-relaxed">
              Thực hành giao tiếp khẩu ngữ tự nhiên, luyện phản xạ hỏi - đáp và nhận phản hồi phát âm chuẩn xác mọi lúc cùng trợ lý AI thông minh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleOpenNewTab}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-orange-700 shadow-md transition-all hover:bg-orange-50 hover:shadow-lg active:scale-95"
            >
              <ExternalLink size={17} />
              Mở trong tab mới
            </button>
            <button
              onClick={handleRefresh}
              title="Tải lại giao diện AI"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-700/80 hover:bg-orange-700 px-4 py-3 text-sm font-medium text-white transition-colors"
            >
              <RefreshCw size={16} />
              Làm mới
            </button>
          </div>
        </div>
      </div>

      {/* Feature quick guidance cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-orange-100 text-orange-600 flex-shrink-0">
            <Mic size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-800">Luyện âm & Giọng điệu</h4>
            <p className="text-xs text-stone-500 mt-0.5">Nói to vào micro để AI phân tích thanh điệu, ngữ điệu và độ lưu loát.</p>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-amber-100 text-amber-700 flex-shrink-0">
            <MessageSquare size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-800">Hội thoại thực tế</h4>
            <p className="text-xs text-stone-500 mt-0.5">Đặt câu hỏi, đóng vai theo tình huống (mua sắm, du lịch, thi HSKK).</p>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700 flex-shrink-0">
            <Volume2 size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-800">Nghe mẫu người bản xứ</h4>
            <p className="text-xs text-stone-500 mt-0.5">AI phát âm chuẩn Bắc Kinh giúp bạn rèn luyện đôi tai phản xạ nhạy bén.</p>
          </div>
        </div>
      </div>

      {/* Embedded Application Window */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 mr-2">
              <span className="h-3 w-3 rounded-full bg-red-400 inline-block" />
              <span className="h-3 w-3 rounded-full bg-amber-400 inline-block" />
              <span className="h-3 w-3 rounded-full bg-emerald-400 inline-block" />
            </div>
            <Bot size={18} className="text-orange-600" />
            <span className="text-xs md:text-sm font-medium text-stone-700 truncate max-w-[200px] md:max-w-md">
              noitiengtrung.ai.studio
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="text-xs text-stone-600 hover:text-stone-900 bg-white border border-stone-200 rounded-md px-2.5 py-1 transition-colors"
            >
              {isFullscreen ? 'Thu nhỏ' : 'Mở rộng'}
            </button>
            <button
              onClick={handleOpenNewTab}
              className="text-xs text-orange-600 font-semibold hover:text-orange-700 bg-orange-50 border border-orange-200 rounded-md px-2.5 py-1 transition-colors flex items-center gap-1"
            >
              <ExternalLink size={13} />
              Cửa sổ riêng
            </button>
          </div>
        </div>

        {/* The Frame */}
        <div className={`w-full bg-stone-100 transition-all ${isFullscreen ? 'h-[90vh]' : 'h-[650px] md:h-[750px]'}`}>
          <iframe
            key={iframeKey}
            src={aiStudioUrl}
            title="Luyện nói tiếng Trung với AI"
            className="w-full h-full border-0"
            allow="microphone; camera; clipboard-write; speaker; display-capture; autoplay"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
          />
        </div>

        {/* Bottom Note */}
        <div className="bg-stone-50 border-t border-stone-100 p-3 px-4 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-emerald-600" />
            <span>Kết nối trực tiếp với ứng dụng Luyện nói AI của cô Như Quỳnh</span>
          </div>
          <span className="hidden sm:inline">Khuyên dùng tai nghe & micro rõ âm để đạt hiệu quả cao nhất</span>
        </div>
      </div>
    </div>
  );
}
