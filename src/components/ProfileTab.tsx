import { useState, useEffect } from 'react';
import { User, Word } from '../types';
import { db } from '../firebase';
import { doc, updateDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, parseISO } from 'date-fns';
import { calculateUserBadges, UserBadgeProgress, UserLevelInfo } from '../data/badgeService';
import { GameRecord } from '../data/hskService';
import { Award, Trophy, Star, Sparkles, Gamepad2, Flame, BookOpen } from 'lucide-react';

export default function ProfileTab({ user, setUser }: { user: User, setUser: (u: User) => void }) {
  const [hskLevel, setHskLevel] = useState(user.hskLevel || 'HSK 1');
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<{date: string, count: number}[]>([]);
  const [levelInfo, setLevelInfo] = useState<UserLevelInfo | null>(null);
  const [badges, setBadges] = useState<UserBadgeProgress[]>([]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (user.role === 'student') {
        const wordsRef = collection(db, 'words');
        const q = query(wordsRef, where('userId', '==', user.id));
        const snap = await getDocs(q);
        const userWords: Word[] = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        
        const counts: Record<string, number> = {};
        
        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
          const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
          counts[d] = 0;
        }

        userWords.forEach(data => {
          if (counts[data.date] !== undefined) {
            counts[data.date]++;
          }
        });

        const chartData = Object.keys(counts).map(date => ({
          date: format(parseISO(date), 'dd/MM'),
          count: counts[date]
        }));
        
        setStats(chartData);

        // Fetch game records to calculate badges and level
        const recsRef = collection(db, 'game_records');
        const recsQ = query(recsRef, where('studentId', '==', user.id), limit(50));
        const recsSnap = await getDocs(recsQ);
        const gameRecs = recsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as GameRecord[];

        const calculated = calculateUserBadges(userWords, gameRecs);
        setLevelInfo(calculated.levelInfo);
        setBadges(calculated.badges);
      }
    };
    fetchUserData();
  }, [user.id, user.role]);

  const handleSaveHsk = async () => {
    setSaving(true);
    try {
      const userRef = doc(db, 'users', user.id);
      await updateDoc(userRef, { hskLevel });
      setUser({ ...user, hskLevel });
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  const unlockedBadges = badges.filter(b => b.isUnlocked);

  return (
    <div className="space-y-6">
      {/* Top Profile Card */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <img src={user.photoURL || 'https://via.placeholder.com/150'} alt="Avatar" className="h-20 w-20 rounded-2xl border-2 border-orange-200 object-cover shadow-xs" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-black text-stone-800">{user.displayName}</h2>
              {levelInfo && (
                <span className="rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-xs font-black">
                  Cấp {levelInfo.level}
                </span>
              )}
            </div>
            <p className="text-sm text-stone-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                {user.role === 'teacher' ? 'Giáo viên' : 'Học viên'}
              </span>
              {levelInfo && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                  <Star size={12} className="text-amber-500 fill-amber-500" />
                  {levelInfo.title}
                </span>
              )}
            </div>
          </div>
        </div>

        {levelInfo && (
          <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 p-4 border border-orange-200/70 text-right self-start sm:self-auto min-w-[160px]">
            <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">Tổng Kinh Nghiệm</span>
            <p className="text-2xl font-black text-orange-600">{levelInfo.currentXP.toLocaleString()} <span className="text-xs text-orange-800">XP</span></p>
            <p className="text-[11px] text-stone-500 font-medium">{unlockedBadges.length} / {badges.length} huy hiệu</p>
          </div>
        )}
      </div>

      {/* Badges & Achievements Highlight (For Students) */}
      {user.role === 'student' && levelInfo && (
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Award size={18} className="text-amber-500" />
              Bộ Sưu Tập Huy Hiệu Của Bạn ({unlockedBadges.length}/{badges.length})
            </h3>
            <span className="text-xs text-stone-500 font-medium">Đua top & rèn luyện từ vựng</span>
          </div>

          {unlockedBadges.length === 0 ? (
            <div className="rounded-2xl bg-stone-50 p-6 text-center border border-dashed border-stone-200 text-stone-500 text-sm">
              <Award size={32} className="mx-auto mb-2 text-stone-300" />
              Bạn chưa mở khóa huy hiệu nào. Hãy tham gia <strong className="text-orange-600">Trò chơi học từ</strong> và thêm từ mới để nhận huy hiệu đầu tiên!
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {unlockedBadges.map(b => (
                <div
                  key={b.id}
                  className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-orange-50/40 to-yellow-50/50 p-3 shadow-xs"
                >
                  <span className="text-2xl">{b.icon}</span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-stone-900">{b.title}</p>
                    <p className="text-[10px] text-amber-700 font-semibold">+{b.xpReward} XP</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-bold text-stone-800">Thông tin học tập</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-500">Số buổi đã học</label>
              <p className="text-xl font-bold text-stone-800">{user.lessonsCount}</p>
            </div>
            
            {user.role === 'student' && (
              <div>
                <label className="block text-sm font-medium text-stone-500">Cấp độ HSK</label>
                <div className="mt-1 flex gap-2">
                  <select 
                    value={hskLevel} 
                    onChange={(e) => setHskLevel(e.target.value)}
                    className="block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 sm:text-sm"
                  >
                    {['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6'].map(lvl => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                  <button 
                    onClick={handleSaveHsk}
                    disabled={saving || hskLevel === user.hskLevel}
                    className="rounded-md bg-orange-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 disabled:opacity-50"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            )}
            
            {user.role === 'student' && (
              <div>
                <label className="block text-sm font-medium text-stone-500">Đánh giá của giáo viên</label>
                <p className="mt-1 rounded-md bg-stone-50 p-3 text-stone-700 italic">
                  {user.evaluation || "Chưa có đánh giá nào."}
                </p>
              </div>
            )}
          </div>
        </div>

        {user.role === 'student' && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-bold text-stone-800">Tiến độ từ vựng (7 ngày qua)</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="date" tick={{fontSize: 12}} />
                  <YAxis tick={{fontSize: 12}} allowDecimals={false} />
                  <Tooltip cursor={{fill: '#f5f5f4'}} />
                  <Bar dataKey="count" fill="#ea580c" radius={[4, 4, 0, 0]} name="Từ mới" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

