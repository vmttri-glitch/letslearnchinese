import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { auth, db, calendarProvider } from '../firebase';
import { User, TeacherBusySlot, CalendarEventItem, Booking } from '../types';
import { format, parseISO, isValid } from 'date-fns';

// In-memory access token cache as specified in guidelines
let cachedAccessToken: string | null = null;

export const setCachedToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const getCachedToken = (): string | null => {
  return cachedAccessToken;
};

/**
 * Prompt user to authorize Google Calendar and get in-memory access token
 */
export const requestCalendarAccess = async (): Promise<string> => {
  try {
    const result = await signInWithPopup(auth, calendarProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Không thể lấy access token Google Calendar.');
    }
    cachedAccessToken = credential.accessToken;
    return credential.accessToken;
  } catch (error: any) {
    console.error('Lỗi cấp quyền Google Calendar:', error);
    throw error;
  }
};

/**
 * Fetch events from Google Calendar primary calendar
 */
export const fetchGoogleCalendarEvents = async (
  accessToken: string,
  timeMin: Date,
  timeMax: Date
): Promise<CalendarEventItem[]> => {
  const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
  url.searchParams.set('timeMin', timeMin.toISOString());
  url.searchParams.set('timeMax', timeMax.toISOString());
  url.searchParams.set('singleEvents', 'true');
  url.searchParams.set('orderBy', 'startTime');
  url.searchParams.set('maxResults', '150');

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    if (response.status === 401) {
      cachedAccessToken = null;
      throw new Error('Phiên đăng nhập Google Calendar đã hết hạn. Vui lòng kết nối lại.');
    }
    const errText = await response.text();
    throw new Error(`Lỗi tải lịch từ Google: ${response.statusText} (${errText})`);
  }

  const data = await response.json();
  const rawItems = data.items || [];

  const events: CalendarEventItem[] = [];

  for (const item of rawItems) {
    // Ignore cancelled events
    if (item.status === 'cancelled') continue;

    let dateStr = '';
    let startStr = '00:00';
    let endStr = '23:59';
    let isAllDay = false;

    if (item.start?.dateTime && item.end?.dateTime) {
      const startDate = new Date(item.start.dateTime);
      const endDate = new Date(item.end.dateTime);
      if (isValid(startDate) && isValid(endDate)) {
        dateStr = format(startDate, 'yyyy-MM-dd');
        startStr = format(startDate, 'HH:mm');
        endStr = format(endDate, 'HH:mm');
      }
    } else if (item.start?.date) {
      dateStr = item.start.date;
      isAllDay = true;
    }

    if (dateStr) {
      events.push({
        id: item.id || Math.random().toString(),
        summary: item.summary || '(Không có tiêu đề)',
        description: item.description || '',
        date: dateStr,
        startTime: startStr,
        endTime: endStr,
        isAllDay,
        htmlLink: item.htmlLink
      });
    }
  }

  return events;
};

/**
 * Check if an email is excluded from teacher busy calendar sync
 * Rule: Ngoại trừ mail vmttri@gmail.com
 */
export const isExcludedTeacherEmail = (email: string | null | undefined): boolean => {
  if (!email) return false;
  return email.trim().toLowerCase() === 'vmttri@gmail.com';
};

/**
 * Sync Teacher Google Calendar events into Firestore `teacher_busy_slots`
 * NOTE: vmttri@gmail.com is strictly excluded!
 */
export const syncTeacherBusySlotsToFirestore = async (
  teacher: User,
  events: CalendarEventItem[],
  privacyMode: boolean = true
): Promise<{ success: boolean; count: number; message: string }> => {
  if (isExcludedTeacherEmail(teacher.email)) {
    return {
      success: false,
      count: 0,
      message: 'Tài khoản vmttri@gmail.com được cấu hình loại trừ đồng bộ lịch bận giáo viên theo quy định.'
    };
  }

  try {
    // 1. Clean previous google_calendar synced busy slots for this teacher
    const busySlotsRef = collection(db, 'teacher_busy_slots');
    const q = query(busySlotsRef, where('teacherId', '==', teacher.id), where('source', '==', 'google_calendar'));
    const oldSnap = await getDocs(q);

    const deleteBatch = writeBatch(db);
    oldSnap.docs.forEach(d => {
      deleteBatch.delete(d.ref);
    });
    await deleteBatch.commit();

    // 2. Insert new busy slots in batches of up to 450
    const nowIso = new Date().toISOString();
    let savedCount = 0;

    const chunks: CalendarEventItem[][] = [];
    const chunkSize = 400;
    for (let i = 0; i < events.length; i += chunkSize) {
      chunks.push(events.slice(i, i + chunkSize));
    }

    for (const chunk of chunks) {
      const batch = writeBatch(db);
      for (const ev of chunk) {
        // Document ID based on gcal event id
        const docRef = doc(collection(db, 'teacher_busy_slots'));
        const busyTitle = privacyMode ? 'Lịch bận của Cô' : `Bận: ${ev.summary}`;
        
        const slotData: Omit<TeacherBusySlot, 'id'> = {
          teacherId: teacher.id,
          teacherEmail: teacher.email,
          title: busyTitle,
          date: ev.date,
          startTime: ev.isAllDay ? '07:00' : ev.startTime,
          endTime: ev.isAllDay ? '22:00' : ev.endTime,
          source: 'google_calendar',
          calendarEventId: ev.id,
          syncedAt: nowIso
        };
        batch.set(docRef, slotData);
        savedCount++;
      }
      await batch.commit();
    }

    return {
      success: true,
      count: savedCount,
      message: `Đã đồng bộ thành công ${savedCount} khung lịch bận từ Google Calendar của Cô giáo!`
    };
  } catch (error: any) {
    console.error('Lỗi đồng bộ lịch bận giáo viên lên Firestore:', error);
    throw error;
  }
};

