import { useState, useEffect } from 'react';
import { User, ExerciseSubmission, ExerciseItem, ExerciseSection, QuestionCorrection } from '../types';
import { db } from '../firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { EXERCISES } from '../data/exercises';
import { getQuestionHint } from '../data/hints';
import { 
  Edit3, Check, CheckCircle2, ArrowLeft, Send, Save, AlertCircle, 
  Clock, Eye, Plus, Trash2, BookPlus, FileText, Layers, Sparkles,
  Lightbulb, HelpCircle, MessageSquare, CheckCheck, X, Award,
  BookOpen, AlignLeft, Copy, CheckCheck as CopySuccess
} from 'lucide-react';
import { format } from 'date-fns';

interface FormSectionState {
  title: string;
  type: ExerciseSection['type'];
  rawQuestions: string;
  splitMode: 'lines' | 'paragraph';
}

export default function ExercisesTab({ user }: { user: User }) {
  const [submissions, setSubmissions] = useState<ExerciseSubmission[]>([]);
  const [customExercises, setCustomExercises] = useState<ExerciseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  
  // Student state
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [activeSubmission, setActiveSubmission] = useState<ExerciseSubmission | null>(null);
  
  // Hint states for questions (keyed by `sectionIndex-questionIndex`)
  const [showHints1, setShowHints1] = useState<Record<string, boolean>>({});
  const [showHints2, setShowHints2] = useState<Record<string, boolean>>({});

  // Teacher grading state
  const [teacherView, setTeacherView] = useState<'submissions' | 'bank'>('submissions');
  const [selectedSubmission, setSelectedSubmission] = useState<ExerciseSubmission | null>(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState('');
  const [teacherCorrections, setTeacherCorrections] = useState<Record<string, QuestionCorrection>>({});
  const [expandedCorrectionInputs, setExpandedCorrectionInputs] = useState<Record<string, boolean>>({});

  // Exercise Creator state for teachers
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSections, setFormSections] = useState<FormSectionState[]>([
    {
      title: 'Phần 1: Viết nghĩa tiếng Việt cho các từ sau',
      type: 'translate_vi',
      rawQuestions: '其实\n实际\n及时\n即使',
      splitMode: 'lines'
    }
  ]);

  useEffect(() => {
    fetchSubmissions();
    fetchCustomExercises();
  }, [user]);

  const fetchSubmissions = async () => {
    try {
      const submissionsRef = collection(db, 'exercise_submissions');
      let q;
      if (user.role === 'teacher') {
        q = query(submissionsRef, orderBy('submittedAt', 'desc'));
      } else {
        q = query(submissionsRef, where('studentId', '==', user.id));
      }
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as ExerciseSubmission));
      
      let filteredData = data;
      if (user.role === 'teacher') {
        filteredData = data.filter(d => d.status !== 'draft');
      } else {
        filteredData.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
      }
      
      setSubmissions(filteredData);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    }
  };

  const fetchCustomExercises = async () => {
    try {
      const exercisesRef = collection(db, 'exercises');
      const snap = await getDocs(exercisesRef);
      const items = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as ExerciseItem));
      items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setCustomExercises(items);
    } catch (error) {
      console.error("Error fetching custom exercises:", error);
    } finally {
      setLoading(false);
    }
  };

  // Combine built-in exercises with teacher created ones
  const allExercises: ExerciseItem[] = [
    ...(EXERCISES.map(e => ({ ...e, isBuiltIn: true })) as ExerciseItem[]),
    ...customExercises
  ];

  const handleAnswerChange = (questionKey: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionKey]: value }));
  };

  const toggleHint1 = (questionKey: string) => {
    setShowHints1(prev => ({ ...prev, [questionKey]: !prev[questionKey] }));
  };

  const toggleHint2 = (questionKey: string) => {
    setShowHints2(prev => ({ ...prev, [questionKey]: !prev[questionKey] }));
  };

  const handleFillAnswer = (questionKey: string, answerText: string) => {
    setAnswers(prev => ({ ...prev, [questionKey]: answerText }));
  };

  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSelectExercise = (ex: ExerciseItem, specificSubmission?: ExerciseSubmission) => {
    const existing = specificSubmission || submissions.find(s => s.exerciseId === ex.id);
    if (existing) {
      setActiveSubmission(existing);
      setAnswers(existing.answers || {});
    } else {
      setActiveSubmission(null);
      setAnswers({});
    }
    setShowHints1({});
    setShowHints2({});
    setSaveMessage(null);
    setSelectedExercise(ex);
  };

  const toggleAllHints1 = (show: boolean) => {
    if (!selectedExercise) return;
    const newHints: Record<string, boolean> = {};
    selectedExercise.sections.forEach((sec, sIdx) => {
      sec.questions.forEach((_, qIdx) => {
        newHints[`${sIdx}-${qIdx}`] = show;
      });
    });
    setShowHints1(newHints);
  };

  const toggleAllHints2 = (show: boolean) => {
    if (!selectedExercise) return;
    const newHints: Record<string, boolean> = {};
    selectedExercise.sections.forEach((sec, sIdx) => {
      sec.questions.forEach((_, qIdx) => {
        newHints[`${sIdx}-${qIdx}`] = show;
      });
    });
    setShowHints2(newHints);
  };

  const handleSave = async (status: 'draft' | 'pending') => {
    if (!selectedExercise) return;
    setIsSaving(true);
    setSaveMessage(null);

    try {
      const cleanAnswers: Record<string, string> = {};
      Object.entries(answers).forEach(([k, v]) => {
        if (typeof v === 'string') {
          cleanAnswers[k] = v;
        }
      });

      const submissionData: Omit<ExerciseSubmission, 'id'> = {
        exerciseId: selectedExercise.id,
        exerciseTitle: selectedExercise.title,
        studentId: user.id,
        studentName: user.displayName || 'Học viên',
        answers: cleanAnswers,
        status,
        submittedAt: new Date().toISOString()
      };
      
      if (activeSubmission) {
        await updateDoc(doc(db, 'exercise_submissions', activeSubmission.id), submissionData as any);
        setActiveSubmission({ ...activeSubmission, ...submissionData });
      } else {
        const docRef = await addDoc(collection(db, 'exercise_submissions'), submissionData);
        setActiveSubmission({ id: docRef.id, ...submissionData });
      }

      setSaveMessage({
        type: 'success',
        text: status === 'draft' 
          ? 'Đã lưu nháp bài làm thành công! Bạn có thể quay lại làm tiếp bất cứ lúc nào.' 
          : 'Đã nộp bài thành công cho giáo viên chấm!'
      });

      fetchSubmissions();
    } catch (error: any) {
      console.error('Error saving submission:', error);
      setSaveMessage({
        type: 'error',
        text: 'Có lỗi xảy ra khi lưu: ' + (error?.message || 'Vui lòng thử lại.')
      });
    } finally {
      setIsSaving(false);
    }
  };

  // --- Teacher Grading Handlers ---
  const handleOpenGradeSubmission = (sub: ExerciseSubmission) => {
    setSelectedSubmission(sub);
    setScore(sub.score || '');
    setFeedback(sub.feedback || '');
    setTeacherCorrections(sub.corrections || {});

    // Automatically expand inputs that have existing notes/corrections
    const expanded: Record<string, boolean> = {};
    if (sub.corrections) {
      Object.entries(sub.corrections).forEach(([k, v]) => {
        if (v.correction || v.teacherNote || v.isCorrect !== undefined) {
          expanded[k] = true;
        }
      });
    }
    setExpandedCorrectionInputs(expanded);
  };

  const handleSetQuestionCorrect = (key: string, isCorrect: boolean) => {
    setTeacherCorrections(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        isCorrect: prev[key]?.isCorrect === isCorrect ? undefined : isCorrect
      }
    }));
  };

  const handleUpdateQuestionCorrection = (key: string, field: 'correction' | 'teacherNote', val: string) => {
    setTeacherCorrections(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: val
      }
    }));
  };

  const toggleExpandCorrectionInput = (key: string) => {
    setExpandedCorrectionInputs(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGradeSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;
    setIsSaving(true);
    
    try {
      // Clean up empty corrections - STRICTLY PREVENT any undefined values in Firestore
      const cleanedCorrections: Record<string, QuestionCorrection> = {};
      Object.entries(teacherCorrections).forEach(([k, v]) => {
        const item: QuestionCorrection = {};
        if (typeof v.isCorrect === 'boolean') {
          item.isCorrect = v.isCorrect;
        }
        if (typeof v.correction === 'string' && v.correction.trim()) {
          item.correction = v.correction.trim();
        }
        if (typeof v.teacherNote === 'string' && v.teacherNote.trim()) {
          item.teacherNote = v.teacherNote.trim();
        }
        if (Object.keys(item).length > 0) {
          cleanedCorrections[k] = item;
        }
      });

      const updateData: Record<string, any> = {
        status: 'graded',
        score: score.trim() || '10',
        feedback: feedback.trim() || '',
        corrections: cleanedCorrections,
        gradedAt: new Date().toISOString()
      };

      await updateDoc(doc(db, 'exercise_submissions', selectedSubmission.id), updateData);
      
      setSelectedSubmission(null);
      setScore('');
      setFeedback('');
      setTeacherCorrections({});
      await fetchSubmissions();
      alert('Đã lưu kết quả chấm bài và gửi cho học viên thành công!');
    } catch (error: any) {
      console.error('Error grading submission:', error);
      alert('Không thể lưu kết quả chấm: ' + (error?.message || 'Vui lòng thử lại.'));
    } finally {
      setIsSaving(false);
    }
  };

  // --- Teacher Exercise Creator Handlers ---
  const handleOpenCreateExercise = () => {
    setEditingExerciseId(null);
    setFormTitle('');
    setFormDescription('Luyện tập từ vựng, ngữ pháp, dịch đoạn văn và kiểm tra tiến độ học tập.');
    setFormSections([
      {
        title: 'Phần 1: Viết nghĩa tiếng Việt cho các từ sau',
        type: 'translate_vi',
        rawQuestions: '其实\n实际\n及时\n即使',
        splitMode: 'lines'
      },
      {
        title: 'Phần 2: Đánh máy hán tự cho các từ sau',
        type: 'translate_zh',
        rawQuestions: 'Thậm chí\nSoi gương\nPhù hợp',
        splitMode: 'lines'
      },
      {
        title: 'Phần 3: Dịch đoạn văn sau sang tiếng Việt (Giữ nguyên cả đoạn)',
        type: 'translate_passage',
        rawQuestions: '其实，买东西不一定要买最贵的，而应该买最合适的。很多人以为只要价格贵，质量就一定好，实际上并不完全是这样。买衣服的时候，除了看颜色和样式以外，更重要的是看质量和穿着是否舒服。',
        splitMode: 'paragraph'
      }
    ]);
    setIsCreatingExercise(true);
  };

  const handleOpenEditExercise = (ex: ExerciseItem) => {
    if (ex.isBuiltIn) return;
    setEditingExerciseId(ex.id);
    setFormTitle(ex.title);
    setFormDescription(ex.description);
    setFormSections(
      ex.sections.map(s => {
        const isPara = s.splitMode === 'paragraph' || s.type === 'translate_passage' || s.type === 'reading';
        return {
          title: s.title,
          type: s.type,
          rawQuestions: (s.questions || []).join(isPara ? '\n\n' : '\n'),
          splitMode: s.splitMode || (isPara ? 'paragraph' : 'lines')
        };
      })
    );
    setIsCreatingExercise(true);
  };

  const handleAddSection = (type: ExerciseSection['type'] = 'make_sentence', splitMode: 'lines' | 'paragraph' = 'lines') => {
    const isParagraphType = splitMode === 'paragraph' || type === 'translate_passage' || type === 'reading';
    setFormSections(prev => [
      ...prev,
      {
        title: isParagraphType 
          ? `Phần ${prev.length + 1}: Dịch đoạn văn (Giữ nguyên cả đoạn)` 
          : `Phần ${prev.length + 1}: Luyện tập`,
        type: type,
        rawQuestions: isParagraphType ? '' : '',
        splitMode: splitMode
      }
    ]);
  };

  const handleRemoveSection = (index: number) => {
    if (formSections.length <= 1) {
      alert('Bài tập cần có ít nhất 1 phần câu hỏi.');
      return;
    }
    setFormSections(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateSectionField = (index: number, field: keyof FormSectionState, val: any) => {
    setFormSections(prev => prev.map((sec, i) => {
      if (i === index) {
        const updated = { ...sec, [field]: val };
        // Auto adjust splitMode if switching to translate_passage or reading
        if (field === 'type' && (val === 'translate_passage' || val === 'reading')) {
          updated.splitMode = 'paragraph';
        }
        return updated;
      }
      return sec;
    }));
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      alert('Vui lòng nhập tiêu đề bài tập.');
      return;
    }

    const formattedSections: ExerciseSection[] = formSections.map(sec => {
      let qList: string[] = [];
      const isParagraphMode = sec.splitMode === 'paragraph' || sec.type === 'translate_passage' || sec.type === 'reading';

      if (isParagraphMode) {
        // In paragraph mode: if teacher separates multiple paragraphs with blank lines (double newline), split by double newline.
        // Otherwise, keep the entire raw text as 1 complete paragraph question!
        const paragraphs = sec.rawQuestions
          .split(/\n\s*\n/)
          .map(p => p.trim())
          .filter(Boolean);
        
        qList = paragraphs.length > 0 ? paragraphs : (sec.rawQuestions.trim() ? [sec.rawQuestions.trim()] : []);
      } else {
        // Standard line-by-line sentence splitting
        qList = sec.rawQuestions
          .split('\n')
          .map(q => q.trim())
          .filter(Boolean);
      }

      return {
        title: sec.title.trim() || 'Phần câu hỏi',
        type: sec.type,
        splitMode: sec.splitMode,
        questions: qList.length > 0 ? qList : ['(Chưa nhập nội dung)']
      };
    });

    setIsSaving(true);
    try {
      if (editingExerciseId) {
        const exRef = doc(db, 'exercises', editingExerciseId);
        await updateDoc(exRef, {
          title: formTitle.trim(),
          description: formDescription.trim(),
          sections: formattedSections,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, 'exercises'), {
          title: formTitle.trim(),
          description: formDescription.trim() || 'Bài tập tự luyện tiếng Trung',
          sections: formattedSections,
          createdBy: user.id,
          creatorName: user.displayName || 'Cô Như Quỳnh',
          createdAt: new Date().toISOString()
        });
      }

      await fetchCustomExercises();
      setIsCreatingExercise(false);
      setEditingExerciseId(null);
    } catch (err: any) {
      console.error('Error saving exercise:', err);
      alert('Có lỗi khi lưu bài tập: ' + (err?.message || 'Vui lòng thử lại.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExercise = async (exId: string, exTitle: string) => {
    if (!confirm(`Cô giáo có chắc chắn muốn xóa bài tập "${exTitle}"?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'exercises', exId));
      await fetchCustomExercises();
    } catch (err: any) {
      console.error('Error deleting exercise:', err);
      alert('Không thể xóa bài tập: ' + (err?.message || 'Vui lòng thử lại.'));
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  // ==========================================
  // VIEW: TEACHER CREATE / EDIT EXERCISE FORM
  // ==========================================
  if (user.role === 'teacher' && isCreatingExercise) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setIsCreatingExercise(false)}
            className="flex items-center gap-2 text-stone-600 hover:text-stone-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft size={16} /> Quay lại danh sách bài tập
          </button>
          <span className="text-xs text-stone-400">
            {editingExerciseId ? 'Đang chỉnh sửa bài tập' : 'Soạn bài tập mới'}
          </span>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 md:p-8 shadow-sm">
          <div className="border-b border-stone-100 pb-5 mb-6">
            <h2 className="text-2xl font-bold text-stone-800">
              {editingExerciseId ? 'Chỉnh sửa bài tập' : 'Tạo bài tập mới cho học viên'}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Cô giáo có thể soạn các phần từ vựng, ngữ pháp từng câu hoặc <strong>dịch cả đoạn văn dài</strong> (tùy chọn giữ nguyên đoạn văn không tự tách câu).
            </p>
          </div>

          <form onSubmit={handleSaveExercise} className="space-y-6">
            <div className="grid grid-cols-1 gap-5">
              <div>
                <label className="block text-sm font-semibold text-stone-800">
                  Tiêu đề bài tập <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="Ví dụ: Bài tập HSK4 Bài 6 - Đồ ăn & Mua sắm"
                  className="mt-1.5 block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-800">
                  Mô tả bài tập
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Ví dụ: Ôn tập từ vựng, ngữ pháp liên từ và luyện dịch đoạn văn hoàn chỉnh."
                  className="mt-1.5 block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Sections Builder */}
            <div className="space-y-5 pt-4 border-t border-stone-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-stone-800">Các phần câu hỏi & đoạn văn ({formSections.length})</h3>
                  <p className="text-xs text-stone-500">Lựa chọn giữa dạng câu hỏi từng dòng hoặc giữ nguyên cả đoạn văn liền mạch.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddSection('make_sentence', 'lines')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 px-3 py-2 text-xs font-bold transition-colors"
                  >
                    <Plus size={14} /> Thêm phần từng câu
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSection('translate_passage', 'paragraph')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-2 text-xs font-bold transition-colors shadow-2xs"
                  >
                    <BookOpen size={14} /> + Thêm phần Đoạn văn
                  </button>
                </div>
              </div>

              {formSections.map((sec, idx) => {
                const isParagraphMode = sec.splitMode === 'paragraph' || sec.type === 'translate_passage' || sec.type === 'reading';
                
                // Count lines vs paragraphs
                const linesCount = sec.rawQuestions.split('\n').map(l => l.trim()).filter(Boolean).length;
                const paragraphsCount = sec.rawQuestions.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).length;
                const charCount = sec.rawQuestions.trim().length;

                return (
                  <div key={idx} className={`rounded-xl border p-5 space-y-4 relative transition-all ${
                    isParagraphMode 
                      ? 'border-amber-300 bg-amber-50/40 shadow-xs' 
                      : 'border-stone-200 bg-stone-50/60'
                  }`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold ${
                          isParagraphMode ? 'bg-amber-200 text-amber-900' : 'bg-orange-100 text-orange-800'
                        }`}>
                          {isParagraphMode ? <BookOpen size={13} /> : <Layers size={13} />} 
                          Phần {idx + 1} {isParagraphMode ? '(Đoạn văn)' : ''}
                        </span>
                        
                        {isParagraphMode && (
                          <span className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded border border-amber-200">
                            📑 Giữ nguyên đoạn văn (Không tự tách câu)
                          </span>
                        )}
                      </div>

                      {formSections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(idx)}
                          className="text-stone-400 hover:text-red-600 transition-colors p-1"
                          title="Xóa phần này"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Tiêu đề phần
                        </label>
                        <input
                          type="text"
                          required
                          value={sec.title}
                          onChange={e => handleUpdateSectionField(idx, 'title', e.target.value)}
                          placeholder={isParagraphMode ? "Ví dụ: Phần 3: Dịch đoạn văn sau sang tiếng Việt" : "Ví dụ: Phần 1: Viết nghĩa tiếng Việt cho những từ sau"}
                          className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm px-3 py-2 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-stone-700 mb-1">
                          Dạng bài tập
                        </label>
                        <select
                          value={sec.type}
                          onChange={e => handleUpdateSectionField(idx, 'type', e.target.value)}
                          className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm px-3 py-2 bg-white font-medium"
                        >
                          <option value="translate_vi">📝 Dịch từ / câu sang tiếng Việt</option>
                          <option value="translate_zh">⌨️ Đánh máy chữ Hán</option>
                          <option value="translate_passage">📑 Dịch đoạn văn (Giữ nguyên đoạn)</option>
                          <option value="reading">📖 Đọc hiểu đoạn văn</option>
                          <option value="fill_blank">✏️ Điền vào chỗ trống</option>
                          <option value="reorder">🔀 Sắp xếp câu</option>
                          <option value="make_sentence">✍️ Đặt câu</option>
                          <option value="custom">💡 Câu hỏi tự do</option>
                        </select>
                      </div>
                    </div>

                    {/* Content Splitting Mode Selector */}
                    <div className="bg-white p-3.5 rounded-xl border border-stone-200">
                      <label className="block text-xs font-bold text-stone-700 mb-2">
                        Tùy chọn cấu trúc nội dung (Option phân tách câu / đoạn):
                      </label>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          sec.splitMode !== 'paragraph'
                            ? 'border-orange-400 bg-orange-50/60 ring-1 ring-orange-400'
                            : 'border-stone-200 hover:bg-stone-50'
                        }`}>
                          <input
                            type="radio"
                            name={`splitMode-${idx}`}
                            checked={sec.splitMode !== 'paragraph'}
                            onChange={() => handleUpdateSectionField(idx, 'splitMode', 'lines')}
                            className="mt-0.5 text-orange-600 focus:ring-orange-500"
                          />
                          <div>
                            <span className="text-xs font-bold text-stone-800 block">📄 Tự động tách câu (Mỗi dòng 1 câu)</span>
                            <span className="text-[11px] text-stone-500 leading-snug block mt-0.5">
                              Mỗi dòng là một câu hỏi hoặc từ vựng độc lập.
                            </span>
                          </div>
                        </label>

                        <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          sec.splitMode === 'paragraph'
                            ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500'
                            : 'border-stone-200 hover:bg-stone-50'
                        }`}>
                          <input
                            type="radio"
                            name={`splitMode-${idx}`}
                            checked={sec.splitMode === 'paragraph'}
                            onChange={() => handleUpdateSectionField(idx, 'splitMode', 'paragraph')}
                            className="mt-0.5 text-amber-600 focus:ring-amber-500"
                          />
                          <div>
                            <span className="text-xs font-bold text-amber-950 block">📑 Giữ nguyên cả đoạn văn (Không tự tách câu)</span>
                            <span className="text-[11px] text-amber-800 leading-snug block mt-0.5">
                              Toàn bộ đoạn văn được giữ nguyên vẹn để học viên dịch hoặc làm bài trọn vẹn trong ô văn bản lớn.
                            </span>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-stone-700">
                          {isParagraphMode 
                            ? 'Nội dung đoạn văn (Nhập hoặc dán toàn bộ đoạn văn tiếng Trung/Việt)' 
                            : 'Danh sách câu hỏi / từ vựng (Nhập mỗi câu hoặc từ trên một dòng)'}
                        </label>
                        <span className={`text-xs font-semibold ${isParagraphMode ? 'text-amber-800 font-bold' : 'text-orange-600'}`}>
                          {isParagraphMode 
                            ? `${paragraphsCount > 1 ? `${paragraphsCount} đoạn văn` : '1 đoạn văn hoàn chỉnh'} (${charCount} ký tự)` 
                            : `${linesCount} câu hỏi được ghi nhận`}
                        </span>
                      </div>
                      
                      <textarea
                        rows={isParagraphMode ? 6 : 4}
                        required
                        value={sec.rawQuestions}
                        onChange={e => handleUpdateSectionField(idx, 'rawQuestions', e.target.value)}
                        placeholder={
                          isParagraphMode
                            ? `其实，买东西不一定要买最贵的，而应该买最合适的。很多人以为只要价格贵，质量就一定好，实际上并不完全是这样。买衣服的时候，除了看颜色和样式以外，更重要的是看质量和穿着是否舒服。`
                            : `其实\n实际\n及时\n即使`
                        }
                        className="block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 text-sm font-sans p-3 bg-white leading-relaxed"
                      />

                      {isParagraphMode && (
                        <p className="mt-1 text-[11px] text-stone-500 italic">
                          💡 Mẹo: Cô giáo có thể xuống dòng thoải mái. Nếu muốn có 2 đoạn văn riêng biệt trong cùng 1 phần, hãy cách nhau bằng 1 dòng trống (Enter 2 lần).
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsCreatingExercise(false)}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 transition-colors disabled:opacity-50"
              >
                <Save size={16} />
                {isSaving ? 'Đang lưu bài tập...' : (editingExerciseId ? 'Cập nhật bài tập' : 'Lưu & Phát hành bài tập')}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: STUDENT WORKING ON EXERCISE
  // ==========================================
  if (selectedExercise) {
    const isGraded = activeSubmission?.status === 'graded';
    const corrections = activeSubmission?.corrections || {};

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button 
            onClick={() => {
              setSelectedExercise(null);
              setSaveMessage(null);
            }}
            className="flex items-center gap-2 text-stone-600 hover:text-stone-900 font-medium text-sm transition-colors"
          >
            <ArrowLeft size={16} /> Quay lại danh sách bài tập
          </button>
          
          {activeSubmission && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 hidden sm:inline">Trạng thái:</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                activeSubmission.status === 'graded' 
                  ? 'bg-green-100 text-green-800' 
                  : activeSubmission.status === 'pending' 
                  ? 'bg-amber-100 text-amber-800' 
                  : 'bg-blue-100 text-blue-800'
              }`}>
                {activeSubmission.status === 'graded' ? <CheckCircle2 size={13} /> : activeSubmission.status === 'pending' ? <Clock size={13} /> : <Save size={13} />}
                {activeSubmission.status === 'graded' 
                  ? `Đã chấm (${activeSubmission.score})` 
                  : activeSubmission.status === 'pending' 
                  ? 'Đang chờ cô giáo chấm' 
                  : 'Bản nháp tự lưu'}
              </span>
            </div>
          )}
        </div>

        {/* Graded Evaluation Banner for Student */}
        {isGraded && (
          <div className="rounded-2xl border border-green-300 bg-gradient-to-r from-green-50 via-emerald-50 to-teal-50 p-5 md:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-green-200/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-green-600 text-white flex items-center justify-center shadow-md">
                  <Award size={26} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-green-950">Bài tập đã được chấm điểm</h3>
                    <span className="rounded-full bg-green-200 text-green-900 text-xs px-2.5 py-0.5 font-bold">
                      {activeSubmission.score}
                    </span>
                  </div>
                  <p className="text-xs text-green-800 mt-0.5">
                    Cô Như Quỳnh đã kiểm tra và ghi chú chi tiết từng câu, đoạn văn bên dưới.
                  </p>
                </div>
              </div>

              {activeSubmission.gradedAt && (
                <span className="text-xs text-green-700 font-medium">
                  Chấm lúc: {format(new Date(activeSubmission.gradedAt), 'HH:mm dd/MM/yyyy')}
                </span>
              )}
            </div>

            {activeSubmission.feedback && (
              <div className="mt-4 bg-white/80 rounded-xl p-3.5 border border-green-200 text-sm">
                <span className="font-bold text-green-900 block mb-1">💬 Nhận xét tổng quan của cô giáo:</span>
                <p className="text-stone-800 leading-relaxed whitespace-pre-wrap">{activeSubmission.feedback}</p>
              </div>
            )}
          </div>
        )}

        {/* Status notification banner */}
        {activeSubmission?.status === 'pending' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 flex items-start gap-3 text-sm">
            <Clock size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Bạn đang chỉnh sửa bài tập đang trong hàng chờ chấm.</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Bạn có thể sửa lại câu trả lời và bấm <strong>"Cập nhật & Nộp lại bài"</strong> để cô giáo nhận được bài mới nhất, hoặc bấm <strong>"Chuyển về bản nháp"</strong> nếu muốn làm tiếp sau.
              </p>
            </div>
          </div>
        )}

        {saveMessage && (
          <div className={`rounded-xl border p-4 text-sm flex items-center gap-3 ${
            saveMessage.type === 'success' 
              ? 'border-green-200 bg-green-50 text-green-900' 
              : 'border-red-200 bg-red-50 text-red-900'
          }`}>
            {saveMessage.type === 'success' ? (
              <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
            ) : (
              <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
            )}
            <span>{saveMessage.text}</span>
          </div>
        )}

        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="border-b border-stone-100 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-stone-800">{selectedExercise.title}</h2>
              <p className="mt-1 text-sm text-stone-500">{selectedExercise.description}</p>
            </div>

            {/* Quick Global Hint Controls */}
            <div className="flex flex-wrap items-center gap-2 bg-stone-50 p-2 rounded-xl border border-stone-200 text-xs">
              <span className="font-semibold text-stone-600 flex items-center gap-1">
                <HelpCircle size={14} className="text-orange-600" />
                Công cụ hỗ trợ:
              </span>
              <button
                type="button"
                onClick={() => toggleAllHints1(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-2.5 py-1 rounded-md font-semibold transition-colors flex items-center gap-1"
              >
                <Lightbulb size={12} className="fill-amber-500 text-amber-600" /> Hiện tất cả Hint 1
              </button>
              <button
                type="button"
                onClick={() => { toggleAllHints1(false); toggleAllHints2(false); }}
                className="bg-stone-200 hover:bg-stone-300 text-stone-700 px-2.5 py-1 rounded-md font-semibold transition-colors"
              >
                Ẩn hết gợi ý
              </button>
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleSave('pending'); }} className="space-y-8">
            {selectedExercise.sections.map((section, sIdx) => {
              const isParagraphMode = section.splitMode === 'paragraph' || section.type === 'translate_passage' || section.type === 'reading';

              return (
                <div key={sIdx} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-orange-100 pb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-orange-800">
                        {section.title}
                      </h3>
                      {isParagraphMode && (
                        <span className="rounded bg-amber-100 text-amber-900 text-[11px] font-bold px-2 py-0.5">
                          Đoạn văn
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-stone-400 font-medium">
                      {isParagraphMode ? `${section.questions.length} đoạn văn` : `${section.questions.length} câu`}
                    </span>
                  </div>
                  
                  {/* Case 1: Compact Vocabulary Grid */}
                  {!isParagraphMode && (section.type === 'translate_vi' || section.type === 'translate_zh') ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {section.questions.map((q, qIdx) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(q, section.type);
                        const isH1Open = !!showHints1[key];
                        const isH2Open = !!showHints2[key];
                        const questionCorrection = corrections[key];

                        return (
                          <div 
                            key={key} 
                            className={`flex flex-col gap-2 p-3.5 rounded-xl border transition-all ${
                              questionCorrection?.isCorrect === true
                                ? 'border-green-300 bg-green-50/40'
                                : questionCorrection?.isCorrect === false
                                ? 'border-red-300 bg-red-50/40'
                                : questionCorrection?.teacherNote || questionCorrection?.correction
                                ? 'border-amber-300 bg-amber-50/30'
                                : 'border-stone-200 bg-stone-50/60 hover:bg-stone-50 hover:border-orange-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 truncate">
                                <label className="text-base font-bold text-stone-900 tracking-wide">{q}</label>
                                {isGraded && questionCorrection?.isCorrect !== undefined && (
                                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    questionCorrection.isCorrect 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-red-100 text-red-800'
                                  }`}>
                                    {questionCorrection.isCorrect ? <Check size={11} /> : <X size={11} />}
                                    {questionCorrection.isCorrect ? 'Đúng' : 'Cần sửa'}
                                  </span>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
                                    isH1Open 
                                      ? 'bg-amber-200 text-amber-900 shadow-2xs' 
                                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                  }`}
                                  title="Gợi ý 1: Pinyin / Gợi ý sơ khai"
                                >
                                  <Lightbulb size={12} className={isH1Open ? 'fill-amber-500 text-amber-600' : ''} />
                                  Hint 1
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleHint2(key)}
                                  className={`px-2 py-1 rounded text-[11px] font-bold flex items-center gap-1 transition-all ${
                                    isH2Open 
                                      ? 'bg-emerald-200 text-emerald-900 shadow-2xs' 
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                  }`}
                                  title="Gợi ý 2: Đáp án tham khảo"
                                >
                                  <Sparkles size={12} className={isH2Open ? 'fill-emerald-500 text-emerald-600' : ''} />
                                  Hint 2
                                </button>
                              </div>
                            </div>

                            {/* Teacher's Per-question Correction Display */}
                            {isGraded && (questionCorrection?.correction || questionCorrection?.teacherNote) && (
                              <div className="space-y-1.5 pt-1">
                                {questionCorrection.correction && (
                                  <div className="text-xs bg-emerald-100 text-emerald-950 p-2 rounded-lg border border-emerald-300 font-medium">
                                    <span className="font-bold text-emerald-900 flex items-center gap-1">
                                      <CheckCheck size={13} className="text-emerald-700" /> Cô giáo sửa:
                                    </span>
                                    <p className="mt-0.5 text-emerald-950 font-semibold">{questionCorrection.correction}</p>
                                  </div>
                                )}
                                {questionCorrection.teacherNote && (
                                  <div className="text-xs bg-amber-100/90 text-amber-950 p-2 rounded-lg border border-amber-300 font-medium">
                                    <span className="font-bold text-amber-900 flex items-center gap-1">
                                      <MessageSquare size={12} className="text-amber-700" /> Nhắc nhở của cô:
                                    </span>
                                    <p className="mt-0.5 text-amber-950">{questionCorrection.teacherNote}</p>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Hint 1 Box */}
                            {isH1Open && (
                              <div className="text-xs bg-amber-100/80 text-amber-950 p-2 rounded-lg border border-amber-300/70 animate-in fade-in slide-in-from-top-1 duration-150 flex items-center justify-between gap-2">
                                <span className="font-mono font-medium">{hintData.hint1}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className="text-amber-700 hover:text-amber-950 text-[10px] font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            )}

                            {/* Hint 2 Box */}
                            {isH2Open && (
                              <div className="text-xs bg-emerald-100/90 text-emerald-950 p-2 rounded-lg border border-emerald-300 animate-in fade-in slide-in-from-top-1 duration-150 flex items-center justify-between gap-2">
                                <div className="truncate">
                                  <span className="font-bold text-emerald-900">Đáp án: </span>
                                  <span className="font-semibold">{hintData.hint2}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleFillAnswer(key, hintData.hint2)}
                                  className="flex-shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-0.5 rounded text-[10px] font-bold transition-colors shadow-2xs"
                                >
                                  Điền vào ô
                                </button>
                              </div>
                            )}

                            <input 
                              type="text" 
                              value={answers[key] || ''} 
                              onChange={(e) => handleAnswerChange(key, e.target.value)}
                              placeholder="Nhập câu trả lời..."
                              className={`block w-full rounded-lg text-sm px-3 py-2 transition-all ${
                                questionCorrection?.isCorrect === false
                                  ? 'border-red-300 bg-white text-stone-900 focus:border-red-500 focus:ring-red-500'
                                  : questionCorrection?.isCorrect === true
                                  ? 'border-green-300 bg-white text-stone-900 focus:border-green-500 focus:ring-green-500'
                                  : 'border-stone-300 shadow-2xs focus:border-orange-500 focus:ring-orange-500 bg-white'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : isParagraphMode ? (
                    /* Case 2: Paragraph / Passage Study View (Full text preserved without split) */
                    <div className="space-y-6">
                      {section.questions.map((passage, qIdx) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(passage, section.type);
                        const isH1Open = !!showHints1[key];
                        const isH2Open = !!showHints2[key];
                        const questionCorrection = corrections[key];
                        const studentAnswer = answers[key] || '';

                        return (
                          <div 
                            key={key} 
                            className={`p-5 md:p-6 rounded-2xl border transition-all space-y-4 ${
                              questionCorrection?.isCorrect === true
                                ? 'border-green-300 bg-green-50/20'
                                : questionCorrection?.isCorrect === false
                                ? 'border-red-300 bg-red-50/20'
                                : questionCorrection?.teacherNote || questionCorrection?.correction
                                ? 'border-amber-300 bg-amber-50/20'
                                : 'border-amber-200/80 bg-gradient-to-b from-amber-50/50 to-orange-50/20'
                            }`}
                          >
                            {/* Paragraph Header & Action Controls */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/60">
                              <div className="flex items-center gap-2">
                                <span className="w-8 h-8 rounded-lg bg-amber-200/70 text-amber-900 flex items-center justify-center font-bold text-sm">
                                  <BookOpen size={16} />
                                </span>
                                <div>
                                  <h4 className="font-bold text-stone-800 text-sm md:text-base">
                                    Đoạn văn {section.questions.length > 1 ? `#${qIdx + 1}` : 'luyện dịch & đọc hiểu'}
                                  </h4>
                                  <span className="text-[11px] text-stone-500">
                                    {passage.length} ký tự &middot; Giữ nguyên văn phong toàn đoạn
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(passage, key)}
                                  className="px-2.5 py-1 rounded-md text-xs font-semibold text-stone-600 hover:bg-stone-200/70 border border-stone-200 bg-white flex items-center gap-1 transition-colors"
                                  title="Sao chép đoạn văn"
                                >
                                  {copiedKey === key ? (
                                    <>
                                      <Check size={12} className="text-green-600" /> Đã chép
                                    </>
                                  ) : (
                                    <>
                                      <Copy size={12} /> Chép đoạn văn
                                    </>
                                  )}
                                </button>

                                {/* Hint 1 Button */}
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-all ${
                                    isH1Open 
                                      ? 'bg-amber-200 text-amber-900 shadow-2xs' 
                                      : 'bg-amber-100 text-amber-800 hover:bg-amber-200 border border-amber-300'
                                  }`}
                                >
                                  <Lightbulb size={13} className={isH1Open ? 'fill-amber-500 text-amber-600' : ''} />
                                  Hint 1 (Từ khóa)
                                </button>

                                {/* Hint 2 Button */}
                                <button
                                  type="button"
                                  onClick={() => toggleHint2(key)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-all ${
                                    isH2Open 
                                      ? 'bg-emerald-200 text-emerald-900 shadow-2xs' 
                                      : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-300'
                                  }`}
                                >
                                  <Sparkles size={13} className={isH2Open ? 'fill-emerald-500 text-emerald-600' : ''} />
                                  Hint 2 (Dịch mẫu)
                                </button>
                              </div>
                            </div>

                            {/* Original Passage Box */}
                            <div className="bg-white/95 rounded-xl p-4 md:p-5 border border-stone-200 shadow-xs">
                              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-2">
                                Đoạn văn bản gốc:
                              </span>
                              <p className="text-base md:text-lg text-stone-900 font-sans leading-relaxed whitespace-pre-wrap selection:bg-amber-200">
                                {passage}
                              </p>
                            </div>

                            {/* Hints */}
                            {isH1Open && (
                              <div className="text-xs bg-amber-100/90 text-amber-950 p-3 rounded-xl border border-amber-300 animate-in fade-in slide-in-from-top-1 duration-150 flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-amber-900">💡 Gợi ý từ khóa & cấu trúc đoạn văn: </span>
                                  <p className="mt-1 leading-relaxed text-amber-950 font-medium">{hintData.hint1}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className="text-amber-700 hover:text-amber-950 text-xs font-bold p-1"
                                >
                                  ✕
                                </button>
                              </div>
                            )}

                            {isH2Open && (
                              <div className="text-xs bg-emerald-100 text-emerald-950 p-3.5 rounded-xl border border-emerald-300 animate-in fade-in slide-in-from-top-1 duration-150 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-emerald-900 flex items-center gap-1">
                                    <Sparkles size={13} /> Bản dịch tham khảo / Đáp án mẫu:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleFillAnswer(key, hintData.hint2)}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors shadow-2xs"
                                  >
                                    Điền bản dịch mẫu vào bài
                                  </button>
                                </div>
                                <p className="text-stone-900 leading-relaxed font-medium bg-white/70 p-2.5 rounded-lg border border-emerald-200">
                                  {hintData.hint2}
                                </p>
                              </div>
                            )}

                            {/* Teacher's Correction on Passage */}
                            {isGraded && (questionCorrection?.correction || questionCorrection?.teacherNote || questionCorrection?.isCorrect !== undefined) && (
                              <div className="space-y-2 bg-white/95 p-4 rounded-xl border border-stone-200 shadow-xs">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-stone-700 uppercase tracking-wide">
                                    Kết quả đánh giá đoạn văn của cô:
                                  </span>
                                  {questionCorrection?.isCorrect !== undefined && (
                                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                      questionCorrection.isCorrect ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                      {questionCorrection.isCorrect ? <Check size={12} /> : <X size={12} />}
                                      {questionCorrection.isCorrect ? 'Đạt chuẩn' : 'Cần sửa đổi'}
                                    </span>
                                  )}
                                </div>

                                {questionCorrection.correction && (
                                  <div className="text-sm bg-emerald-50 text-emerald-950 p-3 rounded-lg border border-emerald-200">
                                    <span className="font-bold text-emerald-900 flex items-center gap-1 text-xs uppercase tracking-wide">
                                      <CheckCheck size={14} className="text-emerald-700" /> Bản dịch chuẩn cô giáo sửa lại:
                                    </span>
                                    <p className="mt-1 text-stone-900 leading-relaxed whitespace-pre-wrap">{questionCorrection.correction}</p>
                                  </div>
                                )}

                                {questionCorrection.teacherNote && (
                                  <div className="text-sm bg-amber-50 text-amber-950 p-3 rounded-lg border border-amber-200">
                                    <span className="font-bold text-amber-900 flex items-center gap-1 text-xs uppercase tracking-wide">
                                      <MessageSquare size={13} className="text-amber-700" /> Lời góp ý & nhắc nhở của cô:
                                    </span>
                                    <p className="mt-1 text-stone-800 leading-relaxed whitespace-pre-wrap">{questionCorrection.teacherNote}</p>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Student Multi-line Answer Box */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-bold text-stone-700">
                                  Bản dịch / Bài làm cho cả đoạn văn của bạn:
                                </label>
                                <span className="text-[11px] text-stone-400">
                                  {studentAnswer.trim().length} ký tự
                                </span>
                              </div>
                              <textarea 
                                rows={5}
                                value={studentAnswer} 
                                onChange={(e) => handleAnswerChange(key, e.target.value)}
                                placeholder="Nhập bản dịch hoặc câu trả lời hoàn chỉnh cho toàn bộ đoạn văn trên..."
                                className="block w-full rounded-xl border-stone-300 shadow-xs focus:border-orange-500 focus:ring-orange-500 bg-white text-sm md:text-base p-3.5 leading-relaxed"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Case 3: Standard Sentence Questions */
                    <div className="space-y-4">
                      {section.questions.map((q, qIdx) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(q, section.type);
                        const isH1Open = !!showHints1[key];
                        const isH2Open = !!showHints2[key];
                        const questionCorrection = corrections[key];

                        return (
                          <div 
                            key={key} 
                            className={`p-4 rounded-xl border transition-all space-y-3 ${
                              questionCorrection?.isCorrect === true
                                ? 'border-green-300 bg-green-50/30'
                                : questionCorrection?.isCorrect === false
                                ? 'border-red-300 bg-red-50/30'
                                : questionCorrection?.teacherNote || questionCorrection?.correction
                                ? 'border-amber-300 bg-amber-50/20'
                                : 'border-stone-200 bg-stone-50/60 hover:bg-stone-50 hover:border-orange-200'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <label className="text-sm font-semibold text-stone-800">{q}</label>
                                {isGraded && questionCorrection?.isCorrect !== undefined && (
                                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                                    questionCorrection.isCorrect 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-red-100 text-red-800'
                                  }`}>
                                    {questionCorrection.isCorrect ? <Check size={12} /> : <X size={12} />}
                                    {questionCorrection.isCorrect ? 'Đúng' : 'Cần sửa'}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-all ${
                                    isH1Open 
                                      ? 'bg-amber-200 text-amber-900 shadow-2xs' 
                                      : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                  }`}
                                >
                                  <Lightbulb size={13} className={isH1Open ? 'fill-amber-500 text-amber-600' : ''} />
                                  Hint 1 (Gợi ý)
                                </button>

                                <button
                                  type="button"
                                  onClick={() => toggleHint2(key)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition-all ${
                                    isH2Open 
                                      ? 'bg-emerald-200 text-emerald-900 shadow-2xs' 
                                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                  }`}
                                >
                                  <Sparkles size={13} className={isH2Open ? 'fill-emerald-500 text-emerald-600' : ''} />
                                  Hint 2 (Đáp án)
                                </button>
                              </div>
                            </div>

                            {/* Teacher's Per-question Correction Display */}
                            {isGraded && (questionCorrection?.correction || questionCorrection?.teacherNote) && (
                              <div className="space-y-2 bg-white/90 p-3.5 rounded-xl border border-stone-200 shadow-2xs">
                                {questionCorrection.correction && (
                                  <div className="text-sm bg-emerald-50 text-emerald-950 p-2.5 rounded-lg border border-emerald-200">
                                    <span className="font-bold text-emerald-900 flex items-center gap-1 text-xs uppercase tracking-wide">
                                      <CheckCheck size={14} className="text-emerald-700" /> Cô giáo sửa lại:
                                    </span>
                                    <p className="mt-1 text-stone-900 font-semibold">{questionCorrection.correction}</p>
                                  </div>
                                )}
                                {questionCorrection.teacherNote && (
                                  <div className="text-sm bg-amber-50 text-amber-950 p-2.5 rounded-lg border border-amber-200">
                                    <span className="font-bold text-amber-900 flex items-center gap-1 text-xs uppercase tracking-wide">
                                      <MessageSquare size={13} className="text-amber-700" /> Lời giải thích / Nhắc nhở của cô:
                                    </span>
                                    <p className="mt-1 text-stone-800">{questionCorrection.teacherNote}</p>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Hint 1 Box */}
                            {isH1Open && (
                              <div className="text-xs bg-amber-100/80 text-amber-950 p-2.5 rounded-lg border border-amber-300/70 animate-in fade-in slide-in-from-top-1 duration-150 flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-amber-900">💡 Gợi ý cấu trúc: </span>
                                  <span>{hintData.hint1}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleHint1(key)}
                                  className="text-amber-700 hover:text-amber-950 text-[11px] font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            )}

                            {/* Hint 2 Box */}
                            {isH2Open && (
                              <div className="text-xs bg-emerald-100/90 text-emerald-950 p-2.5 rounded-lg border border-emerald-300 animate-in fade-in slide-in-from-top-1 duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  <span className="font-bold text-emerald-900">🎯 Đáp án mẫu: </span>
                                  <span className="font-semibold text-emerald-950">{hintData.hint2}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleFillAnswer(key, hintData.hint2)}
                                  className="self-end sm:self-auto flex-shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-md text-xs font-bold transition-colors shadow-2xs"
                                >
                                  Điền vào bài
                                </button>
                              </div>
                            )}

                            <textarea 
                              rows={2}
                              value={answers[key] || ''} 
                              onChange={(e) => handleAnswerChange(key, e.target.value)}
                              placeholder="Nhập câu trả lời của bạn vào đây..."
                              className="block w-full rounded-lg border-stone-300 shadow-2xs focus:border-orange-500 focus:ring-orange-500 bg-white text-sm p-3"
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            
            <div className="pt-6 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedExercise(null);
                  setSaveMessage(null);
                }}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-stone-600 hover:bg-stone-100 transition-colors"
              >
                Quay lại danh sách
              </button>

              <div className="flex items-center gap-3">
                <button 
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave('draft')}
                  className="flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition-colors hover:bg-stone-50 disabled:opacity-50"
                >
                  <Save size={16} />
                  {isSaving ? 'Đang lưu...' : (activeSubmission?.status === 'pending' ? 'Chuyển về bản nháp' : 'Lưu nháp')}
                </button>
                <button 
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave('pending')}
                  className="flex items-center gap-2 rounded-lg bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-500 disabled:opacity-50"
                >
                  <Send size={16} />
                  {isSaving ? 'Đang xử lý...' : (activeSubmission?.status === 'pending' ? 'Cập nhật & Nộp lại bài' : 'Nộp bài')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: STUDENT DASHBOARD
  // ==========================================
  if (user.role === 'student') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">Bài tập của tôi</h2>
          <p className="text-sm text-stone-500 mt-1">Luyện tập từ vựng, ngữ pháp, dịch đoạn văn và xem lại phần sửa lỗi chi tiết từ cô Như Quỳnh</p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-lg font-semibold text-stone-700">Danh sách bài tập ({allExercises.length})</h3>
            {allExercises.map(ex => {
              const submission = submissions.find(s => s.exerciseId === ex.id);
              return (
                <div key={ex.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-stone-800 text-lg">{ex.title}</h4>
                        {!ex.isBuiltIn && (
                          <span className="rounded bg-orange-100 text-orange-800 px-2 py-0.5 text-[10px] font-bold">
                            Bài mới của cô giáo
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-stone-500">{ex.description}</p>
                    </div>

                    {submission && (
                      <span className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        submission.status === 'graded' 
                          ? 'bg-green-100 text-green-800' 
                          : submission.status === 'pending' 
                          ? 'bg-amber-100 text-amber-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {submission.status === 'graded' ? <CheckCircle2 size={13} /> : submission.status === 'pending' ? <Clock size={13} /> : <Save size={13} />}
                        {submission.status === 'graded' 
                          ? `Đã chấm (${submission.score})` 
                          : submission.status === 'pending' 
                          ? 'Đang chờ chấm' 
                          : 'Bản nháp'}
                      </span>
                    )}
                  </div>
                  
                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-xs text-stone-400">
                      {submission?.submittedAt 
                        ? `Lần sửa gần nhất: ${format(new Date(submission.submittedAt), 'HH:mm dd/MM/yyyy')}`
                        : `${ex.sections.length} phần bài tập`}
                    </span>

                    <button 
                      onClick={() => handleSelectExercise(ex, submission)}
                      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors shadow-sm ${
                        submission?.status === 'pending'
                          ? 'bg-amber-500 text-white hover:bg-amber-600'
                          : submission?.status === 'draft'
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : submission?.status === 'graded'
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'bg-orange-600 text-white hover:bg-orange-500'
                      }`}
                    >
                      {submission?.status === 'pending' ? (
                        <>
                          <Edit3 size={15} /> Sửa bài làm
                        </>
                      ) : submission?.status === 'draft' ? (
                        <>
                          <Edit3 size={15} /> Tiếp tục làm bài (Nháp)
                        </>
                      ) : submission?.status === 'graded' ? (
                        <>
                          <Eye size={15} /> Xem kết quả & Lời sửa của cô
                        </>
                      ) : (
                        <>
                          <Edit3 size={15} /> Làm bài
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-stone-700">Kết quả & Phản hồi ({submissions.filter(s => s.status === 'graded').length})</h3>
            {submissions.filter(s => s.status === 'graded').length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500 bg-white">
                Chưa có bài tập nào được chấm điểm. Khi cô Như Quỳnh chấm xong, bạn có thể xem lại từng câu đã sửa tại đây.
              </div>
            ) : (
              <div className="space-y-4">
                {submissions.filter(s => s.status === 'graded').map(sub => {
                  const targetEx = allExercises.find(e => e.id === sub.exerciseId);
                  const correctionsCount = Object.keys(sub.corrections || {}).length;

                  return (
                    <div key={sub.id} className="rounded-xl border border-green-200 bg-green-50 p-5 shadow-sm space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-green-950">{sub.exerciseTitle}</h4>
                          <span className="text-[11px] text-green-700">
                            Chấm: {sub.gradedAt ? format(new Date(sub.gradedAt), 'HH:mm dd/MM/yyyy') : 'Gần đây'}
                          </span>
                        </div>
                        <span className="font-bold text-green-800 text-base bg-green-200/80 px-2.5 py-0.5 rounded-lg">
                          {sub.score}
                        </span>
                      </div>

                      {sub.feedback && (
                        <div>
                          <span className="block text-xs font-semibold text-green-800 mb-0.5">Nhận xét:</span>
                          <p className="font-medium text-stone-800 text-sm bg-white/80 p-2.5 rounded-lg border border-green-200/80">
                            {sub.feedback}
                          </p>
                        </div>
                      )}

                      {correctionsCount > 0 && (
                        <p className="text-xs text-green-800 font-medium flex items-center gap-1">
                          <CheckCheck size={14} className="text-green-600" /> Có {correctionsCount} câu/đoạn đã được cô giáo sửa & ghi chú lỗi
                        </p>
                      )}

                      {targetEx && (
                        <button
                          onClick={() => handleSelectExercise(targetEx, sub)}
                          className="w-full mt-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-bold py-2 transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                        >
                          <Eye size={13} /> Xem chi tiết bài làm & Lời sửa từng câu
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: TEACHER GRADING SUBMISSION
  // ==========================================
  if (selectedSubmission) {
    const exercise = allExercises.find(e => e.id === selectedSubmission.exerciseId);
    
    // Calculate statistics
    const totalCorrect = Object.values(teacherCorrections).filter(c => c.isCorrect === true).length;
    const totalIncorrect = Object.values(teacherCorrections).filter(c => c.isCorrect === false).length;
    
    return (
      <div className="space-y-6">
        <button 
          onClick={() => setSelectedSubmission(null)}
          className="flex items-center gap-2 text-stone-600 hover:text-stone-900 font-medium text-sm transition-colors"
        >
          <ArrowLeft size={16} /> Quay lại danh sách nộp bài
        </button>
        
        <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="border-b border-stone-100 pb-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold text-stone-800">Chấm bài: {selectedSubmission.studentName}</h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  selectedSubmission.status === 'graded' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {selectedSubmission.status === 'graded' ? `Đã chấm (${selectedSubmission.score})` : 'Đang chờ chấm'}
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-500">
                {selectedSubmission.exerciseTitle} &middot; Nộp lúc: {format(new Date(selectedSubmission.submittedAt), 'HH:mm dd/MM/yyyy')}
              </p>
            </div>

            {/* Quick counters */}
            <div className="flex items-center gap-2 bg-stone-50 p-2 rounded-xl border border-stone-200 text-xs">
              <span className="px-2.5 py-1 rounded bg-green-100 text-green-800 font-bold flex items-center gap-1">
                <Check size={13} /> {totalCorrect} đúng
              </span>
              <span className="px-2.5 py-1 rounded bg-red-100 text-red-800 font-bold flex items-center gap-1">
                <X size={13} /> {totalIncorrect} sai / cần sửa
              </span>
            </div>
          </div>
          
          {/* Instructions for Teacher */}
          <div className="rounded-xl bg-orange-50/60 border border-orange-200 p-3.5 mb-6 text-xs text-orange-900 flex items-start gap-2.5">
            <Lightbulb size={16} className="text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Hướng dẫn chấm & sửa lỗi từng câu, đoạn văn:</p>
              <p className="text-orange-800 mt-0.5">
                Cô giáo bấm nút <strong>"Đúng (✓)"</strong> hoặc <strong>"Cần sửa (✗)"</strong> để đánh dấu nhanh. Bấm <strong>"Sửa lỗi & Ghi chú"</strong> để sửa trực tiếp câu/đoạn văn chuẩn hoặc ghi chú nhắc nhở học viên.
              </p>
            </div>
          </div>

          <div className="space-y-8">
            {exercise?.sections.map((section: ExerciseSection, sIdx: number) => {
              const isParagraphMode = section.splitMode === 'paragraph' || section.type === 'translate_passage' || section.type === 'reading';

              return (
                <div key={sIdx} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-orange-100 pb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-orange-800">
                        {section.title}
                      </h3>
                      {isParagraphMode && (
                        <span className="rounded bg-amber-100 text-amber-900 text-[11px] font-bold px-2 py-0.5">
                          Đoạn văn
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-stone-400 font-medium">
                      {isParagraphMode ? `${section.questions.length} đoạn văn` : `${section.questions.length} câu`}
                    </span>
                  </div>
                  
                  {/* Case 1: Compact Vocabulary Grid */}
                  {!isParagraphMode && (section.type === 'translate_vi' || section.type === 'translate_zh') ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {section.questions.map((q: string, qIdx: number) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(q, section.type);
                        const studentAnswer = selectedSubmission.answers[key] || '';
                        const cor = teacherCorrections[key] || {};
                        const isExpanded = !!expandedCorrectionInputs[key] || !!cor.correction || !!cor.teacherNote;

                        return (
                          <div 
                            key={key} 
                            className={`flex flex-col gap-2 p-3.5 rounded-xl border transition-all ${
                              cor.isCorrect === true
                                ? 'border-green-300 bg-green-50/40'
                                : cor.isCorrect === false
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-stone-200 bg-stone-50/50'
                            }`}
                          >
                            {/* Question header */}
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-base font-bold text-stone-900">{q}</span>
                              <span className="text-[11px] text-stone-500 font-mono">{hintData.hint1}</span>
                            </div>

                            {/* Student Answer */}
                            <div className="bg-white p-2.5 rounded-lg border border-stone-200">
                              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wide block">Bài làm học viên:</span>
                              <span className={`text-sm font-semibold ${studentAnswer ? 'text-stone-900' : 'text-stone-400 italic'}`}>
                                {studentAnswer || '(Bỏ trống)'}
                              </span>
                            </div>

                            {/* Teacher Action Controls */}
                            <div className="flex items-center justify-between gap-1 pt-1">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, true)}
                                  className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                                    cor.isCorrect === true
                                      ? 'bg-green-600 text-white shadow-2xs scale-105'
                                      : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                                  }`}
                                  title="Đánh dấu câu này ĐÚNG"
                                >
                                  <Check size={12} /> Đúng
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, false)}
                                  className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                                    cor.isCorrect === false
                                      ? 'bg-red-600 text-white shadow-2xs scale-105'
                                      : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                                  }`}
                                  title="Đánh dấu câu này SAI"
                                >
                                  <X size={12} /> Sai
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleExpandCorrectionInput(key)}
                                className={`text-[11px] font-bold px-2 py-1 rounded flex items-center gap-1 transition-colors ${
                                  isExpanded 
                                    ? 'bg-orange-100 text-orange-900' 
                                    : 'text-stone-600 hover:bg-stone-200/70'
                                }`}
                              >
                                <Edit3 size={11} /> {isExpanded ? 'Thu gọn' : 'Sửa lỗi'}
                              </button>
                            </div>

                            {/* Teacher Correction Inputs */}
                            {isExpanded && (
                              <div className="space-y-2 pt-2 border-t border-stone-200/80 animate-in fade-in duration-150">
                                <div>
                                  <div className="flex items-center justify-between mb-0.5">
                                    <label className="text-[10px] font-bold text-stone-600 uppercase">
                                      Sửa lại câu/từ đúng:
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateQuestionCorrection(key, 'correction', hintData.hint2)}
                                      className="text-[10px] text-emerald-700 hover:text-emerald-900 font-bold"
                                    >
                                      Lấy đáp án chuẩn
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={cor.correction || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'correction', e.target.value)}
                                    placeholder={`Ví dụ: ${hintData.hint2}`}
                                    className="block w-full rounded border-stone-300 text-xs px-2 py-1.5 bg-white focus:border-orange-500 focus:ring-orange-500 font-medium"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-stone-600 uppercase mb-0.5">
                                    Ghi chú lỗi sai / Nhắc nhở:
                                  </label>
                                  <input
                                    type="text"
                                    value={cor.teacherNote || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'teacherNote', e.target.value)}
                                    placeholder="Ví dụ: Gõ sai chữ Hán, nhầm với từ..."
                                    className="block w-full rounded border-stone-300 text-xs px-2 py-1.5 bg-white focus:border-orange-500 focus:ring-orange-500"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : isParagraphMode ? (
                    /* Case 2: Teacher Grading Paragraph / Passage */
                    <div className="space-y-6">
                      {section.questions.map((passage: string, qIdx: number) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(passage, section.type);
                        const studentAnswer = selectedSubmission.answers[key] || '';
                        const cor = teacherCorrections[key] || {};
                        const isExpanded = !!expandedCorrectionInputs[key] || !!cor.correction || !!cor.teacherNote;

                        return (
                          <div 
                            key={key} 
                            className={`p-5 md:p-6 rounded-2xl border transition-all space-y-4 ${
                              cor.isCorrect === true
                                ? 'border-green-300 bg-green-50/30'
                                : cor.isCorrect === false
                                ? 'border-red-300 bg-red-50/30'
                                : 'border-amber-200 bg-amber-50/20'
                            }`}
                          >
                            <div className="flex items-center justify-between pb-2 border-b border-amber-200/70">
                              <span className="text-sm font-bold text-amber-950 flex items-center gap-2">
                                <BookOpen size={16} className="text-amber-700" />
                                Đoạn văn gốc {section.questions.length > 1 ? `#${qIdx + 1}` : ''}
                              </span>
                              <span className="text-xs text-stone-500 font-mono bg-white px-2 py-0.5 rounded border border-stone-200">
                                {passage.length} ký tự
                              </span>
                            </div>

                            {/* Original Passage */}
                            <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs">
                              <p className="text-base text-stone-900 leading-relaxed whitespace-pre-wrap font-sans">
                                {passage}
                              </p>
                            </div>

                            {/* Student Submitted Translation */}
                            <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-1.5">
                              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider block">
                                Bài làm của học viên:
                              </span>
                              <p className={`text-sm md:text-base leading-relaxed whitespace-pre-wrap ${studentAnswer ? 'text-stone-900 font-medium' : 'text-stone-400 italic'}`}>
                                {studentAnswer || '(Học viên chưa nhập câu trả lời cho đoạn này)'}
                              </p>
                            </div>

                            {/* Teacher Action Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, true)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                    cor.isCorrect === true
                                      ? 'bg-green-600 text-white shadow-2xs scale-105'
                                      : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                                  }`}
                                >
                                  <Check size={14} /> Đoạn văn ĐẠT (Đúng)
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, false)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                    cor.isCorrect === false
                                      ? 'bg-red-600 text-white shadow-2xs scale-105'
                                      : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                                  }`}
                                >
                                  <X size={14} /> Cần sửa lỗi đoạn này
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleExpandCorrectionInput(key)}
                                className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                                  isExpanded 
                                    ? 'bg-orange-100 text-orange-900' 
                                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                                }`}
                              >
                                <Edit3 size={13} /> {isExpanded ? 'Ẩn ô sửa lỗi' : 'Sửa lỗi & Ghi chú đoạn văn này'}
                              </button>
                            </div>

                            {/* Teacher Correction for Paragraph */}
                            {isExpanded && (
                              <div className="space-y-4 pt-3 border-t border-stone-200 bg-white p-4 rounded-xl border shadow-xs animate-in fade-in duration-150">
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1">
                                      <CheckCheck size={14} className="text-emerald-600" />
                                      Bản dịch / Đoạn văn sửa lại chuẩn:
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateQuestionCorrection(key, 'correction', hintData.hint2)}
                                      className="text-xs text-emerald-700 hover:text-emerald-900 font-bold"
                                    >
                                      Lấy bản dịch mẫu
                                    </button>
                                  </div>
                                  <textarea
                                    rows={4}
                                    value={cor.correction || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'correction', e.target.value)}
                                    placeholder={`Nhập bản dịch chuẩn hoặc câu sửa lại cho đoạn văn...`}
                                    className="block w-full rounded-lg border-stone-300 text-sm p-3 bg-emerald-50/30 focus:border-emerald-500 focus:ring-emerald-500 font-medium leading-relaxed"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                                    <MessageSquare size={13} className="text-amber-600" />
                                    Lời góp ý / Nhắc nhở cho học viên:
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={cor.teacherNote || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'teacherNote', e.target.value)}
                                    placeholder="Ví dụ: Đoạn này bạn dịch tốt, lưu ý cấu trúc 除了...以外 cần dịch thoát ý hơn..."
                                    className="block w-full rounded-lg border-stone-300 text-sm p-3 bg-amber-50/30 focus:border-amber-500 focus:ring-amber-500"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* Case 3: Teacher Grading Sentence Questions */
                    <div className="space-y-4">
                      {section.questions.map((q: string, qIdx: number) => {
                        const key = `${sIdx}-${qIdx}`;
                        const hintData = getQuestionHint(q, section.type);
                        const studentAnswer = selectedSubmission.answers[key] || '';
                        const cor = teacherCorrections[key] || {};
                        const isExpanded = !!expandedCorrectionInputs[key] || !!cor.correction || !!cor.teacherNote;

                        return (
                          <div 
                            key={key} 
                            className={`p-4 rounded-xl border transition-all space-y-3 ${
                              cor.isCorrect === true
                                ? 'border-green-300 bg-green-50/40'
                                : cor.isCorrect === false
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-stone-200 bg-stone-50/50'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <span className="text-sm font-bold text-stone-800">{q}</span>
                              <span className="text-xs text-stone-500 font-mono bg-white px-2 py-0.5 rounded border border-stone-200">
                                {hintData.hint1}
                              </span>
                            </div>

                            {/* Student Answer */}
                            <div className="bg-white p-3 rounded-lg border border-stone-200 space-y-1">
                              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wide block">Bài làm học viên:</span>
                              <p className={`text-sm font-semibold whitespace-pre-wrap ${studentAnswer ? 'text-stone-900' : 'text-stone-400 italic'}`}>
                                {studentAnswer || '(Bỏ trống)'}
                              </p>
                            </div>

                            {/* Teacher Action Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, true)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                    cor.isCorrect === true
                                      ? 'bg-green-600 text-white shadow-2xs scale-105'
                                      : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                                  }`}
                                >
                                  <Check size={14} /> Đúng
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleSetQuestionCorrect(key, false)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                    cor.isCorrect === false
                                      ? 'bg-red-600 text-white shadow-2xs scale-105'
                                      : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                                  }`}
                                >
                                  <X size={14} /> Cần sửa
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleExpandCorrectionInput(key)}
                                className={`text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                                  isExpanded 
                                    ? 'bg-orange-100 text-orange-900' 
                                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                                }`}
                              >
                                <Edit3 size={13} /> {isExpanded ? 'Ẩn ô sửa lỗi' : 'Sửa lỗi & Ghi chú câu này'}
                              </button>
                            </div>

                            {/* Teacher Correction Inputs */}
                            {isExpanded && (
                              <div className="space-y-3 pt-3 border-t border-stone-200 bg-white p-3.5 rounded-xl border shadow-2xs animate-in fade-in duration-150">
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <label className="text-xs font-bold text-stone-700 flex items-center gap-1">
                                      <CheckCheck size={14} className="text-emerald-600" />
                                      Câu / Từ sửa lại chuẩn:
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateQuestionCorrection(key, 'correction', hintData.hint2)}
                                      className="text-xs text-emerald-700 hover:text-emerald-900 font-bold"
                                    >
                                      Lấy đáp án chuẩn
                                    </button>
                                  </div>
                                  <textarea
                                    rows={2}
                                    value={cor.correction || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'correction', e.target.value)}
                                    placeholder={`Ví dụ: ${hintData.hint2}`}
                                    className="block w-full rounded-lg border-stone-300 text-sm p-2.5 bg-emerald-50/30 focus:border-emerald-500 focus:ring-emerald-500 font-medium"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                                    <MessageSquare size={13} className="text-amber-600" />
                                    Lời giải thích / Nhắc nhở cho học viên:
                                  </label>
                                  <input
                                    type="text"
                                    value={cor.teacherNote || ''}
                                    onChange={e => handleUpdateQuestionCorrection(key, 'teacherNote', e.target.value)}
                                    placeholder="Ví dụ: Nhớ chú ý vị trí phó từ 却 đứng sau chủ ngữ, thiếu lượng từ 张..."
                                    className="block w-full rounded-lg border-stone-300 text-sm px-3 py-2 bg-amber-50/30 focus:border-amber-500 focus:ring-amber-500"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          {/* General Grading Form */}
          <div className="mt-8 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 p-6 md:p-8 border border-orange-200">
            <h3 className="text-xl font-bold text-orange-950 mb-2">Đánh giá chung & Chấm điểm</h3>
            <p className="text-xs text-orange-800 mb-6">
              Tổng kết điểm số và gửi lời nhận xét tổng thể để động viên học viên.
            </p>

            <form onSubmit={handleGradeSubmission} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-bold text-stone-800">
                    Điểm số <span className="text-red-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    value={score} 
                    onChange={e => setScore(e.target.value)} 
                    required 
                    placeholder="Ví dụ: 9.5/10, A+, 90/100..."
                    className="mt-1.5 block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 bg-white text-base font-bold text-stone-900 px-3.5 py-2.5" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-stone-800">
                  Nhận xét tổng quan
                </label>
                <textarea 
                  value={feedback} 
                  onChange={e => setFeedback(e.target.value)} 
                  rows={3}
                  placeholder="Nhập nhận xét chi tiết, khen ngợi những phần làm tốt và nhắc nhở ôn luyện các phần còn sai sót..."
                  className="mt-1.5 block w-full rounded-lg border-stone-300 shadow-sm focus:border-orange-500 focus:ring-orange-500 bg-white text-sm p-3" 
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-orange-200/70">
                <button 
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold text-stone-600 hover:bg-stone-100 transition-colors"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-6 py-2.5 font-bold text-white shadow-md transition-all hover:bg-orange-500 active:scale-95 disabled:opacity-50"
                >
                  <Save size={16} />
                  {isSaving ? 'Đang lưu kết quả...' : 'Lưu kết quả & Gửi bài đã chấm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW: TEACHER DASHBOARD (SUBMISSIONS & BANK)
  // ==========================================
  const pendingCount = submissions.filter(s => s.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Header with Navigation and Create Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">Quản lý bài tập</h2>
          <p className="text-sm text-stone-500 mt-1">
            Chấm bài học viên, sửa lỗi từng câu, bài dịch đoạn văn và biên soạn kho đề bài tập phong phú cho lớp học
          </p>
        </div>

        <button
          onClick={handleOpenCreateExercise}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-500 active:scale-95"
        >
          <BookPlus size={18} />
          Tạo bài tập mới
        </button>
      </div>

      {/* Sub-tabs for Teacher */}
      <div className="flex border-b border-stone-200 gap-4">
        <button
          onClick={() => setTeacherView('submissions')}
          className={`pb-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 ${
            teacherView === 'submissions'
              ? 'border-orange-600 text-orange-600'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <span>Bài nộp học viên</span>
          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-500 text-white text-xs px-2 py-0.5 font-bold">
              {pendingCount} chờ chấm
            </span>
          )}
        </button>

        <button
          onClick={() => setTeacherView('bank')}
          className={`pb-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 ${
            teacherView === 'bank'
              ? 'border-orange-600 text-orange-600'
              : 'border-transparent text-stone-500 hover:text-stone-800'
          }`}
        >
          <span>Kho bài tập & Soạn đề ({allExercises.length})</span>
        </button>
      </div>

      {/* Submissions List */}
      {teacherView === 'submissions' && (
        <div className="rounded-xl border border-stone-200 bg-white shadow-sm overflow-hidden">
          {submissions.length === 0 ? (
            <div className="p-8 text-center text-stone-500">Chưa có học viên nào nộp bài.</div>
          ) : (
            <div className="divide-y divide-stone-200">
              {submissions.map(sub => {
                const correctionsCount = Object.keys(sub.corrections || {}).length;

                return (
                  <div key={sub.id} className="flex items-center justify-between p-4 hover:bg-stone-50 md:p-6 transition-colors">
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="font-bold text-stone-800">{sub.studentName}</h4>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sub.status === 'graded' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {sub.status === 'graded' ? <Check size={12} /> : <Clock size={12} />}
                          {sub.status === 'graded' ? `Đã chấm (${sub.score})` : 'Đang chờ chấm'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-stone-600">
                        Bài tập: <span className="font-medium text-stone-800">{sub.exerciseTitle}</span>
                      </p>
                      <div className="flex items-center gap-3 text-xs text-stone-400 mt-1">
                        <span>Thời gian nộp: {format(new Date(sub.submittedAt), 'HH:mm dd/MM/yyyy')}</span>
                        {correctionsCount > 0 && (
                          <span className="text-emerald-700 font-medium">
                            &middot; Đã sửa {correctionsCount} câu / đoạn
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      {sub.status === 'graded' ? (
                        <button 
                          onClick={() => handleOpenGradeSubmission(sub)}
                          className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
                        >
                          Chấm lại / Sửa lỗi
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleOpenGradeSubmission(sub)}
                          className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-500 shadow-sm"
                        >
                          Chấm bài & Sửa lỗi
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Exercise Bank List */}
      {teacherView === 'bank' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allExercises.map(ex => {
              const totalQuestions = ex.sections.reduce((acc, s) => acc + (s.questions?.length || 0), 0);
              const hasPassage = ex.sections.some(s => s.splitMode === 'paragraph' || s.type === 'translate_passage' || s.type === 'reading');

              return (
                <div key={ex.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-800 text-base">{ex.title}</h4>
                          {hasPassage && (
                            <span className="rounded bg-amber-100 text-amber-900 px-2 py-0.5 text-[10px] font-bold">
                              Có đoạn văn
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-1 line-clamp-2">{ex.description}</p>
                      </div>
                      {ex.isBuiltIn ? (
                        <span className="rounded bg-stone-100 text-stone-600 px-2 py-0.5 text-[10px] font-bold flex-shrink-0">
                          Mặc định
                        </span>
                      ) : (
                        <span className="rounded bg-orange-100 text-orange-800 px-2 py-0.5 text-[10px] font-bold flex-shrink-0">
                          Cô giáo tạo
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1 rounded bg-stone-50 px-2 py-1 border border-stone-100">
                        <Layers size={12} /> {ex.sections.length} phần
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-stone-50 px-2 py-1 border border-stone-100">
                        <FileText size={12} /> {totalQuestions} câu / đoạn
                      </span>
                      {ex.createdAt && (
                        <span className="inline-flex items-center gap-1 rounded bg-stone-50 px-2 py-1 border border-stone-100">
                          <Clock size={12} /> {format(new Date(ex.createdAt), 'dd/MM/yyyy')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-between">
                    <button
                      onClick={() => handleSelectExercise(ex)}
                      className="text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors flex items-center gap-1"
                    >
                      <Eye size={14} /> Xem thử đề bài & Gợi ý
                    </button>

                    {!ex.isBuiltIn && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenEditExercise(ex)}
                          className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition-colors flex items-center gap-1"
                        >
                          <Edit3 size={13} /> Sửa
                        </button>
                        <button
                          onClick={() => handleDeleteExercise(ex.id, ex.title)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 transition-colors flex items-center gap-1"
                        >
                          <Trash2 size={13} /> Xóa
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
