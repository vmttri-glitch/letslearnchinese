import { useState, useEffect, useRef } from 'react';
import { User, Word } from '../types';
import { db, auth } from '../firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { Camera, Plus, Trash2, Edit2, Loader2 } from 'lucide-react';

export default function VocabularyTab({ user }: { user: User }) {
  const [words, setWords] = useState<Word[]>([]);
  const [studentsMap, setStudentsMap] = useState<Record<string, string>>({});
  const [selectedStudent, setSelectedStudent] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [scanning, setScanning] = useState(false);
  
  // New word state
  const [word, setWord] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  
  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [teacherExample, setTeacherExample] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchWords();
  }, [user, selectedStudent]);

  const fetchWords = async () => {
    setLoading(true);
    
    // Fetch students mapping for teacher
    let userNames: Record<string, string> = {};
    if (user.role === 'teacher') {
      const usersRef = collection(db, 'users');
      const qUsers = query(usersRef, where('role', '==', 'student'));
      const snapUsers = await getDocs(qUsers);
      snapUsers.docs.forEach(doc => {
        const u = doc.data();
        userNames[doc.id] = u.displayName || 'Học viên ẩn danh';
      });
      setStudentsMap(userNames);
    }

    const wordsRef = collection(db, 'words');
    let q;
    
    if (user.role === 'teacher') {
       if (selectedStudent === 'all') {
         q = query(wordsRef);
       } else {
         q = query(wordsRef, where('userId', '==', selectedStudent));
       }
    } else {
       q = query(wordsRef, where('userId', '==', user.id));
    }
    
    const snap = await getDocs(q);
    const data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Word));
    // Sort descending by date
    data.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setWords(data);
    setLoading(false);
  };

  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word || !pinyin || !meaning) return;

    const newWord: Omit<Word, 'id'> = {
      userId: user.id,
      word,
      pinyin,
      meaning,
      example,
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString()
    };
    
    await addDoc(collection(db, 'words'), newWord);
    
    setWord(''); setPinyin(''); setMeaning(''); setExample('');
    setShowAddForm(false);
    fetchWords();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Bạn có chắc muốn xóa từ này?")) {
      await deleteDoc(doc(db, 'words', id));
      fetchWords();
    }
  };

  const handleSaveTeacherExample = async (id: string) => {
    await updateDoc(doc(db, 'words', id), { teacherExample });
    setEditingId(null);
    setTeacherExample('');
    fetchWords();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/scan-word', {
        method: 'POST',
        headers: idToken ? { Authorization: `Bearer ${idToken}` } : undefined,
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Scan failed');
      if (!Array.isArray(data.words) || data.words.length === 0) {
        throw new Error('Không tìm thấy từ vựng tiếng Trung nào trong ảnh.');
      }

      for (const item of data.words) {
        const newWord: Omit<Word, 'id'> = {
          userId: user.id,
          word: item.word,
          pinyin: item.pinyin,
          meaning: item.meaning,
          example: item.example || '',
          date: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        };
        await addDoc(collection(db, 'words'), newWord);
      }
      
      fetchWords();
    } catch (error: any) {
      console.error(error);
      alert(`Không thể quét ảnh, vui lòng thử lại.${error?.message && error.message !== 'Scan failed' ? `\n(${error.message})` : ''}`);
    } finally {
      setScanning(false);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold text-stone-800">Từ vựng đã học</h2>
        
        {user.role === 'teacher' && (
          <select 
            value={selectedStudent} 
            onChange={(e) => setSelectedStudent(e.target.value)}
            className="rounded-lg border-stone-300 py-2 text-sm shadow-sm focus:border-orange-500 focus:ring-orange-500"
          >
            <option value="all">Tất cả học viên</option>
            {Object.entries(studentsMap).map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        )}

        {user.role === 'student' && (
          <div className="flex gap-2">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 transition-colors hover:bg-orange-100 disabled:opacity-50"
            >
              {scanning ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
              Quét ảnh
            </button>
            <button 
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-500"
            >
              <Plus size={18} /> Thêm từ
            </button>
          </div>
        )}
      </div>

      {showAddForm && user.role === 'student' && (
        <form onSubmit={handleAddWord} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-stone-700">Từ vựng (Chữ Hán)</label>
              <input type="text" value={word} onChange={e => setWord(e.target.value)} required className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500" placeholder="VD: 你好" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700">Phiên âm (Pinyin)</label>
              <input type="text" value={pinyin} onChange={e => setPinyin(e.target.value)} required className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500" placeholder="VD: nǐ hǎo" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700">Nghĩa tiếng Việt</label>
              <input type="text" value={meaning} onChange={e => setMeaning(e.target.value)} required className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500" placeholder="VD: Xin chào" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-stone-700">Ví dụ (Tùy chọn)</label>
              <textarea value={example} onChange={e => setExample(e.target.value)} rows={2} className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500" placeholder="VD: 你好吗？ (Bạn khỏe không?)" />
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button type="submit" className="rounded-md bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-500">Lưu từ vựng</button>
            <button type="button" onClick={() => setShowAddForm(false)} className="rounded-md bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 shadow-sm hover:bg-stone-200">Hủy</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-8 text-center text-stone-500">Đang tải...</div>
        ) : words.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-stone-300 bg-white py-12 text-center text-stone-500">
            Chưa có từ vựng nào.
          </div>
        ) : (
          words.map(item => (
            <div key={item.id} className="relative flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-3xl font-bold text-stone-800">{item.word}</h3>
                    <p className="text-sm font-medium text-orange-600">{item.pinyin}</p>
                    {user.role === 'teacher' && (
                      <p className="mt-1 text-xs text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full w-fit">
                        {studentsMap[item.userId] || 'Học viên ẩn danh'}
                      </p>
                    )}
                  </div>
                  {(user.role === 'student' || user.role === 'teacher') && (
                    <button onClick={() => handleDelete(item.id)} className="text-stone-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <p className="mt-3 font-medium text-stone-700">{item.meaning}</p>
                
                {item.example && (
                  <div className="mt-4 rounded-lg bg-stone-50 p-3">
                    <p className="text-sm text-stone-600">"{item.example}"</p>
                  </div>
                )}

                {item.teacherExample && (
                  <div className="mt-3 rounded-lg border border-orange-100 bg-orange-50 p-3">
                    <p className="text-xs font-semibold uppercase text-orange-600 mb-1">Cô Quỳnh gợi ý:</p>
                    <p className="text-sm text-stone-700">"{item.teacherExample}"</p>
                  </div>
                )}
              </div>

              {user.role === 'teacher' && (
                <div className="mt-4 pt-4 border-t border-stone-100">
                  {editingId === item.id ? (
                    <div className="flex flex-col gap-2">
                      <textarea 
                        value={teacherExample} 
                        onChange={e => setTeacherExample(e.target.value)}
                        placeholder="Thêm ví dụ cho học viên..."
                        className="w-full text-sm rounded border-stone-300 focus:border-orange-500 focus:ring-orange-500 p-2"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleSaveTeacherExample(item.id)} className="flex-1 bg-orange-600 text-white rounded py-1 text-xs font-semibold">Lưu</button>
                        <button onClick={() => setEditingId(null)} className="flex-1 bg-stone-200 text-stone-700 rounded py-1 text-xs font-semibold">Hủy</button>
                      </div>
                    </div>
                  ) : (
                    <button 
                      onClick={() => { setEditingId(item.id); setTeacherExample(item.teacherExample || ''); }}
                      className="flex items-center gap-1 text-sm font-medium text-orange-600 hover:text-orange-700"
                    >
                      <Edit2 size={14} /> 
                      {item.teacherExample ? 'Sửa ví dụ' : 'Thêm ví dụ'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

