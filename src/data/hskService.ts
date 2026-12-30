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

export type HSKLevelKey = 'HSK1' | 'HSK2' | 'HSK3' | 'HSK4' | 'HSK5' | 'HSK6';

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

const DATA = hskRawData as Record<string, HSKWord[]>;
const cache = new Map<string, HSKWord[]>();

/** Words of one HSK level. The ids in the file repeat across levels, so they are replaced. Annotations such as "得（助动词）" are removed so the text can be compared and spoken. */
export function wordsOf(band: number): HSKWord[] {
  const key = `HSK${Math.min(6, Math.max(1, band))}`;
  if (!cache.has(key)) {
    const seen = new Set<string>();
    cache.set(
      key,
      DATA[key]
        .map((w, i) => ({ ...w, id: `${key}_${i}`, word: w.word.replace(/[（(].*?[）)]/g, '').trim(), level: key, emoji: PICTURE_DICTIONARY[w.word]?.emoji }))
        .filter((w) => w.word && !seen.has(w.word) && seen.add(w.word)),
    );
  }
  return cache.get(key)!;
}

/** All words up to a level; a word listed in several levels counts at its lowest one. */
export function wordsUpTo(band: number): HSKWord[] {
  const seen = new Set<string>();
  return Array.from({ length: band }, (_, i) => wordsOf(i + 1)).flat().filter((w) => !seen.has(w.word) && seen.add(w.word));
}

// The closest emoji shows something else (a chair for 桌子, a dumpling for 包子)
const NOT_PICTURABLE = new Set(['桌子', '包子', '鱼肉']);

/** Picture words up to a level. Two words sharing one emoji can't both appear in a round, so keep the first. */
export function pictureWords(band: number): HSKWord[] {
  const seen = new Set<string>();
  return wordsUpTo(Math.max(3, band)).filter((w) => w.emoji && !NOT_PICTURABLE.has(w.word) && !seen.has(w.emoji) && seen.add(w.emoji));
}

let index: Map<string, HSKWord> | null = null;
export function findWord(text: string): HSKWord | undefined {
  index ??= new Map(wordsUpTo(6).map((w) => [w.word, w]));
  return index.get(text);
}
