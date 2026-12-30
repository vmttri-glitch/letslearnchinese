import type { ExerciseItem, ExerciseSection, ExerciseSubmission } from '../../types';
import { dayKey } from '../../lib/date';

export const TYPES: Record<ExerciseSection['type'], { vi: string; ask: string; long?: boolean }> = {
  translate_vi: { vi: 'Viết nghĩa tiếng Việt', ask: 'Nghĩa tiếng Việt' },
  translate_zh: { vi: 'Viết chữ Hán', ask: 'Gõ chữ Hán' },
  multiple_choice: { vi: 'Trắc nghiệm', ask: '' },
  fill_blank: { vi: 'Điền chỗ trống', ask: 'Viết phần còn thiếu' },
  reorder: { vi: 'Sắp xếp câu', ask: 'Viết lại câu đúng' },
  make_sentence: { vi: 'Đặt câu', ask: 'Câu của bạn', long: true },
  translate_passage: { vi: 'Dịch đoạn văn', ask: 'Bản dịch', long: true },
  reading: { vi: 'Đọc hiểu', ask: 'Câu trả lời', long: true },
  custom: { vi: 'Câu hỏi tự do', ask: 'Câu trả lời', long: true },
};
export const isMine = (e: ExerciseItem, uid: string) => !e.assignedTo?.length || e.assignedTo.includes(uid);
export const isLate = (e: ExerciseItem) => !!e.dueDate && e.dueDate < dayKey();
export const questionCount = (e: ExerciseItem) => e.sections.reduce((n, s) => n + s.questions.length, 0);
export const answered = (s?: ExerciseSubmission) => Object.values(s?.answers ?? {}).filter((a) => a.trim()).length;

/** One question with the learner's answer and its marking, read-only. */
export function Marked({ question, answer, mark, children }: { question: string; answer: string; mark?: { isCorrect?: boolean; correction?: string; teacherNote?: string }; children?: React.ReactNode }) {
  const tone = mark?.isCorrect === true ? 'border-good' : mark?.isCorrect === false ? 'border-verm' : 'border-line';
  return (
    <div className={`border-l-4 pl-4 ${tone}`}>
      <p className="whitespace-pre-wrap font-medium">{question}</p>
      <p className={`mt-1 whitespace-pre-wrap text-lg ${answer.trim() ? '' : 'muted italic'}`}>{answer.trim() || 'Bỏ trống'}</p>
      {children ?? (
        <>
          {mark?.correction && <p className="mt-1"><b className="text-good">Sửa:</b> {mark.correction}</p>}
          {mark?.teacherNote && <p className="muted mt-0.5 text-sm">{mark.teacherNote}</p>}
        </>
      )}
    </div>
  );
}
