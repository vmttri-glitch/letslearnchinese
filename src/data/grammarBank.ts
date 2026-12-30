export interface GrammarItem {
  band: number;
  /** ___ marks the gap */
  zh: string;
  vi: string;
  options: [string, string, string, string];
  /** options[0] is always the right one; it is shuffled before display */
  point: string;
}

const g = (band: number, zh: string, vi: string, options: GrammarItem['options'], point: string): GrammarItem => ({ band, zh, vi, options, point });

export const GRAMMAR: GrammarItem[] = [
  g(1, '你是老师___？', 'Bạn là giáo viên phải không?', ['吗', '呢', '的', '了'], '吗 đặt cuối câu để biến câu trần thuật thành câu hỏi có/không.'),
  g(1, '这是我___书。', 'Đây là sách của tôi.', ['的', '了', '吗', '在'], '的 nối người sở hữu với vật sở hữu.'),
  g(1, '我有三___苹果。', 'Tôi có ba quả táo.', ['个', '本', '岁', '点'], 'Giữa số và danh từ phải có lượng từ. 个 là lượng từ phổ biến nhất.'),
  g(1, '他___在家，他去学校了。', 'Anh ấy không ở nhà, anh ấy đến trường rồi.', ['不', '吗', '很', '都'], '不 phủ định động từ và tính từ ở hiện tại.'),
  g(1, '我___有哥哥。', 'Tôi không có anh trai.', ['没', '不', '很', '太'], '有 chỉ phủ định bằng 没: 没有.'),
  g(1, '爸爸___医院工作。', 'Bố làm việc ở bệnh viện.', ['在', '是', '有', '和'], '在 + địa điểm đứng trước động từ.'),
  g(1, '我很好，你___？', 'Tôi khỏe, còn bạn?', ['呢', '吗', '的', '了'], '呢 hỏi ngược lại cùng một nội dung.'),
  g(1, '你___说汉语吗？', 'Bạn biết nói tiếng Trung không?', ['会', '是', '在', '很'], '会 chỉ khả năng có được nhờ học.'),

  g(2, '我去___北京，那里很漂亮。', 'Tôi từng đến Bắc Kinh, nơi đó rất đẹp.', ['过', '着', '吧', '得'], 'Động từ + 过 chỉ trải nghiệm đã từng có.'),
  g(2, '今天___昨天冷。', 'Hôm nay lạnh hơn hôm qua.', ['比', '跟', '从', '对'], 'A 比 B + tính từ: so sánh hơn.'),
  g(2, '因为下雨，___我没去跑步。', 'Vì trời mưa nên tôi không đi chạy bộ.', ['所以', '但是', '如果', '虽然'], '因为…所以…: vì… nên…'),
  g(2, '他汉语说___很好。', 'Anh ấy nói tiếng Trung rất tốt.', ['得', '的', '地', '了'], 'Động từ + 得 + bổ ngữ trạng thái: đánh giá hành động.'),
  g(2, '我正在做饭___，等一下。', 'Tôi đang nấu cơm, đợi một chút.', ['呢', '过', '吗', '比'], '正在…呢 diễn tả hành động đang diễn ra.'),
  g(2, '___我家到学校很近。', 'Từ nhà tôi đến trường rất gần.', ['从', '离', '往', '向'], '从…到…: từ… đến…'),
  g(2, '虽然很累，___我很高兴。', 'Tuy rất mệt nhưng tôi rất vui.', ['但是', '所以', '因为', '还是'], '虽然…但是…: tuy… nhưng…'),
  g(2, '别说话___，大家在考试。', 'Đừng nói chuyện nữa, mọi người đang thi.', ['了', '过', '着', '得'], '别…了: đừng… nữa.'),

  g(3, '请___门关上。', 'Hãy đóng cửa lại.', ['把', '被', '让', '给'], '把 đưa tân ngữ lên trước động từ để nhấn mạnh kết quả xử lý.'),
  g(3, '我的蛋糕___弟弟吃了。', 'Bánh của tôi bị em trai ăn mất rồi.', ['被', '把', '对', '为'], '被 dùng trong câu bị động.'),
  g(3, '他一边吃饭，___看电视。', 'Anh ấy vừa ăn cơm vừa xem tivi.', ['一边', '一起', '一直', '一定'], '一边…一边…: hai hành động cùng lúc.'),
  g(3, '天气越来___冷了。', 'Thời tiết càng ngày càng lạnh.', ['越', '更', '很', '最'], '越来越 + tính từ: càng ngày càng.'),
  g(3, '墙上挂___一张地图。', 'Trên tường treo một tấm bản đồ.', ['着', '过', '得', '地'], 'Động từ + 着 chỉ trạng thái đang duy trì.'),
  g(3, '只要努力，___能学好汉语。', 'Chỉ cần cố gắng là học tốt được tiếng Trung.', ['就', '才', '也', '还'], '只要…就…: chỉ cần… là…'),
  g(3, '我一到家___给你打电话。', 'Tôi vừa về đến nhà sẽ gọi cho bạn ngay.', ['就', '才', '再', '又'], '一…就…: vừa… là… ngay.'),
  g(3, '你想喝茶___喝咖啡？', 'Bạn muốn uống trà hay cà phê?', ['还是', '或者', '但是', '而且'], '还是 dùng trong câu hỏi lựa chọn, 或者 dùng trong câu trần thuật.'),

  g(4, '___明天下雨，我们也要去。', 'Dù mai mưa chúng ta vẫn phải đi.', ['即使', '因为', '不但', '由于'], '即使…也…: cho dù… cũng…'),
  g(4, '他不仅会唱歌，___会跳舞。', 'Anh ấy không chỉ biết hát mà còn biết nhảy.', ['而且', '但是', '否则', '于是'], '不仅…而且…: không những… mà còn…'),
  g(4, '快点儿走，___就迟到了。', 'Đi nhanh lên, nếu không sẽ muộn đấy.', ['否则', '然后', '而且', '甚至'], '否则: nếu không thì.'),
  g(4, '___你怎么说，他都不听。', 'Cho dù bạn nói thế nào anh ấy cũng không nghe.', ['无论', '尽管', '既然', '即使'], '无论 + từ để hỏi…都…: bất kể.'),
  g(4, '___你来了，就一起吃饭吧。', 'Đã đến rồi thì cùng ăn cơm đi.', ['既然', '虽然', '无论', '否则'], '既然…就…: đã… thì…'),
  g(4, '这件事___他来说很简单。', 'Việc này đối với anh ấy rất đơn giản.', ['对', '跟', '向', '把'], '对…来说: đối với… mà nói.'),
  g(4, '___天气太热，比赛取消了。', 'Do thời tiết quá nóng, trận đấu bị hủy.', ['由于', '为了', '尽管', '关于'], '由于 nêu nguyên nhân, thường đứng đầu câu.'),
  g(4, '他连早饭___没吃就走了。', 'Anh ấy đến bữa sáng cũng chưa ăn đã đi rồi.', ['都', '才', '就', '再'], '连…都/也…: đến cả… cũng…'),

  g(5, '与其在家等，___出去找他。', 'Thay vì ở nhà đợi, chi bằng ra ngoài tìm anh ấy.', ['不如', '不但', '不仅', '不管'], '与其…不如…: thay vì… chi bằng…'),
  g(5, '他___放弃工作，也不愿意骗人。', 'Anh ấy thà bỏ việc chứ không muốn lừa người.', ['宁可', '即便', '除非', '哪怕'], '宁可…也不…: thà… chứ không…'),
  g(5, '___你亲自去，他才会同意。', 'Trừ khi bạn đích thân đi, anh ấy mới đồng ý.', ['除非', '假如', '既然', '即使'], '除非…才…: trừ khi… mới…'),
  g(5, '这种方法___提高效率。', 'Phương pháp này giúp nâng cao hiệu suất.', ['有助于', '来自于', '不至于', '相当于'], '有助于: có ích cho, giúp cho.'),
  g(5, '___目前的情况来看，问题不大。', 'Xét từ tình hình hiện tại, vấn đề không lớn.', ['从', '对', '于', '把'], '从…来看: xét từ góc độ…'),
  g(5, '他一方面要工作，___要照顾孩子。', 'Anh ấy một mặt phải làm việc, mặt khác phải chăm con.', ['另一方面', '一方', '另外一个', '一面子'], '一方面…另一方面…: một mặt… mặt khác…'),
  g(5, '请按照说明书___操作。', 'Hãy thao tác theo hướng dẫn sử dụng.', ['进行', '实行', '举行', '发行'], '进行 + động từ hai âm tiết: tiến hành.'),
  g(5, '这个城市以美食___。', 'Thành phố này nổi tiếng nhờ ẩm thực.', ['著名', '名字', '出名字', '有名声的'], '以…著名: nổi tiếng nhờ…'),

  g(6, '他的成功___于长期的努力。', 'Thành công của anh ấy là nhờ nỗ lực lâu dài.', ['归功', '归还', '归纳', '归来'], '归功于: quy công cho, nhờ vào.'),
  g(6, '这本书___内容丰富，而且语言生动。', 'Cuốn sách này không những nội dung phong phú mà ngôn ngữ còn sinh động.', ['不但', '哪怕', '除非', '宁可'], '不但…而且…: không những… mà còn…'),
  g(6, '事情已经到了不可收拾的___。', 'Sự việc đã đến mức không thể cứu vãn.', ['地步', '地位', '地带', '地势'], '到了…的地步: đến mức…'),
  g(6, '他说得太快，___没有人听懂。', 'Anh ấy nói quá nhanh, đến nỗi không ai nghe hiểu.', ['以致', '以免', '以便', '以及'], '以致 dẫn ra kết quả xấu ngoài mong muốn.'),
  g(6, '请提前通知大家，___耽误时间。', 'Hãy báo trước cho mọi người để khỏi lỡ thời gian.', ['以免', '以致', '以至', '以为'], '以免: để tránh.'),
  g(6, '___困难多大，我们都要坚持下去。', 'Bất kể khó khăn lớn đến đâu, chúng ta đều phải kiên trì.', ['不论', '不料', '不免', '不妨'], '不论…都…: bất kể.'),
  g(6, '你___试一试，也许会成功。', 'Bạn cứ thử xem, biết đâu lại thành công.', ['不妨', '不禁', '不愧', '不料'], '不妨: không ngại gì mà không, cứ thử.'),
  g(6, '听到这个消息，她___流下了眼泪。', 'Nghe tin này, cô ấy không kìm được nước mắt.', ['不禁', '不妨', '不顾', '不愧'], '不禁: không kìm được.'),
];
