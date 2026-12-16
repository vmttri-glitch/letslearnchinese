import hskRawData from './hskData.json';

export interface HSKWord {
  id: string;
  stt: number;
  word: string;
  pinyin: string;
  meaning: string;
  exampleZh?: string;
  examplePinyin?: string;
  exampleVi?: string;
  level?: string;
  imageUrl?: string;
  emoji?: string;
}

export type HSKLevelKey = 'HSK1' | 'HSK2' | 'HSK3' | 'HSK4' | 'HSK5' | 'HSK6' | 'ALL' | 'CUSTOM';

export type GameType = 'scramble' | 'fill_blank' | 'matching' | 'picture_match' | 'speed_quiz';

export interface GameRecord {
  id?: string;
  studentId: string;
  studentName: string;
  gameType: GameType;
  level: string;
  score: number;
  accuracy: number;
  totalWords: number;
  correctWords: number;
  timeSpentSeconds: number;
  playedAt: string;
}

// Visual dictionary for Picture Match game
const PICTURE_DICTIONARY: Record<string, { emoji: string; category: string; labelVi: string }> = {
  // Animals
  '猫': { emoji: '🐱', category: 'Động vật', labelVi: 'Con mèo' },
  '狗': { emoji: '🐶', category: 'Động vật', labelVi: 'Con chó' },
  '鸟': { emoji: '🐦', category: 'Động vật', labelVi: 'Con chim' },
  '鱼': { emoji: '🐟', category: 'Động vật', labelVi: 'Con cá' },
  '马': { emoji: '🐎', category: 'Động vật', labelVi: 'Con ngựa' },
  '熊猫': { emoji: '🐼', category: 'Động vật', labelVi: 'Gấu trúc' },
  '猴子': { emoji: '🐒', category: 'Động vật', labelVi: 'Con khỉ' },
  '老虎': { emoji: '🐯', category: 'Động vật', labelVi: 'Con hổ' },
  '猪': { emoji: '🐷', category: 'Động vật', labelVi: 'Con lợn/heo' },
  '羊': { emoji: '🐑', category: 'Động vật', labelVi: 'Con cừu/dê' },
  '牛': { emoji: '🐂', category: 'Động vật', labelVi: 'Con bò' },
  '兔子': { emoji: '🐰', category: 'Động vật', labelVi: 'Con thỏ' },
  '大象': { emoji: '🐘', category: 'Động vật', labelVi: 'Con voi' },
  '鸭子': { emoji: '🦆', category: 'Động vật', labelVi: 'Con vịt' },
  '鸡': { emoji: '🐔', category: 'Động vật', labelVi: 'Con gà' },
  '狮子': { emoji: '🦁', category: 'Động vật', labelVi: 'Sư tử' },
  '蝴蝶': { emoji: '🦋', category: 'Động vật', labelVi: 'Bướm' },

  // Food & Drinks
  '苹果': { emoji: '🍎', category: 'Ăn uống', labelVi: 'Quả táo' },
  '香蕉': { emoji: '🍌', category: 'Ăn uống', labelVi: 'Quả chuối' },
  '西瓜': { emoji: '🍉', category: 'Ăn uống', labelVi: 'Dưa hấu' },
  '草莓': { emoji: '🍓', category: 'Ăn uống', labelVi: 'Dâu tây' },
  '葡萄': { emoji: '🍇', category: 'Ăn uống', labelVi: 'Chùm nho' },
  '米饭': { emoji: '🍚', category: 'Ăn uống', labelVi: 'Cơm' },
  '面条': { emoji: '🍜', category: 'Ăn uống', labelVi: 'Mì sợi' },
  '包子': { emoji: '🥟', category: 'Ăn uống', labelVi: 'Bánh bao' },
  '饺子': { emoji: '🥟', category: 'Ăn uống', labelVi: 'Sủi cảo' },
  '面包': { emoji: '🍞', category: 'Ăn uống', labelVi: 'Bánh mì' },
  '蛋糕': { emoji: '🍰', category: 'Ăn uống', labelVi: 'Bánh ngọt' },
  '鸡蛋': { emoji: '🥚', category: 'Ăn uống', labelVi: 'Quả trứng' },
  '牛奶': { emoji: '🥛', category: 'Ăn uống', labelVi: 'Sữa tươi' },
  '茶': { emoji: '🍵', category: 'Ăn uống', labelVi: 'Trà' },
  '咖啡': { emoji: '☕', category: 'Ăn uống', labelVi: 'Cà phê' },
  '水': { emoji: '💧', category: 'Ăn uống', labelVi: 'Nước' },
  '啤酒': { emoji: '🍺', category: 'Ăn uống', labelVi: 'Bia' },
  '果汁': { emoji: '🧃', category: 'Ăn uống', labelVi: 'Nước ép' },
  '蔬菜': { emoji: '🥦', category: 'Ăn uống', labelVi: 'Rau xanh' },
  '肉': { emoji: '🥩', category: 'Ăn uống', labelVi: 'Thịt' },
  '鱼肉': { emoji: '🐟', category: 'Ăn uống', labelVi: 'Cá' },

  // Everyday Items & School
  '书': { emoji: '📖', category: 'Đồ dùng', labelVi: 'Quyển sách' },
  '本子': { emoji: '📓', category: 'Đồ dùng', labelVi: 'Quyển vở' },
  '笔': { emoji: '🖊️', category: 'Đồ dùng', labelVi: 'Cây bút' },
  '手机': { emoji: '📱', category: 'Công nghệ', labelVi: 'Điện thoại' },
  '电脑': { emoji: '💻', category: 'Công nghệ', labelVi: 'Máy vi tính' },
  '电视': { emoji: '📺', category: 'Đồ dùng', labelVi: 'Ti vi' },
  '手表': { emoji: '⌚', category: 'Phụ kiện', labelVi: 'Đồng hồ đeo tay' },
  '时钟': { emoji: '⏰', category: 'Đồ dùng', labelVi: 'Đồng hồ báo thức' },
  '衣服': { emoji: '👕', category: 'Trang phục', labelVi: 'Quần áo' },
  '裙子': { emoji: '👗', category: 'Trang phục', labelVi: 'Váy đầm' },
  '裤子': { emoji: '👖', category: 'Trang phục', labelVi: 'Quần dài' },
  '鞋子': { emoji: '👟', category: 'Trang phục', labelVi: 'Đôi giày' },
  '帽子': { emoji: '🧢', category: 'Trang phục', labelVi: 'Mũ/nón' },
  '眼镜': { emoji: '👓', category: 'Phụ kiện', labelVi: 'Kính mắt' },
  '雨伞': { emoji: '☂️', category: 'Đồ dùng', labelVi: 'Cây dù/ô' },
  '包': { emoji: '🎒', category: 'Đồ dùng', labelVi: 'Túi/balo' },
  '钱': { emoji: '💰', category: 'Cuộc sống', labelVi: 'Tiền' },
  '钥匙': { emoji: '🔑', category: 'Đồ dùng', labelVi: 'Chìa khóa' },
  '桌子': { emoji: '🪑', category: 'Nội thất', labelVi: 'Cái bàn' },
  '椅子': { emoji: '🪑', category: 'Nội thất', labelVi: 'Cái ghế' },
  '床': { emoji: '🛏️', category: 'Nội thất', labelVi: 'Chiếc giường' },
  '门': { emoji: '🚪', category: 'Nhà cửa', labelVi: 'Cánh cửa' },
  '窗户': { emoji: '🪟', category: 'Nhà cửa', labelVi: 'Cửa sổ' },
  '灯': { emoji: '💡', category: 'Đồ dùng', labelVi: 'Đèn chiếu sáng' },

  // Transport & Places
  '飞机': { emoji: '✈️', category: 'Giao thông', labelVi: 'Máy bay' },
  '出租车': { emoji: '🚕', category: 'Giao thông', labelVi: 'Xe taxi' },
  '火车': { emoji: '🚆', category: 'Giao thông', labelVi: 'Tàu hỏa' },
  '公共汽车': { emoji: '🚌', category: 'Giao thông', labelVi: 'Xe buýt' },
  '自行车': { emoji: '🚲', category: 'Giao thông', labelVi: 'Xe đạp' },
  '船': { emoji: '🚢', category: 'Giao thông', labelVi: 'Tàu thuyền' },
  '学校': { emoji: '🏫', category: 'Địa điểm', labelVi: 'Trường học' },
  '医院': { emoji: '🏥', category: 'Địa điểm', labelVi: 'Bệnh viện' },
  '商店': { emoji: '🏪', category: 'Địa điểm', labelVi: 'Cửa hàng' },
  '机场': { emoji: '🛫', category: 'Địa điểm', labelVi: 'Sân bay' },
  '火车站': { emoji: '🚉', category: 'Địa điểm', labelVi: 'Ga xe lửa' },
  '饭馆': { emoji: '🍽️', category: 'Địa điểm', labelVi: 'Quán ăn/nhà hàng' },
  '图书馆': { emoji: '📚', category: 'Địa điểm', labelVi: 'Thư viện' },
  '银行': { emoji: '🏦', category: 'Địa điểm', labelVi: 'Ngân hàng' },
  '公园': { emoji: '🌳', category: 'Địa điểm', labelVi: 'Công viên' },
  '家': { emoji: '🏠', category: 'Địa điểm', labelVi: 'Nhà' },
  '电影院': { emoji: '🎬', category: 'Địa điểm', labelVi: 'Rạp chiếu phim' },

  // Nature & Weather
  '太阳': { emoji: '☀️', category: 'Tự nhiên', labelVi: 'Mặt trời' },
  '月亮': { emoji: '🌙', category: 'Tự nhiên', labelVi: 'Mặt trăng' },
  '星星': { emoji: '⭐', category: 'Tự nhiên', labelVi: 'Ngôi sao' },
  '雨': { emoji: '🌧️', category: 'Thời tiết', labelVi: 'Mưa' },
  '雪': { emoji: '❄️', category: 'Thời tiết', labelVi: 'Tuyết' },
  '风': { emoji: '💨', category: 'Thời tiết', labelVi: 'Gió' },
  '云': { emoji: '☁️', category: 'Thời tiết', labelVi: 'Mây' },
  '花': { emoji: '🌸', category: 'Tự nhiên', labelVi: 'Bông hoa' },
  '树': { emoji: '🌳', category: 'Tự nhiên', labelVi: 'Cây cối' },
  '山': { emoji: '⛰️', category: 'Tự nhiên', labelVi: 'Núi non' },
  '海': { emoji: '🌊', category: 'Tự nhiên', labelVi: 'Biển cả' },
  '火': { emoji: '🔥', category: 'Tự nhiên', labelVi: 'Lửa' },

  // People & Feelings & Actions
  '医生': { emoji: '👨‍⚕️', category: 'Nghề nghiệp', labelVi: 'Bác sĩ' },
  '老师': { emoji: '👩‍🏫', category: 'Nghề nghiệp', labelVi: 'Giáo viên' },
  '学生': { emoji: '🧑‍🎓', category: 'Con người', labelVi: 'Học sinh' },
  '朋友': { emoji: '🧑‍🤝‍🧑', category: 'Con người', labelVi: 'Bạn bè' },
  '爸爸': { emoji: '👨', category: 'Gia đình', labelVi: 'Bố' },
  '妈妈': { emoji: '👩', category: 'Gia đình', labelVi: 'Mẹ' },
  '哥哥': { emoji: '👦', category: 'Gia đình', labelVi: 'Anh trai' },
  '姐姐': { emoji: '👧', category: 'Gia đình', labelVi: 'Chị gái' },
  '弟弟': { emoji: '🧒', category: 'Gia đình', labelVi: 'Em trai' },
  '妹妹': { emoji: '👧', category: 'Gia đình', labelVi: 'Em gái' },
  '儿子': { emoji: '👦', category: 'Gia đình', labelVi: 'Con trai' },
  '女儿': { emoji: '👧', category: 'Gia đình', labelVi: 'Con gái' },
  '笑': { emoji: '😄', category: 'Cảm xúc', labelVi: 'Cười' },
  '哭': { emoji: '😭', category: 'Cảm xúc', labelVi: 'Khóc' },
  '高兴': { emoji: '🥳', category: 'Cảm xúc', labelVi: 'Vui mừng' },
  '生气': { emoji: '😡', category: 'Cảm xúc', labelVi: 'Tức giận' },
  '跑步': { emoji: '🏃', category: 'Hành động', labelVi: 'Chạy bộ' },
  '游泳': { emoji: '🏊', category: 'Hành động', labelVi: 'Bơi lội' },
  '睡觉': { emoji: '😴', category: 'Hành động', labelVi: 'Đi ngủ' },
  '看书': { emoji: '📖', category: 'Hành động', labelVi: 'Đọc sách' },
  '唱歌': { emoji: '🎤', category: 'Hành động', labelVi: 'Ca hát' },
  '跳舞': { emoji: '💃', category: 'Hành động', labelVi: 'Khiêu vũ' },
  '打电话': { emoji: '📞', category: 'Hành động', labelVi: 'Gọi điện thoại' },
  '做饭': { emoji: '🍳', category: 'Hành động', labelVi: 'Nấu cơm' },
  '爱': { emoji: '❤️', category: 'Tình cảm', labelVi: 'Yêu thương' },
};

