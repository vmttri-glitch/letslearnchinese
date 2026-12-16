import { useState, useEffect } from 'react';
import { User, CalendarEventItem, TeacherBusySlot } from '../types';
import {
  requestCalendarAccess,
  fetchGoogleCalendarEvents,
  syncTeacherBusySlotsToFirestore,
  clearTeacherGoogleBusySlots,
  isExcludedTeacherEmail,
  getCachedToken,
  setCachedToken
} from '../data/googleCalendarService';
import {
  Calendar as CalendarIcon,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
  Link2,
  Unlink
} from 'lucide-react';
import { addDays, subDays } from 'date-fns';

interface CalendarSyncBannerProps {
  user: User;
  onStudentEventsLoaded?: (events: CalendarEventItem[]) => void;
  onTeacherBusySlotsChanged?: () => void;
  showPersonalEvents: boolean;
  onToggleShowPersonalEvents: (val: boolean) => void;
  syncedBusyCount?: number;
}

export default function CalendarSyncBanner({
  user,
  onStudentEventsLoaded,
  onTeacherBusySlotsChanged,
  showPersonalEvents,
  onToggleShowPersonalEvents,
  syncedBusyCount = 0
}: CalendarSyncBannerProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [privacyMode, setPrivacyMode] = useState(true);
  const [studentEventsCount, setStudentEventsCount] = useState(0);

  const isTeacher = user.role === 'teacher';
  const isExcludedTeacher = isTeacher && isExcludedTeacherEmail(user.email);

  useEffect(() => {
    // Check if token exists in memory
    const token = getCachedToken();
    if (token) {
      setIsConnected(true);
    }
  }, []);

  const handleConnectAndSync = async () => {
    setLoading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const token = await requestCalendarAccess();
      setIsConnected(true);

      // Fetch events for current window (30 days past to 60 days future)
      const now = new Date();
      const minDate = subDays(now, 14);
      const maxDate = addDays(now, 60);

      const events = await fetchGoogleCalendarEvents(token, minDate, maxDate);

      if (isTeacher) {
        if (isExcludedTeacher) {
          setStatusMessage('Tài khoản vmttri@gmail.com được cấu hình loại trừ đồng bộ lịch bận giáo viên.');
        } else {
          const res = await syncTeacherBusySlotsToFirestore(user, events, privacyMode);
          setStatusMessage(res.message);
          if (onTeacherBusySlotsChanged) onTeacherBusySlotsChanged();
        }
      } else {
        // Student mode: pass events back to ScheduleTab for visual comparison
        setStudentEventsCount(events.length);
        setStatusMessage(`Đã kết nối Google Calendar thành công! Tải được ${events.length} sự kiện cá nhân để đối chiếu đặt lịch.`);
        if (onStudentEventsLoaded) {
          onStudentEventsLoaded(events);
        }
      }
    } catch (err: any) {
      console.error('Error connecting Google Calendar:', err);
      setErrorMessage(err.message || 'Không thể kết nối Google Calendar. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshEvents = async () => {
    const token = getCachedToken();
    if (!token) {
      await handleConnectAndSync();
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const now = new Date();
      const minDate = subDays(now, 14);
      const maxDate = addDays(now, 60);
      const events = await fetchGoogleCalendarEvents(token, minDate, maxDate);

      if (isTeacher && !isExcludedTeacher) {
        const res = await syncTeacherBusySlotsToFirestore(user, events, privacyMode);
        setStatusMessage(res.message);
        if (onTeacherBusySlotsChanged) onTeacherBusySlotsChanged();
      } else if (!isTeacher) {
        setStudentEventsCount(events.length);
        setStatusMessage(`Đã làm mới! Đang đồng bộ ${events.length} sự kiện từ Google Calendar của bạn.`);
        if (onStudentEventsLoaded) {
          onStudentEventsLoaded(events);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Lỗi khi làm mới lịch.');
      if (err.message?.includes('hết hạn')) {
        setIsConnected(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setCachedToken(null);
    setIsConnected(false);
    setStatusMessage(null);
    if (!isTeacher && onStudentEventsLoaded) {
      onStudentEventsLoaded([]);
      setStudentEventsCount(0);
    }
  };

  const handleClearTeacherBusy = async () => {
    if (!confirm('Cô giáo có chắc muốn xóa toàn bộ lịch bận đã đồng bộ từ Google Calendar trên hệ thống?')) return;
    setLoading(true);
    try {
      await clearTeacherGoogleBusySlots(user.id);
      setStatusMessage('Đã xóa toàn bộ lịch bận Google Calendar khỏi hệ thống.');
      if (onTeacherBusySlotsChanged) onTeacherBusySlotsChanged();
    } catch (err: any) {
      setErrorMessage(err.message || 'Lỗi khi xóa lịch bận.');
    } finally {
      setLoading(false);
    }
  };

  // Special UI for excluded admin (vmttri@gmail.com)
  if (isExcludedTeacher) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-stone-200 text-stone-600">
            <ShieldCheck size={20} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-stone-800 text-sm">Cấu hình Quản trị viên Kỹ thuật</span>
              <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                {user.email}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Tài khoản này được cấu hình loại trừ khỏi việc đồng bộ lịch bận giáo viên theo yêu cầu. Khi giáo viên chính thức đăng nhập, giáo viên sẽ kết nối Google Calendar của mình để tự động thể hiện lịch bận.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-4 transition-all shadow-xs ${
      isTeacher
        ? 'border-orange-200 bg-gradient-to-r from-orange-50/60 to-amber-50/40'
        : 'border-blue-200 bg-gradient-to-r from-blue-50/60 to-indigo-50/30'
    }`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Info */}
        <div className="flex items-start gap-3">
          <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${
            isTeacher ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'
          }`}>
            <CalendarIcon size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-stone-800 text-sm">
                {isTeacher
                  ? 'Đồng bộ Google Calendar Giáo viên (Thể hiện lịch bận)'
                  : 'Đồng bộ Google Calendar Học viên (Đối chiếu so sánh đặt lịch)'}
              </h4>
              {isConnected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-700">
                  <CheckCircle2 size={12} /> Đã kết nối
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                  Chưa kết nối
                </span>
              )}
            </div>

            <p className="text-xs text-stone-600 mt-1 max-w-2xl">
              {isTeacher
                ? `Kết nối Google Calendar của Cô để tự động cập nhật các khoảng thời gian bận lên lịch học. Học viên sẽ thấy khung giờ này là "Lịch bận của Cô" và không thể đặt lịch trùng.`
                : `Kết nối Google Calendar từ tài khoản Google của bạn để hiển thị sự kiện cá nhân ngay trên lịch tuần, tự động đối chiếu và tìm giờ rảnh chung lý tưởng giữa bạn và Cô giáo!`}
            </p>

            {isTeacher && isConnected && (
              <div className="flex items-center gap-4 mt-2 text-xs text-stone-600">
                <span className="font-medium text-orange-700">
                  Đang đồng bộ: <strong>{syncedBusyCount}</strong> khung lịch bận
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer text-stone-600 hover:text-stone-900 select-none">
                  <input
                    type="checkbox"
                    checked={privacyMode}
                    onChange={e => setPrivacyMode(e.target.checked)}
                    className="rounded border-stone-300 text-orange-600 focus:ring-orange-500"
                  />
                  {privacyMode ? (
                    <span className="flex items-center gap-1 text-[11px]">
                      <EyeOff size={13} className="text-stone-400" /> Ẩn tên sự kiện riêng tư (Hiển thị là "Lịch bận của Cô")
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px]">
                      <Eye size={13} className="text-orange-500" /> Hiển thị tên sự kiện
                    </span>
                  )}
                </label>
              </div>
            )}

            {!isTeacher && isConnected && (
              <div className="flex items-center gap-4 mt-2 text-xs">
                <span className="text-blue-700 font-medium">
                  Đã tải <strong>{studentEventsCount}</strong> sự kiện cá nhân từ Google Calendar
                </span>
                <button
                  onClick={() => onToggleShowPersonalEvents(!showPersonalEvents)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border transition-colors ${
                    showPersonalEvents
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                  }`}
                >
                  {showPersonalEvents ? <Eye size={12} /> : <EyeOff size={12} />}
                  {showPersonalEvents ? 'Đang hiện trên lịch' : 'Đang ẩn trên lịch'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
          {!isConnected ? (
            <button
              onClick={handleConnectAndSync}
              disabled={loading}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-sm transition-all disabled:opacity-60 ${
                isTeacher
                  ? 'bg-orange-600 hover:bg-orange-500'
                  : 'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              {loading ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <Link2 size={14} />
              )}
              {isTeacher ? 'Kết nối Google Calendar của Cô' : 'Kết nối Google Calendar của bạn'}
            </button>
          ) : (
            <>
              <button
                onClick={handleRefreshEvents}
                disabled={loading}
                title="Làm mới sự kiện từ Google Calendar"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                Làm mới
              </button>

              {isTeacher && (
                <button
                  onClick={handleClearTeacherBusy}
                  disabled={loading}
                  title="Xóa lịch bận Google Calendar"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 shadow-2xs hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  Xóa lịch bận
                </button>
              )}

              <button
                onClick={handleDisconnect}
                disabled={loading}
                title="Ngắt kết nối phiên Google Calendar"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-50 transition-colors"
              >
                <Unlink size={13} />
                Ngắt kết nối
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      {statusMessage && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-800 border border-green-200">
          <CheckCircle2 size={14} className="flex-shrink-0 text-green-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800 border border-red-200">
          <AlertCircle size={14} className="flex-shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
