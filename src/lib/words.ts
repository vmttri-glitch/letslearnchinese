import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import type { ForgottenWord, Word } from '../types';
import type { LessonEntry } from './api';
import { addDays, dayKey } from './date';

/** Days until a word comes back, by how many times in a row it was remembered. */
const GAPS = [1, 2, 4, 8, 16, 30, 60];

export function useWords(uid: string) {
  const [words, setWords] = useState<Word[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    setWords(null);
    return onSnapshot(
      query(collection(db, 'words'), where('userId', '==', uid)),
      (s) => setWords(s.docs.map((d) => ({ ...(d.data() as Word), id: d.id })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))),
      (e) => {
        console.error(e);
        setError(true);
        setWords([]);
      },
    );
  }, [uid]);
  return { words, error };
}

/** Adds entries the learner doesn't have yet. Returns how many were new. */
export async function addWords(uid: string, entries: (LessonEntry & { kind: 'word' | 'grammar' })[], existing: Word[], lesson?: { title: string; summary: string; source: string }) {
  const have = new Set(existing.map((w) => w.word));
  const fresh = entries.filter((e) => e.word && !have.has(e.word) && have.add(e.word));
  const now = new Date().toISOString();
  const batch = writeBatch(db);
  const lessonRef = lesson ? doc(collection(db, 'lessons')) : null;
  for (const e of fresh) {
    batch.set(doc(collection(db, 'words')), {
      userId: uid,
      word: e.word,
      pinyin: e.pinyin || '',
      meaning: e.meaning || '',
      example: e.example || '',
      kind: e.kind,
      date: dayKey(),
      createdAt: now,
      box: 0,
      due: dayKey(),
      lapses: 0,
      status: 'new',
      ...(lessonRef ? { lessonId: lessonRef.id } : {}),
    });
  }
  if (lesson && lessonRef) {
    batch.set(lessonRef, {
      userId: uid,
      date: dayKey(),
      ...lesson,
      wordCount: entries.filter((e) => e.kind === 'word').length,
      grammarCount: entries.filter((e) => e.kind === 'grammar').length,
      createdAt: now,
    });
  }
  await batch.commit();
  return fresh.length;
}

/** Forgotten words first, then whatever has waited longest. Tops up with upcoming words so there is always a test. */
export function pickDue(words: Word[], count: number): Word[] {
  const rank = (w: Word) => (w.status === 'forgot' ? '0' : '1') + (w.due ?? '0000');
  return [...words].sort((a, b) => rank(a).localeCompare(rank(b)) || (a.lapses ?? 0) - (b.lapses ?? 0)).slice(0, count);
}

export function reviewed(w: Word, right: boolean): Partial<Word> {
  const today = dayKey();
  const box = right ? Math.min(GAPS.length, (w.box ?? 0) + 1) : 0;
  return {
    box,
    due: addDays(today, right ? GAPS[box - 1] : 1),
    status: right ? 'known' : 'forgot',
    lapses: (w.lapses ?? 0) + (right ? 0 : 1),
    lastTested: today,
  };
}

export const forgottenList = (words: Word[]): ForgottenWord[] =>
  words
    .filter((w) => w.status === 'forgot')
    .sort((a, b) => (b.lastTested ?? '').localeCompare(a.lastTested ?? ''))
    .slice(0, 30)
    .map((w) => ({ word: w.word, pinyin: w.pinyin, meaning: w.meaning.slice(0, 120), at: w.lastTested ?? '' }));

/** Saved examples look like "你好吗？ (Bạn khỏe không?)" */
export function splitExample(example: string) {
  const m = example.match(/^(.*?)\s*[（(]([^）)]*)[）)]\s*$/);
  const zh = (m ? m[1] : example).trim();
  return /[\u4e00-\u9fff]/.test(zh) ? { zh, vi: m?.[2].trim() ?? '' } : { zh: '', vi: '' };
}
