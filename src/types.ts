export interface User {
  id: string;
  role: 'teacher' | 'student';
  email: string;
  displayName: string;
  photoURL: string;
  hskLevel?: string;
  lessonsCount: number;
  evaluation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Word {
  id: string;
  userId: string;
  word: string;
  pinyin: string;
  meaning: string;
  example: string;
  teacherExample?: string;
  date: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface TeacherBusySlot {
  id: string;
  teacherId: string;
  teacherEmail: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  source: 'google_calendar' | 'manual';
  calendarEventId?: string;
  syncedAt: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  htmlLink?: string;
}

export interface ExerciseSection {
  title: string;
  type: 'translate_vi' | 'translate_zh' | 'fill_blank' | 'reorder' | 'make_sentence' | 'translate_passage' | 'reading' | 'custom';
  questions: string[];
  splitMode?: 'lines' | 'paragraph';
  passageTitle?: string;
}

export interface ExerciseItem {
  id: string;
  title: string;
  description: string;
  sections: ExerciseSection[];
  isBuiltIn?: boolean;
  createdBy?: string;
  creatorName?: string;
  createdAt?: string;
}

export interface QuestionCorrection {
  isCorrect?: boolean;
  correction?: string;
  teacherNote?: string;
}

export interface ExerciseSubmission {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  studentId: string;
  studentName: string;
  answers: Record<string, string>;
  corrections?: Record<string, QuestionCorrection>;
  status: 'draft' | 'pending' | 'graded';
  score?: string;
  feedback?: string;
  submittedAt: string;
  gradedAt?: string;
}
