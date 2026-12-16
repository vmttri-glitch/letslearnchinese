import { useState, useEffect } from 'react';
import { User, Booking, TeacherBusySlot, CalendarEventItem } from '../types';
import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { format, startOfWeek, addDays, isSameDay, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Check,
  X,
  Clock,
  Plus,
  Calendar as CalendarIcon,
  Ban,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  CalendarDays,
  Sparkles,
  Lock,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  CalendarRange,
  Zap
} from 'lucide-react';
import CalendarSyncBanner from './CalendarSyncBanner';
import {
  fetchTeacherBusySlots,
  compareBookingTime,
  getRecommendedFreeSlots
} from '../data/googleCalendarService';

export default function ScheduleTab({ user }: { user: User }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [teacherBusySlots, setTeacherBusySlots] = useState<TeacherBusySlot[]>([]);
  const [studentGoogleEvents, setStudentGoogleEvents] = useState<CalendarEventItem[]>([]);
  const [showPersonalEvents, setShowPersonalEvents] = useState(true);
  const [students, setStudents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / drawer states
  const [showForm, setShowForm] = useState(false);
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [showCompareDrawer, setShowCompareDrawer] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'week'>('week');
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));

  // Booking Create Form state
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:30');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // Booking Edit Modal state for Teacher
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editStatus, setEditStatus] = useState<'pending' | 'approved' | 'rejected'>('approved');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    loadAllScheduleData();
    if (user.role === 'teacher') {
      fetchStudents();
    }
  }, [user]);

  const loadAllScheduleData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchBookings(),
        fetchBusySlots()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchBusySlots = async () => {
    try {
      const slots = await fetchTeacherBusySlots();
      setTeacherBusySlots(slots);
    } catch (err) {
      console.error('Error fetching teacher busy slots:', err);
    }
  };

  const fetchStudents = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'student'));
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as User));
      setStudents(data);
      if (data.length > 0 && !selectedStudentId) {
        setSelectedStudentId(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const bookingsRef = collection(db, 'bookings');
      let q;
      if (user.role === 'teacher') {
        q = query(bookingsRef, orderBy('date', 'desc'));
      } else {
        q = query(bookingsRef, where('studentId', '==', user.id));
      }
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Booking));

      if (user.role === 'student') {
        data.sort((a, b) => b.date.localeCompare(a.date));
      }

      setBookings(data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();

    let studentId = user.id;
    let studentName = user.displayName;

    if (user.role === 'teacher') {
      const student = students.find(s => s.id === selectedStudentId);
      if (!student) return;
      studentId = student.id;
      studentName = student.displayName;
    } else {
      // Check comparison for student
      const comp = compareBookingTime(date, startTime, endTime, teacherBusySlots, bookings, studentGoogleEvents);
      if (comp.hasTeacherConflict) {
        alert(`Không thể đặt lịch: ${comp.teacherConflictReason}. Vui lòng chọn khung giờ khác!`);
        return;
      }
    }

    const newBooking: Omit<Booking, 'id'> = {
      studentId,
      studentName,
      date,
      startTime,
      endTime,
      status: user.role === 'teacher' ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await addDoc(collection(db, 'bookings'), newBooking);
    setShowForm(false);
    fetchBookings();
  };

  const handleBlockTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const newBooking: Omit<Booking, 'id'> = {
      studentId: user.id, // Teacher's ID
      studentName: 'Lịch bận',
      date,
      startTime,
      endTime,
      status: 'approved',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await addDoc(collection(db, 'bookings'), newBooking);
    setShowBlockForm(false);
    fetchBookings();
  };

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    await updateDoc(doc(db, 'bookings', id), { status, updatedAt: new Date().toISOString() });
    fetchBookings();
  };

  const openEditBookingModal = (booking: Booking, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (user.role !== 'teacher') return;

    setEditingBooking(booking);
    setEditDate(booking.date);
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditStatus(booking.status);
  };

  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setIsUpdating(true);

    try {
      await updateDoc(doc(db, 'bookings', editingBooking.id), {
        date: editDate,
        startTime: editStartTime,
        endTime: editEndTime,
        status: editStatus,
        updatedAt: new Date().toISOString()
      });
      setEditingBooking(null);
      await fetchBookings();
    } catch (err: any) {
      console.error('Error updating booking:', err);
      alert('Không thể cập nhật lịch học: ' + (err?.message || 'Vui lòng thử lại'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    if (!confirm('Cô giáo có chắc chắn muốn xóa/hủy buổi học này?')) return;
    setIsUpdating(true);
    try {
      await deleteDoc(doc(db, 'bookings', bookingId));
      setEditingBooking(null);
      await fetchBookings();
    } catch (err: any) {
      console.error('Error deleting booking:', err);
      alert('Không thể xóa lịch: ' + (err?.message || 'Vui lòng thử lại'));
    } finally {
      setIsUpdating(false);
    }
  };

  const nextWeek = () => setCurrentWeekStart(addDays(currentWeekStart, 7));
  const prevWeek = () => setCurrentWeekStart(addDays(currentWeekStart, -7));
  const goToToday = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(currentWeekStart, i));

  // Current real-time comparison for create booking form
  const currentComparison = compareBookingTime(
    date,
    startTime,
    endTime,
    teacherBusySlots,
    bookings,
    studentGoogleEvents
  );

  const recommendedSlots = getRecommendedFreeSlots(
    date,
    teacherBusySlots,
    bookings,
    studentGoogleEvents
  );

  const renderBookingCard = (booking: Booking) => {
    const isBlocked = booking.studentName === 'Lịch bận';
    const isTeacher = user.role === 'teacher';

    return (
      <div
        key={`booking-${booking.id}`}
        onClick={() => isTeacher && openEditBookingModal(booking)}
        className={`group p-2 mb-2 rounded-lg text-xs border transition-all ${
          isTeacher ? 'cursor-pointer hover:shadow-md hover:ring-1 hover:ring-orange-400' : ''
        } ${
          isBlocked
            ? 'bg-stone-100 border-stone-200 text-stone-700'
            : booking.status === 'approved'
            ? 'bg-green-50 border-green-200 text-green-900'
            : booking.status === 'rejected'
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-yellow-50 border-yellow-200 text-yellow-900'
        }`}
      >
        <div className="font-semibold flex items-center justify-between">
          <span>{booking.startTime} - {booking.endTime}</span>
          <div className="flex items-center gap-1">
            {isBlocked && <Ban size={12} className="text-stone-500" />}
            {isTeacher && (
              <span className="opacity-0 group-hover:opacity-100 text-stone-500 hover:text-stone-800 transition-opacity">
                <Edit2 size={11} />
              </span>
            )}
          </div>
        </div>
        <div className="mt-1 truncate font-medium flex items-center gap-1">
          {isBlocked ? (
            <span className="text-stone-600 font-semibold">Khóa giờ</span>
          ) : user.role === 'teacher' ? (
            booking.studentName
          ) : (
            <span className="flex items-center gap-1">
              <UserCheck size={11} className="text-green-600" />
              {booking.status === 'approved' ? 'Lịch học chính thức' : 'Chờ cô duyệt'}
            </span>
          )}
        </div>
      </div>
    );
  };

  // Render synced Teacher Busy Slot
  const renderTeacherBusyCard = (slot: TeacherBusySlot) => {
    return (
      <div
        key={`busy-${slot.id}`}
        title={`Lịch bận của Cô: ${slot.startTime} - ${slot.endTime} (${slot.title})`}
        className="p-2 mb-2 rounded-lg text-xs border border-amber-200 bg-amber-50/80 text-amber-900 shadow-2xs"
      >
        <div className="font-semibold flex items-center justify-between">
          <span>{slot.startTime} - {slot.endTime}</span>
          <Lock size={12} className="text-amber-600" />
        </div>
        <div className="mt-1 truncate font-medium text-amber-800 flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
          {slot.title}
        </div>
      </div>
    );
  };

  // Render Student's personal Google Calendar event
  const renderStudentPersonalCard = (ev: CalendarEventItem) => {
    return (
      <div
        key={`student-gcal-${ev.id}`}
        title={`Google Calendar cá nhân: ${ev.summary} (${ev.startTime} - ${ev.endTime})`}
        className="p-2 mb-2 rounded-lg text-xs border border-blue-200 bg-blue-50 text-blue-900 shadow-2xs"
      >
        <div className="font-semibold flex items-center justify-between">
          <span>{ev.isAllDay ? 'Cả ngày' : `${ev.startTime} - ${ev.endTime}`}</span>
          <span className="rounded bg-blue-200 px-1 py-0.2 text-[9px] font-bold text-blue-800">Tôi</span>
        </div>
        <div className="mt-1 truncate font-medium text-blue-800 flex items-center gap-1">
          <CalendarIcon size={10} className="text-blue-500 flex-shrink-0" />
          <span className="truncate">{ev.summary}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">
            {user.role === 'teacher' ? 'Quản lý lịch học & Lịch bận' : 'Lịch học của tôi'}
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {user.role === 'teacher'
              ? 'Theo dõi lịch học viên và đồng bộ lịch bận từ Google Calendar để tránh trùng giờ dạy'
              : 'Đồng bộ Google Calendar để đối chiếu lịch cá nhân và tìm khung giờ rảnh tốt nhất khi đặt lịch'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Compare Button for Students */}
          {user.role === 'student' && (
            <button
              onClick={() => setShowCompareDrawer(!showCompareDrawer)}
              className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-colors shadow-2xs ${
                showCompareDrawer
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 font-bold'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <CalendarRange size={15} className="text-indigo-600" />
              So sánh lịch & Gợi ý
            </button>
          )}

          <div className="flex rounded-lg border border-stone-200 bg-white p-1">
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'week' ? 'bg-orange-100 text-orange-700 font-bold' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              Lịch tuần
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-orange-100 text-orange-700 font-bold' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              Danh sách
            </button>
          </div>

          {user.role === 'teacher' && !showBlockForm && (
            <button
              onClick={() => setShowBlockForm(true)}
              className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Ban size={16} /> Khóa lịch thủ công
            </button>
          )}

          {!showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-orange-500 shadow-sm"
            >
              <Plus size={16} /> Đặt lịch
            </button>
          )}
        </div>
      </div>

      {/* Google Calendar Sync Banner */}
      <CalendarSyncBanner
        user={user}
        onStudentEventsLoaded={(events) => setStudentGoogleEvents(events)}
        onTeacherBusySlotsChanged={fetchBusySlots}
        showPersonalEvents={showPersonalEvents}
        onToggleShowPersonalEvents={setShowPersonalEvents}
        syncedBusyCount={teacherBusySlots.length}
      />

      {/* Side-by-side Schedule Comparison Drawer for Students */}
      {showCompareDrawer && user.role === 'student' && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-sm animate-in fade-in-50 duration-200">
          <div className="flex items-center justify-between border-b border-indigo-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                <Sparkles size={18} />
              </div>
              <div>
                <h3 className="font-bold text-stone-900 text-sm">
                  Đối chiếu lịch học & Tìm khung giờ rảnh vàng (Học viên & Cô giáo)
                </h3>
                <p className="text-xs text-stone-600">
                  Hệ thống tự động so sánh lịch bận của Cô và sự kiện Google Calendar của bạn để tìm khoảng thời gian trống lý tưởng
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowCompareDrawer(false)}
              className="text-stone-400 hover:text-stone-600 p-1 rounded-lg"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Column 1: Teacher's busy periods */}
            <div className="rounded-xl border border-amber-200 bg-white p-3.5 shadow-2xs">
              <h4 className="font-bold text-amber-900 text-xs flex items-center gap-1.5 mb-2">
                <Lock size={14} className="text-amber-600" />
                Lịch bận & Lịch dạy của Cô giáo
              </h4>
              <p className="text-[11px] text-stone-500 mb-2">
                Tổng cộng {teacherBusySlots.length} khoảng thời gian Cô bận hoặc đã có học viên đặt.
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {teacherBusySlots.length === 0 ? (
                  <div className="text-xs text-stone-400 italic py-2 text-center">Chưa có lịch bận nào từ Cô</div>
                ) : (
                  teacherBusySlots.slice(0, 8).map(s => (
                    <div key={s.id} className="text-xs p-1.5 rounded bg-amber-50 border border-amber-100 text-amber-900 flex justify-between">
                      <span className="font-semibold">{s.date}</span>
                      <span>{s.startTime} - {s.endTime}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column 2: Student's personal Google Calendar */}
            <div className="rounded-xl border border-blue-200 bg-white p-3.5 shadow-2xs">
              <h4 className="font-bold text-blue-900 text-xs flex items-center gap-1.5 mb-2">
                <CalendarIcon size={14} className="text-blue-600" />
                Lịch cá nhân của bạn (Google Calendar)
              </h4>
              <p className="text-[11px] text-stone-500 mb-2">
                {studentGoogleEvents.length > 0
                  ? `Đã nạp ${studentGoogleEvents.length} sự kiện để cảnh báo trùng giờ.`
                  : 'Chưa đồng bộ Google Calendar cá nhân. Nhấn "Kết nối Google Calendar" ở trên để nạp.'}
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {studentGoogleEvents.length === 0 ? (
                  <div className="text-xs text-stone-400 italic py-2 text-center">Chưa có sự kiện cá nhân</div>
                ) : (
                  studentGoogleEvents.slice(0, 8).map(ev => (
                    <div key={ev.id} className="text-xs p-1.5 rounded bg-blue-50 border border-blue-100 text-blue-900">
                      <div className="font-semibold flex justify-between">
                        <span>{ev.date}</span>
                        <span>{ev.isAllDay ? 'Cả ngày' : `${ev.startTime} - ${ev.endTime}`}</span>
                      </div>
                      <div className="truncate text-[11px] text-blue-700">{ev.summary}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Column 3: Recommended Smart Slots */}
            <div className="rounded-xl border border-green-200 bg-white p-3.5 shadow-2xs">
              <h4 className="font-bold text-green-900 text-xs flex items-center gap-1.5 mb-2">
                <Zap size={14} className="text-green-600" />
                Giờ rảnh chung cho ngày {date}
              </h4>
              <p className="text-[11px] text-stone-500 mb-2">
                Nhấn vào khung giờ bất kỳ bên dưới để tự động điền vào biểu mẫu đặt lịch:
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {recommendedSlots.length === 0 ? (
                  <div className="text-xs text-red-500 italic py-2 text-center">
                    Không tìm thấy khung giờ trống chuẩn vào ngày này. Hãy thử đổi ngày!
                  </div>
                ) : (
                  recommendedSlots.map((slot, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                        setShowForm(true);
                      }}
                      className="w-full text-left text-xs p-2 rounded-lg bg-green-50 border border-green-200 text-green-900 hover:bg-green-100 transition-colors flex items-center justify-between font-medium group"
                    >
                      <span>{slot.label}</span>
                      <span className="text-[11px] font-bold text-green-700 opacity-80 group-hover:opacity-100">Chọn ➔</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Booking Form with Real-time Comparison */}
      {showForm && (
        <form onSubmit={handleBook} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 border-b border-stone-100 pb-3">
            <h3 className="text-lg font-semibold text-stone-800">
              {user.role === 'teacher' ? 'Xếp lịch học cho học viên' : 'Yêu cầu lịch học mới (Đối chiếu trực tiếp)'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-stone-400 hover:text-stone-600"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {user.role === 'teacher' && (
              <div className="col-span-full">
                <label className="block text-sm font-medium text-stone-700">Học viên</label>
                <select
                  value={selectedStudentId}
                  onChange={e => setSelectedStudentId(e.target.value)}
                  required
                  className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
                >
                  <option value="" disabled>Chọn học viên</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.displayName} ({s.email})</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-stone-700">Ngày học</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700">Giờ bắt đầu</label>
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700">Giờ kết thúc</label>
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
          </div>

          {/* Quick Smart Free Slot Recommendations */}
          {recommendedSlots.length > 0 && (
            <div className="mt-4 pt-3 border-t border-stone-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 mb-2">
                <Sparkles size={14} className="text-orange-600" />
                <span>Gợi ý khung giờ vàng cả hai cùng rảnh vào {date}:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recommendedSlots.map((slot, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setStartTime(slot.startTime);
                      setEndTime(slot.endTime);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-full border transition-all ${
                      startTime === slot.startTime && endTime === slot.endTime
                        ? 'bg-orange-600 text-white border-orange-600 font-bold shadow-xs'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-orange-50 hover:border-orange-300'
                    }`}
                  >
                    {slot.startTime} - {slot.endTime}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live Conflict Analysis Card for Student */}
          {user.role === 'student' && (
            <div className="mt-4">
              {currentComparison.hasTeacherConflict ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <AlertTriangle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Trùng lịch bận của Cô giáo:</span>
                    <p className="mt-0.5">{currentComparison.teacherConflictReason}</p>
                    <p className="mt-1 text-[11px] text-red-700">
                      Vui lòng chọn khung giờ khác hoặc tham khảo các gợi ý giờ rảnh ở trên.
                    </p>
                  </div>
                </div>
              ) : currentComparison.hasStudentConflict ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Lưu ý trùng lịch cá nhân Google Calendar của bạn:</span>
                    <p className="mt-0.5">{currentComparison.studentConflictDetail}</p>
                    <p className="mt-1 text-[11px] text-amber-700">
                      Cô giáo rảnh vào khung giờ này. Bạn vẫn có thể gửi yêu cầu nếu bạn đã sắp xếp được việc riêng.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-900">
                  <CheckCircle2 size={16} className="text-green-600 flex-shrink-0" />
                  <span className="font-medium">
                    Tuyệt vời! Cả Cô giáo và bạn đều hoàn toàn rảnh trong khung giờ {startTime} - {endTime} ngày {date}.
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              disabled={user.role === 'student' && currentComparison.hasTeacherConflict}
              className={`rounded-md px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all ${
                user.role === 'student' && currentComparison.hasTeacherConflict
                  ? 'bg-stone-300 cursor-not-allowed text-stone-500'
                  : 'bg-orange-600 hover:bg-orange-500'
              }`}
            >
              {user.role === 'teacher' ? 'Lưu lịch học' : (
                currentComparison.hasTeacherConflict ? 'Trùng lịch Cô (Không thể gửi)' : 'Gửi yêu cầu lịch học'
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 shadow-sm hover:bg-stone-200"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* Manual Block Form for Teacher */}
      {showBlockForm && user.role === 'teacher' && (
        <form onSubmit={handleBlockTime} className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-stone-800">Khóa lịch thủ công (Báo bận)</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-stone-700">Ngày</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700">Giờ bắt đầu</label>
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700">Giờ kết thúc</label>
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                required
                className="mt-1 block w-full rounded-md border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button type="submit" className="rounded-md bg-stone-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-stone-700">
              Khóa giờ này
            </button>
            <button
              type="button"
              onClick={() => setShowBlockForm(false)}
              className="rounded-md bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-700 shadow-sm hover:bg-stone-200"
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* Week View or List View */}
      {viewMode === 'week' ? (
        <div className="rounded-xl border border-stone-200 bg-white shadow-sm overflow-hidden flex flex-col">
          {/* Week Header controls */}
          <div className="flex items-center justify-between p-4 border-b border-stone-100 bg-stone-50">
            <h3 className="font-semibold text-stone-800 capitalize flex items-center gap-2">
              <CalendarIcon size={18} className="text-orange-600" />
              Tháng {format(currentWeekStart, 'M, yyyy')}
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="text-sm font-medium text-stone-600 hover:text-stone-900 px-2 py-1"
              >
                Hôm nay
              </button>
              <div className="flex items-center rounded-lg border border-stone-200 bg-white shadow-sm">
                <button
                  onClick={prevWeek}
                  className="p-1.5 text-stone-500 hover:bg-stone-50 rounded-l-lg border-r border-stone-200"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={nextWeek}
                  className="p-1.5 text-stone-500 hover:bg-stone-50 rounded-r-lg"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Week Grid */}
          <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-stone-200">
            {weekDays.map(day => {
              const dateStr = format(day, 'yyyy-MM-dd');
              const dayBookings = bookings.filter(b => b.date === dateStr).sort((a, b) => a.startTime.localeCompare(b.startTime));
              const dayTeacherBusy = teacherBusySlots.filter(s => s.date === dateStr).sort((a, b) => a.startTime.localeCompare(b.startTime));
              const dayStudentEvents = showPersonalEvents
                ? studentGoogleEvents.filter(ev => ev.date === dateStr).sort((a, b) => a.startTime.localeCompare(b.startTime))
                : [];

              const isToday = isSameDay(day, new Date());
              const totalItems = dayBookings.length + dayTeacherBusy.length + dayStudentEvents.length;

              return (
                <div key={dateStr} className={`min-h-[220px] flex flex-col ${isToday ? 'bg-orange-50/20' : ''}`}>
                  <div className={`p-3 text-center border-b border-stone-100 ${isToday ? 'bg-orange-100' : 'bg-stone-50'}`}>
                    <div className={`text-xs font-semibold uppercase ${isToday ? 'text-orange-700' : 'text-stone-500'}`}>
                      {format(day, 'EEEE', { locale: vi })}
                    </div>
                    <div className={`text-lg font-bold mt-1 ${isToday ? 'text-orange-800' : 'text-stone-800'}`}>
                      {format(day, 'd')}
                    </div>
                  </div>

                  <div className="flex-1 p-2 bg-white space-y-1">
                    {loading ? (
                      <div className="text-xs text-stone-400 text-center py-4">...</div>
                    ) : totalItems === 0 ? (
                      <div className="h-full flex items-center justify-center text-[11px] text-stone-300 italic">Trống</div>
                    ) : (
                      <>
                        {/* Synced Teacher Busy Slots */}
                        {dayTeacherBusy.map(slot => renderTeacherBusyCard(slot))}

                        {/* Regular Bookings */}
                        {dayBookings.map(b => renderBookingCard(b))}

                        {/* Student Google Calendar Personal Events */}
                        {dayStudentEvents.map(ev => renderStudentPersonalCard(ev))}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="bg-stone-50 border-t border-stone-200 px-4 py-2.5 flex flex-wrap items-center gap-4 text-[11px] text-stone-600">
            <span className="font-semibold text-stone-700">Chú thích lịch:</span>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-green-100 border border-green-300"></span>
              <span>Lịch học đã duyệt</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-yellow-100 border border-yellow-300"></span>
              <span>Lịch chờ duyệt</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-amber-100 border border-amber-300"></span>
              <span>Lịch bận của Cô (Google Calendar)</span>
            </div>
            {user.role === 'student' && (
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-blue-100 border border-blue-300"></span>
                <span>Lịch cá nhân học viên</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-stone-200 bg-white shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-stone-500">Đang tải...</div>
          ) : bookings.length === 0 ? (
            <div className="p-8 text-center text-stone-500">Chưa có lịch học nào.</div>
          ) : (
            <ul className="divide-y divide-stone-200">
              {bookings.map(booking => (
                <li key={booking.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-stone-50 md:p-6 gap-3">
                  <div className="flex items-center gap-4">
                    <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full ${
                      booking.studentName === 'Lịch bận' ? 'bg-stone-100 text-stone-500' :
                      booking.status === 'approved' ? 'bg-green-100 text-green-600' :
                      booking.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-yellow-100 text-yellow-600'}`}>
                      {booking.studentName === 'Lịch bận' ? <Ban size={24} /> : <Clock size={24} />}
                    </div>
                    <div>
                      {user.role === 'teacher' && <p className="font-semibold text-stone-800">{booking.studentName}</p>}
                      <p className="text-sm text-stone-600">
                        <span className="font-medium text-stone-800">{format(parseISO(booking.date), 'dd/MM/yyyy')}</span> &middot; {booking.startTime} - {booking.endTime}
                      </p>
                      <p className={`mt-1 text-xs font-medium ${
                        booking.studentName === 'Lịch bận' ? 'text-stone-500' :
                        booking.status === 'approved' ? 'text-green-600' :
                        booking.status === 'rejected' ? 'text-red-600' : 'text-yellow-600'}`}>
                        {booking.studentName === 'Lịch bận' ? 'Đã khóa' : booking.status === 'approved' ? 'Đã duyệt' : booking.status === 'rejected' ? 'Đã từ chối' : 'Đang chờ duyệt'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {user.role === 'teacher' && booking.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => updateStatus(booking.id, 'approved')} className="rounded-full bg-green-50 p-2 text-green-600 hover:bg-green-100" title="Duyệt">
                          <Check size={18} />
                        </button>
                        <button onClick={() => updateStatus(booking.id, 'rejected')} className="rounded-full bg-red-50 p-2 text-red-600 hover:bg-red-100" title="Từ chối">
                          <X size={18} />
                        </button>
                      </div>
                    )}

                    {user.role === 'teacher' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditBookingModal(booking)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors shadow-2xs"
                        >
                          <Edit2 size={13} /> Đổi lịch
                        </button>
                        <button
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Xóa buổi học"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Teacher Reschedule / Edit Booking Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-orange-100 text-orange-700">
                  <CalendarDays size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-900">Thay đổi lịch học</h3>
                  <p className="text-xs text-stone-500">
                    Học viên: <strong className="text-stone-800">{editingBooking.studentName}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingBooking(null)}
                className="text-stone-400 hover:text-stone-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveReschedule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Ngày học mới</label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Giờ bắt đầu</label>
                  <input
                    type="time"
                    required
                    value={editStartTime}
                    onChange={e => setEditStartTime(e.target.value)}
                    className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Giờ kết thúc</label>
                  <input
                    type="time"
                    required
                    value={editEndTime}
                    onChange={e => setEditEndTime(e.target.value)}
                    className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Trạng thái buổi học</label>
                <select
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as any)}
                  className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm"
                >
                  <option value="approved">Đã duyệt (Chính thức)</option>
                  <option value="pending">Chờ duyệt</option>
                  <option value="rejected">Từ chối / Đã hủy</option>
                </select>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleDeleteBooking(editingBooking.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors"
                >
                  <Trash2 size={14} /> Xóa buổi học này
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => setEditingBooking(null)}
                    className="px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-lg transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition-colors disabled:opacity-50"
                  >
                    <Check size={14} /> {isUpdating ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