export const HSK_LEVEL_INFO: Record<string, { name: string; desc: string; count: number; color: string; badgeColor: string }> = {
  HSK1: { name: 'HSK 1', desc: 'Nhập môn & cơ bản giao tiếp hằng ngày', count: 149, color: 'from-emerald-500 to-teal-600', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  HSK2: { name: 'HSK 2', desc: 'Sơ cấp nâng cao, câu đơn giản quen thuộc', count: 150, color: 'from-blue-500 to-cyan-600', badgeColor: 'bg-blue-100 text-blue-800 border-blue-200' },
  HSK3: { name: 'HSK 3', desc: 'Trung cấp 1, giao tiếp cơ bản công việc & học tập', count: 295, color: 'from-amber-500 to-orange-600', badgeColor: 'bg-amber-100 text-amber-800 border-amber-200' },
  HSK4: { name: 'HSK 4', desc: 'Trung cấp 2, thảo luận lưu loát nhiều chủ đề', count: 600, color: 'from-rose-500 to-pink-600', badgeColor: 'bg-rose-100 text-rose-800 border-rose-200' },
  HSK5: { name: 'HSK 5', desc: 'Cao cấp 1, đọc báo, xem phim, thuyết trình', count: 1295, color: 'from-purple-500 to-indigo-600', badgeColor: 'bg-purple-100 text-purple-800 border-purple-200' },
  HSK6: { name: 'HSK 6', desc: 'Thành thạo tối đa, nghe đọc báo cáo chuyên sâu', count: 2513, color: 'from-stone-700 to-stone-900', badgeColor: 'bg-stone-100 text-stone-800 border-stone-300' },
  CUSTOM: { name: 'Từ vựng của tôi', desc: 'Từ vựng cá nhân bạn đã lưu trong sổ từ vựng', count: 0, color: 'from-orange-500 to-amber-600', badgeColor: 'bg-orange-100 text-orange-800 border-orange-200' }
};

export const GAME_TYPE_INFO: Record<GameType, { title: string; subtitle: string; icon: string; description: string; tag: string; tagColor: string }> = {
  scramble: {
    title: 'Ghép chữ (Hán tự & Pinyin)',
    subtitle: 'Sắp xếp các chữ Hán bị xáo trộn để tạo thành từ đúng',
    icon: '🧩',
    description: 'Rèn luyện phản xạ ghi nhớ mặt chữ Hán và thứ tự cấu tạo từ ghép.',
    tag: 'Tư duy ghép từ',
    tagColor: 'bg-indigo-100 text-indigo-700'
  },
  fill_blank: {
    title: 'Điền chữ còn thiếu',
    subtitle: 'Tìm và điền ký tự Hán tự chính xác vào chỗ trống',
    icon: '✏️',
    description: 'Thử thách nhận diện chữ Hán còn khuyết trong từ vựng và câu ví dụ sinh động.',
    tag: 'Nhớ mặt chữ',
    tagColor: 'bg-emerald-100 text-emerald-700'
  },
  matching: {
    title: 'Nối từ (Hán tự ↔ Nghĩa)',
    subtitle: 'Ghép nối các cặp Chữ Hán với Phiên âm & Nghĩa tiếng Việt tương ứng',
    icon: '🔗',
    description: 'Trò chơi tương tác nối thẻ theo lượt, tăng tốc độ liên kết nghĩa và phát âm.',
    tag: 'Nối thẻ nhanh',
    tagColor: 'bg-amber-100 text-amber-700'
  },
  picture_match: {
    title: 'Nối từ và Ảnh minh họa',
    subtitle: 'Khám phá từ vựng qua hình ảnh trực quan sinh động',
    icon: '🖼️',
    description: 'Kết hợp thị giác giúp não bộ ghi nhớ từ vựng tiếng Trung bền vững và nhanh gấp đôi.',
    tag: 'Hình ảnh trực quan',
    tagColor: 'bg-pink-100 text-pink-700'
  },
  speed_quiz: {
    title: 'Trắc nghiệm tốc độ (Speed Quiz)',
    subtitle: 'Phản xạ nhanh 4 đáp án trong thời gian giới hạn',
    icon: '⚡',
    description: 'Chinh phục chuỗi thắng Combo, luyện phản xạ đọc hiểu tức thì cho kỳ thi HSK.',
    tag: 'Đua điểm số',
    tagColor: 'bg-rose-100 text-rose-700'
  }
};

/**
 * Get words by level
 */
export function getWordsByLevel(level: HSKLevelKey): HSKWord[] {
  const data = hskRawData as Record<string, HSKWord[]>;
  if (level === 'ALL') {
    const all: HSKWord[] = [];
    ['HSK1', 'HSK2', 'HSK3', 'HSK4', 'HSK5', 'HSK6'].forEach(lvl => {
      if (data[lvl]) {
        all.push(...data[lvl].map(w => ({ ...w, level: lvl })));
      }
    });
    return all;
  }

  const list = data[level] || [];
  return list.map(w => {
    const pic = PICTURE_DICTIONARY[w.word];
    return {
      ...w,
      level,
      emoji: pic?.emoji
    };
  });
}

/**
 * Get all words that have picture mappings
 */
export function getPictureWords(level: HSKLevelKey): HSKWord[] {
  const words = getWordsByLevel(level);
  const result: HSKWord[] = [];
  
  for (const w of words) {
    if (PICTURE_DICTIONARY[w.word]) {
      result.push({
        ...w,
        emoji: PICTURE_DICTIONARY[w.word].emoji
      });
    }
  }

  // If level has too few picture words (e.g. HSK5 or HSK6), blend in picture words from all levels
  if (result.length < 8) {
    const allWords = getWordsByLevel('ALL');
    for (const w of allWords) {
      if (PICTURE_DICTIONARY[w.word] && !result.some(r => r.word === w.word)) {
        result.push({
          ...w,
          emoji: PICTURE_DICTIONARY[w.word].emoji
        });
      }
    }
  }

  return result;
}

/**
 * Shuffle an array randomly
 */
export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Text to speech for Chinese words
 */
export function speakChinese(text: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.85; // slightly slower for clear learning pronunciation
    
    // Pick Chinese voice if available
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang.startsWith('zh') || v.lang.includes('CN') || v.lang.includes('TW'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.error('Speech error:', e);
  }
}

/**
 * Play synthesizer sound effects for games without external assets
 */
export function playSound(type: 'correct' | 'wrong' | 'click' | 'win' | 'combo') {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2); // G5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.2);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'combo') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'win') {
      // Fanfare chord
      const freqs = [523.25, 659.25, 783.99, 1046.50];
      freqs.forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.1, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        o.start(now + idx * 0.08);
        o.stop(now + 0.6);
      });
    }
  } catch (e) {
    // Audio context may be restricted before user gesture
  }
}
