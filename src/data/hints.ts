export interface HintData {
  hint1: string; // Pinyin or phonetic/structural clue
  hint2: string; // Full answer / model answer
}

// Curated hints & model answers for specific questions
export const QUESTION_HINTS: Record<string, HintData> = {
  // --- HSK 4 Review 1 - Phần 1 ---
  '其实': { hint1: 'Pinyin: qíshí', hint2: 'Kỳ thực, thực ra, thực tế' },
  '实际': { hint1: 'Pinyin: shíjì', hint2: 'Thực tế, có thật' },
  '及时': { hint1: 'Pinyin: jíshí', hint2: 'Kịp thời, đúng lúc' },
  '即使': { hint1: 'Pinyin: jíshǐ', hint2: 'Cho dù, dù cho, ngay cả khi' },
  '不仅': { hint1: 'Pinyin: bùjǐn', hint2: 'Không những, không chỉ' },
  '不但': { hint1: 'Pinyin: búdàn', hint2: 'Không những, không chỉ' },
  '爱情': { hint1: 'Pinyin: àiqíng', hint2: 'Tình yêu, ái tình' },
  '浪漫': { hint1: 'Pinyin: làngmàn', hint2: 'Lãng mạn' },
  '困难': { hint1: 'Pinyin: kùnnan', hint2: 'Khó khăn, trắc trở' },
  '感动': { hint1: 'Pinyin: gǎndòng', hint2: 'Cảm động, xúc động' },
  '自然': { hint1: 'Pinyin: zìrán', hint2: 'Tự nhiên, thiên nhiên' },
  '原因': { hint1: 'Pinyin: yuányīn', hint2: 'Nguyên nhân, lý do' },
  '吸引': { hint1: 'Pinyin: xīyǐn', hint2: 'Thu hút, lôi cuốn' },
  '互相': { hint1: 'Pinyin: hùxiāng', hint2: 'Lẫn nhau, hỗ tương' },
  '性格': { hint1: 'Pinyin: xìnggé', hint2: 'Tính cách, tính tình' },
  '考虑': { hint1: 'Pinyin: kǎolǜ', hint2: 'Cân nhắc, suy nghĩ, xem xét' },
  '质量': { hint1: 'Pinyin: zhìliàng', hint2: 'Chất lượng' },
  '沙发': { hint1: 'Pinyin: shāfā', hint2: 'Ghế sofa, ghế bành' },
  '葡萄': { hint1: 'Pinyin: pútao', hint2: 'Quả nho, trái nho' },
  '标准': { hint1: 'Pinyin: biāozhǔn', hint2: 'Tiêu chuẩn, chuẩn mực' },
  '管理': { hint1: 'Pinyin: guǎnlǐ', hint2: 'Quản lý, trông coi' },
  '应聘': { hint1: 'Pinyin: yìngpìn', hint2: 'Ứng tuyển, xin việc' },
  '招聘': { hint1: 'Pinyin: zhāopìn', hint2: 'Tuyển dụng, chiêu mộ' },
  '提供': { hint1: 'Pinyin: tígōng', hint2: 'Cung cấp, chu cấp' },
  '提醒': { hint1: 'Pinyin: tíxǐng', hint2: 'Nhắc nhở, cảnh báo' },
  '诚实': { hint1: 'Pinyin: chéngshí', hint2: 'Thành thật, trung thực' },
  '判断': { hint1: 'Pinyin: pànduàn', hint2: 'Phán đoán, nhận định' },

  // --- HSK 4 Review 1 - Phần 2 ---
  'Thậm chí': { hint1: 'Pinyin: shènzhì', hint2: '甚至' },
  'Soi gương': { hint1: 'Pinyin: zhào jìngzi', hint2: '照镜子' },
  'Phù hợp': { hint1: 'Pinyin: fúhé / shìhé', hint2: '符合 / 适合' },
  'Chán nản': { hint1: 'Pinyin: xīn fán / huīxīn', hint2: '心烦 / 灰心' },
  'Bảo đảm': { hint1: 'Pinyin: bǎozhèng', hint2: '保证' },
  'Hiệu quả': { hint1: 'Pinyin: xiàoguǒ', hint2: '效果' },
  'Kiểu dáng': { hint1: 'Pinyin: yàngshi / yàngzi', hint2: '样式 / 样子' },
  'Bất cứ': { hint1: 'Pinyin: rènhé', hint2: '任何' },
  'Tiền mặt': { hint1: 'Pinyin: xiànjīn', hint2: '现金' },
  'Xung quanh': { hint1: 'Pinyin: zhōuwéi', hint2: '周围' },
  'Gặp phải': { hint1: 'Pinyin: yùdào / yùjiàn', hint2: '遇到 / 遇见' },
  'Chuyển khoản': { hint1: 'Pinyin: zhuǎnzhàng', hint2: '转账' },
  'Giao lưu': { hint1: 'Pinyin: jiāoliú', hint2: '交流' },
  'Tuổi tác': { hint1: 'Pinyin: niánlíng', hint2: '年龄' },
  'Quét mã': { hint1: 'Pinyin: sǎomǎ', hint2: '扫码' },
  'Tưởng rằng': { hint1: 'Pinyin: yǐwéi', hint2: '以为' },
  'Đồ dùng trong nhà': { hint1: 'Pinyin: jiājù', hint2: '家具' },
  'Chắc chắn': { hint1: 'Pinyin: kěndìng / yídìng', hint2: '肯定 / 一定' },
  'Hoàn toàn': { hint1: 'Pinyin: wánquán', hint2: '完全' },
  'Thịnh hành': { hint1: 'Pinyin: liúxíng', hint2: '流行' },
  'Vốn dĩ': { hint1: 'Pinyin: běnlái', hint2: '本来' },
  'Kế hoạch': { hint1: 'Pinyin: jìhuà', hint2: '计划' },
  'Kỳ thực': { hint1: 'Pinyin: qíshí', hint2: '其实' },
  'Lộn xộn': { hint1: 'Pinyin: luàn', hint2: '乱' },

  // --- HSK 4 Review 1 - Phần 3 (Hoàn thành câu) ---
  '1. 昨天我______________但是我有急事。（本来）': {
    hint1: 'Cấu trúc: 本来想/打算 + hành động định làm ban đầu',
    hint2: '昨天我本来想去找你 / 昨天我本来打算去买东西，但是我有急事。'
  },
  '2. 还有十五分钟才能开始， _________________________ （以为）': {
    hint1: 'Cấu trúc: 以为 + điều mình tưởng nhầm trước đó',
    hint2: '我还以为已经开始了 / 我以为已经迟到了。'
  },
  '3. 我爸爸喜欢喝甜的饮料___________________________ （而）': {
    hint1: 'Liên từ 而 biểu thị sự tương phản: 而我/而妈妈...',
    hint2: '而我妈妈喜欢喝茶 / 而我却喜欢喝苦咖啡。'
  },
  '4. 她看起来很年轻___________________________ （却）': {
    hint1: 'Phó từ 却 đặt sau chủ ngữ: 其实/实际上却...',
    hint2: '其实却已经四十岁了 / 却非常有工作经验。'
  },
  '5. 有一些人都认为花很多钱可以买到好的东西___________________（实际上）': {
    hint1: '实际上 + sự thật không hẳn như vậy',
    hint2: '实际上并不一定 / 实际上便宜的东西也有质量好的。'
  },
  '6. 这个问题没有你想的那么复杂_________________________（并）': {
    hint1: 'Phó từ 并 nhấn mạnh phủ định: 并不难 / 并不麻烦',
    hint2: '其实并不难解决 / 并不像你想的那么难。'
  },
  '7. 我找了很久，后来才知道________________________ （原来）': {
    hint1: '原来 biểu thị phát hiện ra sự thật bất ngờ',
    hint2: '原来钥匙一直在我的包里 / 原来他已经回家了。'
  },
  '8. 这家酒店的房间很干净， ________________________ （另外）': {
    hint1: '另外 + đặc điểm/lợi thế bổ sung: 另外服务/价格...',
    hint2: '另外服务也非常好 / 另外价格也很合理。'
  },
  '9. 我们今天还是别出差了， ________________________ （再说）': {
    hint1: '再说 + nêu thêm lý do tiếp theo: 再说天气/时间...',
    hint2: '再说外面下大雨呢 / 再说现在时间也来不及了。'
  },
  '10. 我很喜欢看电影________________________ （尤其）': {
    hint1: '尤其是 + thể loại phim/đối tượng yêu thích nhất',
    hint2: '尤其是中国电影 / 尤其是动作电影。'
  },

  // --- HSK 4 Review 1 - Phần 4 (Sắp xếp câu) ---
  '1. 我 / 他的意思 / 终于 / 理解了': {
    hint1: 'Cấu trúc: S + 终于 + V + O',
    hint2: '我终于理解了他的意思。'
  },
  '2. 这家饭店 / 味道 / 的 / 非常好': {
    hint1: 'Cấu trúc: Định ngữ + 的 + Danh từ + Tính từ',
    hint2: '这家饭店的味道非常好。'
  },
  '3. 我们 / 首先 / 了解这个问题 / 要': {
    hint1: 'Cấu trúc: S + 首先 + 要 + V-O',
    hint2: '我们首先要了解这个问题。'
  },
  '4. 这份工作 / 虽然 / 但是也有一些缺点 / 有很多优点': {
    hint1: 'Cặp liên từ: 虽然...但是...',
    hint2: '这份工作虽然有很多优点，但是也有一些缺点。'
  },
  '5. 我 / 接受 / 这样 / 不能 / 结果 / 的': {
    hint1: 'Cấu trúc: S + 不能 + 接受 + 这样的 + 结果',
    hint2: '我不能接受这样的结果。'
  },
  '6. 她的生活 / 发生了 / 最近 / 很大的改变': {
    hint1: 'Cấu trúc: Thời gian + S + 发生了 + 改变',
    hint2: '最近她的生活发生了很大的改变。'
  },
  '7. 把 / 我 / 这本杂志 / 朋友 / 寄给 / 想': {
    hint1: 'Câu chữ 把: S + 想 + 把 + O + 寄给 + Người',
    hint2: '我想把这本杂志寄给朋友。'
  },
  '8. 这张票 / 浪费的 / 是 / 不需要花钱': {
    hint1: 'Câu vị ngữ nhấn mạnh: 这张票是不需要花钱...',
    hint2: '这张票是不需要花钱的 / 浪费这张票是可惜的。'
  },
  '9. 逛街 / 她 / 丈夫 / 陪 / 昨晚': {
    hint1: 'Cấu trúc: Thời gian + S + 陪 + Người + Đi đâu',
    hint2: '昨晚丈夫陪她逛街。 / 她昨晚陪丈夫逛街。'
  },
  '10. 正式 / 这家公司 / 发布了 / 新的广告': {
    hint1: 'Cấu trúc: S + 正式 + 发布了 + O',
    hint2: '这家公司正式发布了新的广告。'
  },

  // --- HSK 4 Review 1 - Phần 5 (Đặt câu) ---
  '1. 约会 (hẹn hò)': {
    hint1: 'Pinyin: yuēhuì (hẹn hò, cuộc hẹn)',
    hint2: '今天晚上我和男朋友有一个浪漫的约会。'
  },
  '2. 打折 (giảm giá)': {
    hint1: 'Pinyin: dǎzhé (giảm giá, khuyến mãi)',
    hint2: '商场正在打折，很多衣服都很便宜。'
  },
  '3. 收入 (thu nhập)': {
    hint1: 'Pinyin: shōurù (thu nhập tiền bạc)',
    hint2: '他的工作很努力，每个月的收入都很高。'
  },
  '4. 乱 (lộn xộn)': {
    hint1: 'Pinyin: luàn (bừa bộn, lộn xộn, lung tung)',
    hint2: '你的房间太乱了，快点收拾一下吧。'
  },
  '5. 负责 (phụ trách)': {
    hint1: 'Pinyin: fùzé (chịu trách nhiệm, phụ trách)',
    hint2: '王老师负责我们班的汉语口语课。'
  },

  // --- HSK 4 Review 2 - Phần 1 ---
  '咳嗽': { hint1: 'Pinyin: késou', hint2: 'Bị ho, tiếng ho' },
  '感冒': { hint1: 'Pinyin: gǎnmào', hint2: 'Cảm cúm, bị cảm' },
  '发烧': { hint1: 'Pinyin: fāshāo', hint2: 'Phát sốt, bị sốt' },
  '肚子疼': { hint1: 'Pinyin: dùzi téng', hint2: 'Đau bụng' },
  '打扰': { hint1: 'Pinyin: dǎrǎo', hint2: 'Làm phiền, quấy rầy' },
  '麻烦': { hint1: 'Pinyin: máfan', hint2: 'Phiền toái, phiền phức, làm phiền' },
  '果汁': { hint1: 'Pinyin: guǒzhī', hint2: 'Nước ép trái cây, nước hoa quả' },
  '袜子': { hint1: 'Pinyin: wàzi', hint2: 'Tất, đôi vớ' },
  '竟然': { hint1: 'Pinyin: jìngrán', hint2: 'Lại, mà lại, vậy mà (bất ngờ)' },
  '售货员': { hint1: 'Pinyin: shòuhuòyuán', hint2: 'Nhân viên bán hàng' },
  '西红柿': { hint1: 'Pinyin: xīhóngshì', hint2: 'Cà chua' },
  '百分之': { hint1: 'Pinyin: bǎifēnzhī', hint2: 'Phần trăm (%)' },
  '免费送货': { hint1: 'Pinyin: miǎnfèi sònghuò', hint2: 'Giao hàng miễn phí, freeship' },
  '好处': { hint1: 'Pinyin: hǎochu', hint2: 'Lợi ích, điều tốt, điểm hay' },
  '效果': { hint1: 'Pinyin: xiàoguǒ', hint2: 'Hiệu quả, kết quả mang lại' },
  '历史': { hint1: 'Pinyin: lìshǐ', hint2: 'Lịch sử' },
  '奇怪': { hint1: 'Pinyin: qíguài', hint2: 'Kỳ lạ, lạ lùng, kỳ quặc' },
  '特点': { hint1: 'Pinyin: tèdiǎn', hint2: 'Đặc điểm, nét đặc trưng' },
  '值得': { hint1: 'Pinyin: zhíde', hint2: 'Xứng đáng, đáng giá' },
  '轻': { hint1: 'Pinyin: qīng', hint2: 'Nhẹ, không nặng' },
  '方面': { hint1: 'Pinyin: fāngmiàn', hint2: 'Phương diện, mặt, khía cạnh' },
  '活动': { hint1: 'Pinyin: huódòng', hint2: 'Hoạt động, sự kiện' },
  '修理': { hint1: 'Pinyin: xiūlǐ', hint2: 'Sửa chữa, tu sửa' },
  '重': { hint1: 'Pinyin: zhòng', hint2: 'Nặng, quan trọng' },
  '免费': { hint1: 'Pinyin: miǎnfèi', hint2: 'Miễn phí, không lấy tiền' },
  '浪费': { hint1: 'Pinyin: làngfèi', hint2: 'Lãng phí' },
  '职员': { hint1: 'Pinyin: zhíyuán', hint2: 'Nhân viên, viên chức' },
  '流血': { hint1: 'Pinyin: liúxiě / liúxuè', hint2: 'Chảy máu' },
  '气候': { hint1: 'Pinyin: qìhòu', hint2: 'Khí hậu' },
  '空气': { hint1: 'Pinyin: kōngqì', hint2: 'Không khí' },

  // --- HSK 4 Review 2 - Phần 2 ---
  'Dự đoán': { hint1: 'Pinyin: yùcè / gūjì', hint2: '预测 / 估计' },
  'Nghiêm trọng': { hint1: 'Pinyin: yánzhòng', hint2: '严重' },
  'Nghiêm khắc': { hint1: 'Pinyin: yángé', hint2: '严格' },
  'Cửa sổ': { hint1: 'Pinyin: chuānghu', hint2: '窗户' },
  'Rèm cửa': { hint1: 'Pinyin: chuānglián', hint2: '窗帘' },
  'Hút thuốc': { hint1: 'Pinyin: chōuyān', hint2: '抽烟' },
  'Bật lửa': { hint1: 'Pinyin: dǎhuǒjī', hint2: '打火机' },
  'Đẹp trai': { hint1: 'Pinyin: shuài', hint2: '帅' },
  'Xuất hiện': { hint1: 'Pinyin: chūxiàn', hint2: '出现' },
  'Phát sinh': { hint1: 'Pinyin: fāshēng', hint2: '发生' },
  'Hối hận': { hint1: 'Pinyin: hòuhuǐ', hint2: '后悔' },
  'Phản đối': { hint1: 'Pinyin: fǎnduì', hint2: '反对' },
  'Phản ánh': { hint1: 'Pinyin: fǎnyìng', hint2: '反映' },
  'Không kịp': { hint1: 'Pinyin: láibují', hint2: '来不及' },
  'Bác sĩ': { hint1: 'Pinyin: dàifu / yīshēng', hint2: '大夫 / 医生' },
  'Thực vật': { hint1: 'Pinyin: zhíwù', hint2: '植物' },
  'Sinh vật': { hint1: 'Pinyin: shēngwù', hint2: '生物' },
  'Động vật': { hint1: 'Pinyin: dòngwù', hint2: '动物' },
  'Vượt quá': { hint1: 'Pinyin: chāoguò', hint2: '超过' },
  'Tản bộ': { hint1: 'Pinyin: sànbù', hint2: '散步' },
  'Đi bộ': { hint1: 'Pinyin: zǒulù', hint2: '走路' },
  'Chạy bộ': { hint1: 'Pinyin: pǎobù', hint2: '跑步' },
  'Nghiên cứu': { hint1: 'Pinyin: yánjiū', hint2: '研究' },
  'Phát hiện': { hint1: 'Pinyin: fāxiàn', hint2: '发现' },
  'Ám chỉ': { hint1: 'Pinyin: zhǐ / ànzhǐ', hint2: '指 / 暗指' },
  'Tinh thần': { hint1: 'Pinyin: jīngshén', hint2: '精神' },
  'Giáo sư': { hint1: 'Pinyin: jiàoshòu', hint2: '教授' },
  'Giải thích': { hint1: 'Pinyin: jiěshì', hint2: '解释' },
  'Con số': { hint1: 'Pinyin: shùzì', hint2: '数字' },
  'Nếu như': { hint1: 'Pinyin: yàoshi / rúguǒ', hint2: '要是 / 如果' },

  // --- HSK 4 Review 2 - Phần 3 (Hoàn thành câu) ---
  '1. 我的男朋友_____________________________________ （既/ 又）': {
    hint1: 'Cấu trúc: 既 + Tính từ 1 + 又 + Tính từ 2 (vừa... vừa...)',
    hint2: '我的男朋友既聪明又帅气。 / 我的男朋友既热情又幽默。'
  },
  '2. _________________________________就 8 点在那里了（要是）': {
    hint1: 'Cấu trúc: 要是 + giả định (Nếu như...)',
    hint2: '要是你不迟到的话，我们 / 要是他早一点出发，'
  },
  '3. 我弟弟_____________________________________让我帮他做（指）': {
    hint1: 'Cấu trúc: 指着 + đối tượng (chỉ vào bài tập / chiếc xe...)',
    hint2: '我弟弟指着那道难题 / 我弟弟指着作业本'
  },
  '4. 他对这个地方非常熟悉__________________________________（估计）': {
    hint1: 'Cấu trúc: 估计 + phán đoán (ước chừng / có lẽ)',
    hint2: '我估计他以前在这里住过很多年。 / 估计他来过很多次。'
  },
  '5. 对不起_______________________________________（来不及）': {
    hint1: 'Cấu trúc: 来不及 + hành động (không kịp làm gì)',
    hint2: '对不起，今天的会议我已经来不及参加了。 / 对不起，现在时间来不及了。'
  },
  '6. 我开始做了一个减肥的计划，每天___________________________（散散步）': {
    hint1: 'Gợi ý: 晚饭后 / 去公园 + 散散步',
    hint2: '每天晚饭后都去公园散散步。 / 每天都坚持去操场散散步。'
  },
  '7. 我觉得学这门课______________________________________（值得）': {
    hint1: 'Cấu trúc: 非常/很 + 值得 (rất xứng đáng)',
    hint2: '我觉得学这门课非常值得，能学到很多实用的知识。'
  },
  '8. 妈妈逛街，买了很多东西___________________________________（其中）': {
    hint1: 'Cấu trúc: 其中 + phần chi tiết (trong đó có...)',
    hint2: '其中大部分是给我买的新衣服。 / 其中包括水果和蔬菜。'
  },
  '9. 我爸爸喜欢_______________________________________（例如）': {
    hint1: 'Cấu trúc: 例如 + liệt kê sở thích',
    hint2: '我爸爸喜欢很多球类运动，例如乒乓球和篮球。'
  },
  '10. 这首歌很好听______________________________________（竟然）': {
    hint1: 'Phó từ 竟然 diễn tả ngạc nhiên (không ngờ lại...)',
    hint2: '竟然是他自己创作出来的。 / 我竟然听得感动得流泪了。'
  },
  '11. 200 是___________________________________________（倍）': {
    hint1: 'Cấu trúc số lượng: A 是 B 的 X 倍',
    hint2: '200 是 100 的两倍。 / 200 是 50 的四倍。'
  },
  '12. 今天我学__________________________________________（百分之）': {
    hint1: 'Cấu trúc: 百分之 + số (phần trăm %)',
    hint2: '今天我学了这本书的百分之八十。 / 今天任务完成了百分之百。'
  },

  // --- Paragraph / Passage Translations ---
  '其实，买东西不一定要买最贵的，而应该买最合适的。很多人以为只要价格贵，质量就一定好，实际上并不完全是这样。买衣服的时候，除了看颜色和样式以外，更重要的是看质量和穿着是否舒服。': {
    hint1: 'Từ khóa: 其实 (thực ra), 合适 (phù hợp), 以为 (tưởng rằng), 实际上 (thực tế), 除了...以外 (ngoài... ra), 质量 (chất lượng), 舒服 (thoải mái).',
    hint2: 'Thực ra, mua đồ không nhất thiết phải mua thứ đắt nhất, mà nên mua thứ phù hợp nhất. Rất nhiều người tưởng rằng cứ giá đắt thì chất lượng chắc chắn tốt, thực tế không hoàn toàn là như vậy. Khi mua quần áo, ngoài việc xem màu sắc và kiểu dáng ra, điều quan trọng hơn là xem chất lượng và mặc có thoải mái hay không.'
  },
  '抽烟对身体一点儿好处也没有。很多人生病以后才开始后悔，想要戒烟，但往往已经对健康造成了严重的影响。如果平时多参加体育锻炼，多喝水，多吃新鲜水果和蔬菜，不仅能预防感冒，还能让心情更加愉快。': {
    hint1: 'Từ khóa: 抽烟 (hút thuốc), 好处 (lợi ích), 后悔 (hối hận), 戒烟 (cai thuốc), 严重 (nghiêm trọng), 锻炼 (rèn luyện), 预防 (phòng ngừa), 愉快 (vui vẻ).',
    hint2: 'Hút thuốc không có một chút lợi ích nào cho cơ thể. Rất nhiều người sau khi đổ bệnh mới bắt đầu hối hận, muốn cai thuốc, nhưng thường đã gây ảnh hưởng nghiêm trọng tới sức khỏe. Nếu bình thường chăm chỉ tập luyện thể thao, uống nhiều nước, ăn nhiều hoa quả và rau tươi, không những có thể phòng ngừa cảm cúm mà còn giúp tâm trạng vui vẻ hơn.'
  },

  // --- HSK 2/3/4 Sắp xếp câu (Ôn tập bài 1-8) ---
  '我/ 适应这里的/ 还不太/ 气候': {
    hint1: 'Xác định: Chủ ngữ (我) -> Phó từ (还不太) -> Động từ (适应) -> Tân ngữ (这里的气候)',
    hint2: '我还不太适应这里的气候。'
  },
  '那位病人/ 严重/ 的/ 情况/ 吗': {
    hint1: 'Xác định: Cụm danh từ chủ ngữ (那位病人的情况) + Vị ngữ tính từ (严重) + 吗?',
    hint2: '那位病人的情况严重吗？'
  },
  '离大使馆/ 友谊宾馆/ 远/ 吗': {
    hint1: 'Cấu trúc cự ly: A 离 B + Tính từ (远/近) + 吗?',
    hint2: '友谊宾馆离大使馆远吗？'
  },
  '司机师傅/ 对/ 那位/ 非常熟悉/ 这儿': {
    hint1: 'Cấu trúc giới từ: Chủ ngữ (那位司机师傅) + 对... (对这儿) + Vị ngữ (非常熟悉)',
    hint2: '那位司机师傅对这儿非常熟悉。'
  },
  '愉快/ 她们/ 聊得/ 非常/ 俩': {
    hint1: 'Bổ ngữ trạng thái: Chủ ngữ (她们俩) + Động từ (聊) + 得 + Mức độ (非常愉快)',
    hint2: '她们俩聊得非常愉快。'
  },
  '消息后/ 这个伤心地/ 她听到/ 哭了': {
    hint1: 'Trạng ngữ thời gian và phương thức: Chủ ngữ (她) + Thời gian (听到这个消息后) + Trạng từ (伤心地) + Động từ (哭了)',
    hint2: '她听到这个消息后伤心地哭了。'
  },
  '这场/ 赢/ 比赛/ 非常漂亮/ 得': {
    hint1: 'Bổ ngữ trạng thái: Tân ngữ đứng đầu (这场比赛) + Động từ (赢) + 得 + Mức độ (非常漂亮)',
    hint2: '这场比赛赢得非常漂亮。'
  },
  '弟弟紧张/ 一身汗/ 得/ 出了': {
    hint1: 'Bổ ngữ trình độ/mức độ: Chủ ngữ (弟弟) + Tính từ (紧张) + 得 + Động tân bổ ngữ (出了一身汗)',
    hint2: '弟弟紧张得出了一身汗。'
  }
};

