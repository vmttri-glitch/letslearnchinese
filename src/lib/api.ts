import { auth } from '../firebase';
import type { AiGrade, ExerciseItem, ExerciseSection } from '../types';

async function call<T>(path: string, body: FormData | object): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, ...(form ? {} : { 'Content-Type': 'application/json' }) },
      body: form ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Object.assign(new Error(data?.error || 'Máy chủ chưa phản hồi. Vui lòng thử lại.'), { reason: data?.reason as string | undefined });
  return data;
}

export interface LessonEntry { word: string; pinyin: string; meaning: string; example: string }
export interface LessonDraft { title: string; summary: string; words: LessonEntry[]; grammar: LessonEntry[] }
export const readLesson = (file: File | null, text: string) => {
  const f = new FormData();
  f.append('text', text);
  if (file) f.append('file', file);
  return call<LessonDraft>('/api/lesson', f);
};

export interface DailyQuestion { id: string; ask: string; show: string; sub: string; options: string[]; answer: number; explain: string }
export const dailyQuestions = (items: object[], band: number) => call<{ questions: DailyQuestion[] }>('/api/daily', { items, band });

export const draftExercise = (request: string, band: number, words: string) =>
  call<{ title: string; description: string; sections: ExerciseSection[] }>('/api/exercise', { request, band, words });

export async function gradeHomework(ex: ExerciseItem, answers: Record<string, string>): Promise<AiGrade> {
  const questions = ex.sections.flatMap((s, si) =>
    s.questions.map((question, qi) => ({ key: `${si}-${qi}`, section: s.title, type: s.type, question, choices: s.choices?.[qi]?.list, answer: answers[`${si}-${qi}`] || '' })),
  );
  const g = await call<Omit<AiGrade, 'gradedAt'>>('/api/grade', { title: ex.title, questions });
  return { ...g, gradedAt: new Date().toISOString() };
}

export interface Line { zh: string; pinyin: string; vi: string }
export interface SpeakReply { heard: string; score: number; tip: string; better: string; reply: Line; suggest: Line[] }
export const speakTurn = (payload: object, audio?: Blob) => {
  const f = new FormData();
  f.append('payload', JSON.stringify(payload));
  if (audio) f.append('audio', audio, 'speech.wav');
  return call<SpeakReply>('/api/speak', f);
};