/**
 * Remove all synced Google Calendar busy slots for teacher
 */
export const clearTeacherGoogleBusySlots = async (teacherId: string): Promise<void> => {
  const busySlotsRef = collection(db, 'teacher_busy_slots');
  const q = query(busySlotsRef, where('teacherId', '==', teacherId), where('source', '==', 'google_calendar'));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach(d => batch.delete(d.ref));
  await batch.commit();
};

/**
 * Fetch all teacher busy slots from Firestore
 */
export const fetchTeacherBusySlots = async (): Promise<TeacherBusySlot[]> => {
  try {
    const busySlotsRef = collection(db, 'teacher_busy_slots');
    const snap = await getDocs(busySlotsRef);
    return snap.docs.map(d => ({
      id: d.id,
      ...(d.data() as any)
    })) as TeacherBusySlot[];
  } catch (error) {
    console.error('Lỗi tải danh sách teacher_busy_slots:', error);
    return [];
  }
};

/**
 * Time utility: Convert "HH:mm" to minutes from midnight
 */
export const timeToMinutes = (timeStr: string): number => {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/**
 * Check if two time intervals on the same day overlap
 */
export const doTimesOverlap = (
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean => {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);

  return Math.max(s1, s2) < Math.min(e1, e2);
};

export interface BookingComparisonResult {
  hasTeacherConflict: boolean;
  teacherConflictReason?: string;
  hasStudentConflict: boolean;
  studentConflictDetail?: string;
  isAvailable: boolean;
}

/**
 * Compare requested booking time against Teacher Busy Slots, Existing Bookings, and Student's Personal Google Calendar
 */
export const compareBookingTime = (
  date: string,
  startTime: string,
  endTime: string,
  teacherBusySlots: TeacherBusySlot[],
  existingBookings: Booking[],
  studentGoogleEvents: CalendarEventItem[]
): BookingComparisonResult => {
  let hasTeacherConflict = false;
  let teacherConflictReason: string | undefined;

  let hasStudentConflict = false;
  let studentConflictDetail: string | undefined;

  // 1. Check against teacher busy slots for this date
  const conflictingBusySlot = teacherBusySlots.find(
    slot => slot.date === date && doTimesOverlap(startTime, endTime, slot.startTime, slot.endTime)
  );

  if (conflictingBusySlot) {
    hasTeacherConflict = true;
    teacherConflictReason = `Cô giáo có ${conflictingBusySlot.title} (${conflictingBusySlot.startTime} - ${conflictingBusySlot.endTime})`;
  }

  // 2. Check against approved bookings on this date
  if (!hasTeacherConflict) {
    const conflictingBooking = existingBookings.find(
      b => b.date === date && b.status === 'approved' && doTimesOverlap(startTime, endTime, b.startTime, b.endTime)
    );
    if (conflictingBooking) {
      hasTeacherConflict = true;
      teacherConflictReason = conflictingBooking.studentName === 'Lịch bận' 
        ? `Cô giáo đã khóa giờ này (${conflictingBooking.startTime} - ${conflictingBooking.endTime})`
        : `Trùng lịch học đã có người đặt (${conflictingBooking.startTime} - ${conflictingBooking.endTime})`;
    }
  }

  // 3. Check against student's personal Google Calendar events
  const conflictingStudentEvent = studentGoogleEvents.find(
    ev => ev.date === date && (ev.isAllDay || doTimesOverlap(startTime, endTime, ev.startTime, ev.endTime))
  );

  if (conflictingStudentEvent) {
    hasStudentConflict = true;
    studentConflictDetail = conflictingStudentEvent.isAllDay
      ? `Trùng sự kiện cả ngày của bạn: "${conflictingStudentEvent.summary}"`
      : `Trùng lịch cá nhân của bạn: "${conflictingStudentEvent.summary}" (${conflictingStudentEvent.startTime} - ${conflictingStudentEvent.endTime})`;
  }

  return {
    hasTeacherConflict,
    teacherConflictReason,
    hasStudentConflict,
    studentConflictDetail,
    isAvailable: !hasTeacherConflict && !hasStudentConflict
  };
};

/**
 * Smart Slot Suggester: Find slots on a given day that are free for BOTH teacher and student
 */
export const getRecommendedFreeSlots = (
  date: string,
  teacherBusySlots: TeacherBusySlot[],
  existingBookings: Booking[],
  studentGoogleEvents: CalendarEventItem[]
): Array<{ startTime: string; endTime: string; label: string }> => {
  // Standard tutoring blocks throughout the day
  const candidateSlots = [
    { startTime: '08:00', endTime: '09:30', label: 'Sáng sớm (08:00 - 09:30)' },
    { startTime: '09:30', endTime: '11:00', label: 'Sáng (09:30 - 11:00)' },
    { startTime: '14:00', endTime: '15:30', label: 'Đầu giờ chiều (14:00 - 15:30)' },
    { startTime: '15:30', endTime: '17:00', label: 'Cuối chiều (15:30 - 17:00)' },
    { startTime: '18:00', endTime: '19:30', label: 'Tối (18:00 - 19:30)' },
    { startTime: '19:30', endTime: '21:00', label: 'Tối muộn (19:30 - 21:00)' },
    { startTime: '21:00', endTime: '22:00', label: 'Đêm (21:00 - 22:00)' }
  ];

  return candidateSlots.filter(slot => {
    const comp = compareBookingTime(
      date,
      slot.startTime,
      slot.endTime,
      teacherBusySlots,
      existingBookings,
      studentGoogleEvents
    );
    return comp.isAvailable;
  });
};