// Generic helper function to retrieve Hint 1 and Hint 2 for any question
export function getQuestionHint(questionText: string, sectionType?: string): HintData {
  const trimmed = questionText.trim();
  
  // 1. Direct match
  if (QUESTION_HINTS[trimmed]) {
    return QUESTION_HINTS[trimmed];
  }

  // 2. Normalized match (without numbers like "1. ")
  const cleanText = trimmed.replace(/^\d+[\.\s、]+/, '').trim();
  if (QUESTION_HINTS[cleanText]) {
    return QUESTION_HINTS[cleanText];
  }

  // 2b. Normalized slash spacing (e.g. "我/ 适应这里的" vs "我 / 适应这里的")
  const normalizedSlash = cleanText.replace(/\s*\/\s*/g, '/ ');
  if (QUESTION_HINTS[normalizedSlash]) {
    return QUESTION_HINTS[normalizedSlash];
  }

  // 3. Fallback based on section type
  if (sectionType === 'translate_vi') {
    return {
      hint1: `💡 Gợi ý: Tra cứu cách đọc Hán tự "${cleanText}"`,
      hint2: `🎯 Đáp án tham khảo: Nghĩa tiếng Việt của "${cleanText}"`
    };
  }

  if (sectionType === 'translate_zh') {
    return {
      hint1: `💡 Gợi ý: Chuyển dịch nghĩa "${cleanText}" sang tiếng Trung HSK`,
      hint2: `🎯 Đáp án tham khảo: Hán tự tương ứng với "${cleanText}"`
    };
  }

  if (sectionType === 'reorder') {
    return {
      hint1: '💡 Gợi ý: Xác định Chủ ngữ -> Thời gian/Địa điểm -> Trạng từ -> Động từ -> Tân ngữ',
      hint2: `🎯 Đáp án: Ghép các từ theo trật tự câu hoàn chỉnh.`
    };
  }

  if (sectionType === 'fill_blank' || sectionType === 'make_sentence') {
    return {
      hint1: '💡 Gợi ý: Chú ý từ trong ngoặc đơn và cấu trúc ngữ pháp tương ứng.',
      hint2: '🎯 Đáp án mẫu: Đặt câu logic, đủ chủ ngữ vị ngữ và đúng ngữ pháp.'
    };
  }

  if (sectionType === 'translate_passage') {
    return {
      hint1: '💡 Gợi ý: Chú ý liên từ nối câu, các cấu trúc ngữ pháp HSK trọng tâm và mạch văn toàn đoạn.',
      hint2: '🎯 Bản dịch mẫu: Dịch thoát nghĩa, tự nhiên và sát nghĩa ngữ cảnh đoạn văn.'
    };
  }

  if (sectionType === 'reading') {
    return {
      hint1: '💡 Gợi ý: Đọc kỹ từng câu trong đoạn văn để tìm ý chính và từ khóa tương ứng.',
      hint2: '🎯 Đáp án: Trả lời hoặc tóm tắt ý chính của đoạn văn.'
    };
  }

  return {
    hint1: '💡 Gợi ý: Đọc kỹ yêu cầu câu hỏi và từ gợi ý.',
    hint2: '🎯 Đáp án: Trả lời câu hỏi hoàn chỉnh.'
  };
}
