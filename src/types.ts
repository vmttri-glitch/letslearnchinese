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
  // --- memory tracking (missing on words saved by the old app) ---
  kind?: 'word' | 'grammar';
  box?: number;
  due?: string;
  lapses?: number;
  status?: 'new' | 'known' | 'forgot';
  lastTested?: string;
  lessonId?: string;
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
  type: 'translate_vi' | 'translate_zh' | 'fill_blank' | 'reorder' | 'make_sentence' | 'translate_passage' | 'reading' | 'multiple_choice' | 'custom';
  questions: string[];
  splitMode?: 'lines' | 'paragraph';
  passageTitle?: string;
  /** multiple_choice only: one entry per question (Firestore has no nested arrays) */
  choices?: { list: string[] }[];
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
  hsk?: number;
  dueDate?: string;
  /** empty or missing = whole class */
  assignedTo?: string[];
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
  aiGrade?: AiGrade;
}

export interface AiGrade {
  score: number;
  feedback: string;
  items: Record<string, QuestionCorrection>;
  gradedAt: string;
}

export type SkillKey = 'vocab' | 'grammar' | 'listening' | 'speaking' | 'reading' | 'writing';
export type Skills = Record<SkillKey, number>;

export type RoleKey = 'sinh' | 'dan' | 'tinh' | 'suu';
export interface Avatar {
  role: RoleKey;
  paint: number;
  color: string;
}

export interface ForgottenWord {
  word: string;
  pinyin: string;
  meaning: string;
  at: string;
}

/** Public character sheet: everyone signed in can read it, so it never holds an email address. */
export interface Profile {
  id: string;
  displayName: string;
  photoURL: string;
  role: 'teacher' | 'student';
  avatar: Avatar;
  goal: string;
  skills: Skills;
  xp: number;
  streak: number;
  lastActive: string;
  /** xp per day, 'yyyy-MM-dd' -> xp */
  days: Record<string, number>;
  learned: number;
  remembered: number;
  forgotten: ForgottenWord[];
  daily: { date: string; correct: number; total: number } | null;
  arena: { wins: number; losses: number; rating: number; /** last online match counted */ last?: string };
  createdAt: string;
}

export interface Lesson {
  id: string;
  userId: string;
  date: string;
  title: string;
  summary: string;
  wordCount: number;
  grammarCount: number;
  source: string;
  createdAt: string;
}

export interface GameRecord {
  id?: string;
  studentId: string;
  studentName: string;
  gameType: string;
  level: string;
  score: number;
  accuracy: number;
  totalWords: number;
  correctWords: number;
  timeSpentSeconds: number;
  playedAt: string;
}

export interface Fighter {
  uid: string;
  name: string;
  avatar: Avatar;
  level: number;
  rating: number;
  attack: number;
  crit: number;
  /** question index the fighter is on */
  idx: number;
  correct: number;
  combo: number;
  damage: number;
  done: boolean;
  quit: boolean;
}

export interface Match {
  id: string;
  level: string;
  seed: number;
  status: 'waiting' | 'playing' | 'cancelled';
  host: Fighter;
  guest: Fighter | null;
  createdAt: string;
}
