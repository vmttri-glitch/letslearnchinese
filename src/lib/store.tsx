import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, increment, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { setCachedToken } from '../data/googleCalendarService';
import { TEACHER_EMAILS } from '../data/teachers';
import type { Profile, SkillKey, User } from '../types';
import { charLevel, EMPTY_SKILLS, gainFor, levelOf, MAX_POINTS, SKILLS } from './skills';
import { addDays, dayKey } from './date';
import { playSound } from './audio';

export interface Award {
  xp: number;
  /** content difficulty, HSK 1-6 */
  band: number;
  skills?: Partial<Record<SkillKey, number>>;
}
export interface Gain {
  xp: number;
  skills: { key: SkillKey; points: number; levelUp: boolean }[];
  levelUp: number | null;
}

interface Store {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  /** Set when Firestore refuses us, almost always because the new rules aren't published yet */
  blocked: 'rules' | 'network' | null;
  award: (a: Award, extra?: Record<string, unknown>) => Promise<Gain>;
  patchProfile: (data: Partial<Profile>) => Promise<void>;
  logout: () => Promise<void>;
  toast: (text: string, bad?: boolean) => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
/** For screens that only render once onboarding is complete */
export const useMe = () => {
  const s = useStore();
  return { ...s, user: s.user!, profile: s.profile! };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState<Store['blocked']>(null);
  const [notes, setNotes] = useState<{ id: number; text: string; bad?: boolean }[]>([]);
  const latest = useRef<Profile | null>(null);
  latest.current = profile;

  const toast = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setNotes((n) => [...n.slice(-2), { id, text, bad }]);
    setTimeout(() => setNotes((n) => n.filter((x) => x.id !== id)), 4200);
  }, []);

  useEffect(() => {
    let stopProfile = () => {};
    let run = 0;
    const fail = (e: any) => {
      console.error('Firestore error:', e);
      setBlocked(e?.code === 'permission-denied' ? 'rules' : 'network');
      setLoading(false);
    };
    const stopAuth = onAuthStateChanged(auth, async (fb) => {
      const mine = ++run;
      stopProfile();
      setBlocked(null);
      if (!fb) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const ref = doc(db, 'users', fb.uid);
        const isTeacherEmail = TEACHER_EMAILS.includes((fb.email || '').toLowerCase());
        const snap = await getDoc(ref);
        let data: Omit<User, 'id'>;
        if (snap.exists()) {
          data = snap.data() as Omit<User, 'id'>;
          if (isTeacherEmail && data.role !== 'teacher') {
            await updateDoc(ref, { role: 'teacher' });
            data.role = 'teacher';
          }
        } else {
          const now = new Date().toISOString();
          data = {
            role: isTeacherEmail ? 'teacher' : 'student',
            email: fb.email || '',
            displayName: fb.displayName || 'Học viên mới',
            photoURL: fb.photoURL || '',
            lessonsCount: 0,
            createdAt: now,
            updatedAt: now,
          };
          await setDoc(ref, data);
        }
        if (mine !== run) return;
        setUser({ ...data, id: fb.uid });
        const mineRef = doc(db, 'profiles', fb.uid);
        let had = false;
        let tries = 0;
        const watch = () => {
          stopProfile = onSnapshot(
            mineRef,
            (p) => {
              // Right after the first save a listener can briefly report "no profile" and stay that
              // way, which would send the learner back to step one. Keep what we have and look
              // again a few times; a profile that is really gone is still gone after that.
              if (!p.exists() && had && tries < 4) {
                tries++;
                stopProfile();
                const again = setTimeout(watch, 1500);
                stopProfile = () => clearTimeout(again);
                return;
              }
              tries = 0;
              had = p.exists();
              setProfile(p.exists() ? { ...(p.data() as Profile), skills: { ...EMPTY_SKILLS, ...p.data().skills }, id: fb.uid } : null);
              setLoading(false);
            },
            fail,
          );
        };
        watch();
      } catch (e) {
        if (mine === run) fail(e);
      }
    });
    return () => {
      stopAuth();
      stopProfile();
    };
  }, []);

  const patchProfile = useCallback(async (data: Partial<Profile>) => {
    await updateDoc(doc(db, 'profiles', latest.current!.id), data as Record<string, unknown>);
  }, []);

  const award = useCallback(
    async (a: Award, extra: Record<string, unknown> = {}): Promise<Gain> => {
      const p = latest.current!;
      const today = dayKey();
      const skills = { ...p.skills };
      const gained: Gain['skills'] = [];
      for (const { key } of SKILLS) {
        const base = a.skills?.[key];
        if (!base) continue;
        const points = gainFor(p.skills[key], a.band, base);
        skills[key] = Math.min(MAX_POINTS, p.skills[key] + points);
        gained.push({ key, points, levelUp: levelOf(skills[key]) > levelOf(p.skills[key]) });
      }
      const xp = Math.min(1000, Math.round(a.xp));
      const streak = p.lastActive === today ? p.streak : p.lastActive === addDays(today, -1) ? p.streak + 1 : 1;
      await updateDoc(doc(db, 'profiles', p.id), { skills, xp: increment(xp), streak, lastActive: today, [`days.${today}`]: increment(xp), ...extra });
      const after = charLevel(skills);
      const levelUp = after > charLevel(p.skills) ? after : null;
      if (levelUp) {
        playSound('win');
        toast(`Lên cấp ${levelUp}!`);
      }
      return { xp, skills: gained, levelUp };
    },
    [toast],
  );

  const logout = useCallback(async () => {
    setCachedToken(null);
    await signOut(auth);
  }, []);

  const value = useMemo(
    () => ({ user, profile, loading, blocked, award, patchProfile, logout, toast }),
    [user, profile, loading, blocked, award, patchProfile, logout, toast],
  );
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4" role="status">
        {notes.map((n) => (
          <div key={n.id} className={`rise rounded-xl px-5 py-3 font-semibold text-white shadow-lg ${n.bad ? 'bg-verm' : 'bg-ink'}`}>
            {n.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
