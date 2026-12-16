import { useState, useEffect } from 'react';
import { User, Booking } from '../types';
import { db } from '../firebase';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Edit2, Save, X, BookOpen, GraduationCap, Calendar, Clock, ChevronDown, ChevronUp, Trash2, AlertTriangle, Shield } from 'lucide-react';
import { format } from 'date-fns';

export default function StudentsTab() {
  const [students, setStudents] = useState<(User & { recentBookings?: Booking[] })[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Evaluation edit state
  const [evaluation, setEvaluation] = useState('');
  const [lessonsCount, setLessonsCount] = useState(0);
  const [hskLevel, setHskLevel] = useState('');

  // Delete modal state
  const [deletingStudent, setDeletingStudent] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('role', '==', 'student'));
      const snap = await getDocs(q);
      const usersData = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as User));
      
      // Auto calculate lessons and fetch recent schedule
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const bookingsRef = collection(db, 'bookings');
      
      const enrichedUsers = await Promise.all(usersData.map(async (student) => {
        const bq = query(bookingsRef, where('studentId', '==', student.id), where('status', '==', 'approved'));
        const bSnap = await getDocs(bq);
        const allApproved = bSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Booking));
        
        const pastCount = allApproved.filter(b => b.date <= todayStr).length;
        
        if (pastCount !== student.lessonsCount) {
          await updateDoc(doc(db, 'users', student.id), { lessonsCount: pastCount });
          student.lessonsCount = pastCount;
        }
        
        // Get all bookings (including pending) for schedule preview
        const allBq = query(bookingsRef, where('studentId', '==', student.id));
        const allBSnap = await getDocs(allBq);
        const recentBookings = allBSnap.docs
          .map(d => ({ id: d.id, ...(d.data() as any) } as Booking))
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 5); // top 5 most recent
          
        return { ...student, recentBookings };
      }));

      setStudents(enrichedUsers);
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (student: User, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(student.id);
    setEvaluation(student.evaluation || '');
    setLessonsCount(student.lessonsCount || 0);
    setHskLevel(student.hskLevel || 'HSK 1');
  };

  const handleSave = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await updateDoc(doc(db, 'users', id), {
      evaluation,
      lessonsCount,
      hskLevel
    });
    setEditingId(null);
    fetchStudents();
  };

  const toggleExpand = (id: string) => {
    if (editingId === id) return; // Prevent collapse while editing
    setExpandedId(expandedId === id ? null : id);
  };

  const promptDeleteStudent = (student: User, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingStudent(student);
  };

  const handleConfirmDelete = async () => {
    if (!deletingStudent) return;
    setIsDeleting(true);
    try {
      // Delete student user document
      await deleteDoc(doc(db, 'users', deletingStudent.id));
      
      // Clean up student's bookings to keep calendar neat
      const bookingsRef = collection(db, 'bookings');
      const bSnap = await getDocs(query(bookingsRef, where('studentId', '==', deletingStudent.id)));
      for (const bDoc of bSnap.docs) {
        await deleteDoc(doc(db, 'bookings', bDoc.id));
      }

      setDeletingStudent(null);
      await fetchStudents();
    } catch (err: any) {
      console.error("Error deleting student:", err);
      alert("Không thể xóa học viên: " + (err?.message || "Vui lòng thử lại sau."));
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePromoteToTeacher = async (student: User, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Bạn có chắc muốn cấp quyền Giáo viên cho tài khoản "${student.displayName}" (${student.email})?\n\nTài khoản này sẽ có quyền quản lý lớp học và có thể đồng bộ Google Calendar của Giáo viên.`)) return;
    try {
      await updateDoc(doc(db, 'users', student.id), { role: 'teacher' });
      alert(`Đã cấp quyền Giáo viên thành công cho ${student.displayName}!`);
      await fetchStudents();
    } catch (err: any) {
      console.error("Error promoting user:", err);
      alert("Không thể nâng cấp quyền: " + (err?.message || "Vui lòng thử lại sau."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">Quản lý học viên</h2>
          <p className="text-sm text-stone-500 mt-1">Danh sách học viên, tiến độ học tập, đánh giá và quản lý tài khoản</p>
        </div>
        <span className="text-xs font-semibold bg-orange-100 text-orange-800 px-3 py-1 rounded-full">
          {students.length} học viên
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {loading ? (
          <div className="col-span-full py-8 text-center text-stone-500">Đang tải danh sách...</div>
        ) : students.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-stone-300 bg-white py-12 text-center text-stone-500">
            Chưa có học viên nào đăng ký.
          </div>
        ) : (
          students.map(student => (
            <div 
              key={student.id} 
              onClick={() => toggleExpand(student.id)}
              className={`relative flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md cursor-pointer ${expandedId === student.id ? 'ring-2 ring-orange-500/20' : ''}`}
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <img 
                      src={student.photoURL || 'https://via.placeholder.com/150'} 
                      alt="Avatar" 
                      className="h-12 w-12 rounded-full border border-orange-100 object-cover" 
                    />
                    <div>
                      <h3 className="font-bold text-stone-800">{student.displayName}</h3>
                      <p className="text-xs text-stone-500">{student.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handlePromoteToTeacher(student, e)}
                      title="Cấp quyền Giáo viên cho tài khoản này"
                      className="p-1.5 text-stone-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                    >
                      <Shield size={16} />
                    </button>
                    <button
                      onClick={(e) => promptDeleteStudent(student, e)}
                      title="Xóa học viên khỏi lớp"
                      className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                    <button className="text-stone-400 hover:text-stone-600 p-1.5">
                      {expandedId === student.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </div>
                </div>
                
                <div className="flex gap-4 mb-2">
                  <div className="flex items-center gap-1.5 text-sm text-stone-700">
                    <GraduationCap size={16} className="text-orange-500" />
                    <span className="font-semibold">{student.hskLevel || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-stone-700">
                    <BookOpen size={16} className="text-orange-500" />
                    <span className="font-semibold">{student.lessonsCount}</span> buổi đã học
                  </div>
                </div>

                {editingId === student.id ? (
                  <div className="space-y-3 mt-4 pt-4 border-t border-stone-100" onClick={e => e.stopPropagation()}>
                    <div>
                      <label className="text-xs font-semibold text-stone-500">Cấp độ HSK</label>
                      <select 
                        value={hskLevel} 
                        onChange={e => setHskLevel(e.target.value)}
                        className="mt-1 block w-full rounded-md border-stone-300 text-sm shadow-sm focus:border-orange-500 focus:ring-orange-500"
                      >
                        {['HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6'].map(lvl => (
                          <option key={lvl} value={lvl}>{lvl}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-stone-500">Số buổi đã học (Chỉnh tay)</label>
                      <input 
                        type="number" 
                        value={lessonsCount} 
                        onChange={e => setLessonsCount(Number(e.target.value))}
                        className="mt-1 block w-full rounded-md border-stone-300 text-sm shadow-sm focus:border-orange-500 focus:ring-orange-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-stone-500">Đánh giá</label>
                      <textarea 
                        value={evaluation} 
                        onChange={e => setEvaluation(e.target.value)}
                        rows={2}
                        className="mt-1 block w-full rounded-md border-stone-300 text-sm shadow-sm focus:border-orange-500 focus:ring-orange-500"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button onClick={(e) => handleSave(student.id, e)} className="flex flex-1 items-center justify-center gap-1 rounded bg-orange-600 py-1.5 text-xs font-semibold text-white hover:bg-orange-700">
                        <Save size={14} /> Lưu
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); setEditingId(null); }} className="flex flex-1 items-center justify-center gap-1 rounded bg-stone-200 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-300">
                        <X size={14} /> Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {student.evaluation && (
                      <div className="mt-2 rounded-lg bg-stone-50 p-3 text-sm text-stone-600 italic">
                        "{student.evaluation}"
                      </div>
                    )}
                    
                    {expandedId === student.id && (
                      <div className="mt-4 pt-4 border-t border-stone-100 animate-in fade-in slide-in-from-top-2 duration-200">
                        <h4 className="text-xs font-bold uppercase text-stone-500 mb-3 flex items-center gap-1">
                          <Calendar size={14} /> Lịch học gần đây
                        </h4>
                        
                        {student.recentBookings && student.recentBookings.length > 0 ? (
                          <ul className="space-y-2">
                            {student.recentBookings.map(booking => (
                              <li key={booking.id} className="flex items-center justify-between text-sm p-2 rounded-md bg-stone-50">
                                <div className="flex items-center gap-2 text-stone-700">
                                  <Clock size={14} className="text-stone-400" />
                                  <span className="font-medium">{format(new Date(booking.date), 'dd/MM')}</span>
                                  <span>{booking.startTime}-{booking.endTime}</span>
                                </div>
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                                  booking.status === 'approved' ? 'bg-green-100 text-green-700' :
                                  booking.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {booking.status === 'approved' ? 'Đã học' : booking.status === 'rejected' ? 'Hủy' : 'Chờ duyệt'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-stone-500 italic">Chưa có lịch học nào.</p>
                        )}
                        
                        <div className="mt-4 flex gap-2">
                          <button 
                            onClick={(e) => startEdit(student, e)}
                            className="flex flex-1 items-center justify-center gap-1 rounded border border-stone-200 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
                          >
                            <Edit2 size={14} /> Cập nhật đánh giá
                          </button>
                          <button 
                            onClick={(e) => promptDeleteStudent(student, e)}
                            className="flex items-center justify-center gap-1 rounded border border-red-200 py-1.5 px-3 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={14} /> Xóa học viên
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deletingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-full bg-red-100 text-red-600 flex-shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-stone-900">Xác nhận xóa học viên</h3>
                <p className="text-sm text-stone-600 mt-1">
                  Cô giáo có chắc chắn muốn xóa học viên <strong className="text-stone-900">{deletingStudent.displayName}</strong> ({deletingStudent.email}) khỏi lớp học không?
                </p>
                <p className="text-xs text-red-600 mt-2 bg-red-50 p-2 rounded-lg border border-red-100">
                  Lưu ý: Thao tác này sẽ xóa hồ sơ học viên và các lịch học liên quan. Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingStudent(null)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting ? 'Đang xóa...' : 'Xóa học viên'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
