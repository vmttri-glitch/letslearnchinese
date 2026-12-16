import { useState, useEffect, lazy, Suspense } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from './firebase';
import { setCachedToken } from './data/googleCalendarService';
import { User, Booking } from './types';
import { BookOpen, Calendar, User as UserIcon, LogOut, Bell, Edit3, Bot, Gamepad2 } from 'lucide-react';
import ErrorBoundary from './components/ErrorBoundary';

// Tabs are loaded on demand so the first page opens quickly
const ProfileTab = lazy(() => import('./components/ProfileTab'));
const ScheduleTab = lazy(() => import('./components/ScheduleTab'));
const VocabularyTab = lazy(() => import('./components/VocabularyTab'));
const StudentsTab = lazy(() => import('./components/StudentsTab'));
const ExercisesTab = lazy(() => import('./components/ExercisesTab'));
const AiSpeakingTab = lazy(() => import('./components/AiSpeakingTab'));
const VocabularyGamesTab = lazy(() => import('./components/VocabularyGamesTab'));

function loginErrorMessage(error: any): string | null {
  const code: string = error?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
  if (code === 'auth/unauthorized-domain') {
    return `Tên miền "${window.location.hostname}" chưa được cho phép đăng nhập. Hãy thêm nó vào Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') return 'Không có kết nối mạng. Vui lòng kiểm tra Internet và thử lại.';
  return 'Đăng nhập không thành công. Vui lòng thử lại.';
}
import { format, differenceInMinutes, parseISO, setHours, setMinutes } from 'date-fns';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'schedule' | 'vocabulary' | 'exercises' | 'games' | 'students' | 'ai-speaking'>('profile');
  const [upcomingLesson, setUpcomingLesson] = useState<Booking | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Finish a redirect sign-in (used when the browser blocks popups)
  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        const credential = result ? GoogleAuthProvider.credentialFromResult(result) : null;
        if (credential?.accessToken) setCachedToken(credential.accessToken);
      })
      .catch((error) => {
        console.error('Redirect login failed', error);
        setLoginError(loginErrorMessage(error));
      });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const isTeacherEmail = firebaseUser.email === 'vmttri@gmail.com' || firebaseUser.email?.toLowerCase() === 'nhuquynh4111302@gmail.com';
          
          let data: User | null = null;
          try {
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
              data = { id: firebaseUser.uid, ...(userSnap.data() as any) };
              // Auto upgrade to teacher if email matches
              if (isTeacherEmail && data.role !== 'teacher') {
                data.role = 'teacher';
                updateDoc(userRef, { role: 'teacher' }).catch((err) => console.warn("Could not update teacher role online:", err));
              }
            } else {
              const newUser: Omit<User, 'id'> = {
                role: isTeacherEmail ? 'teacher' : 'student',
                email: firebaseUser.email || '',
                displayName: firebaseUser.displayName || 'Unknown User',
                photoURL: firebaseUser.photoURL || '',
                lessonsCount: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              setDoc(userRef, newUser).catch((err) => console.warn("Could not persist user doc online:", err));
              data = { id: firebaseUser.uid, ...newUser };
            }
          } catch (docErr: any) {
            console.warn("Could not fetch remote user doc (offline mode or network blip):", docErr);
            // Fallback to minimal user profile derived from Auth token so user is never locked out
            data = {
              id: firebaseUser.uid,
              role: isTeacherEmail ? 'teacher' : 'student',
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'Người dùng',
              photoURL: firebaseUser.photoURL || '',
              lessonsCount: 0,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
          }

          if (data) {
            setUser(data);
            if (data.role === 'teacher') {
              setActiveTab((prev) => (prev === 'profile' ? 'students' : prev));
            }
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Error setting user:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Reminder check effect
  useEffect(() => {
    if (!user) return;

    const checkUpcomingLessons = async () => {
      try {
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const bookingsRef = collection(db, 'bookings');
        
        // Find approved bookings for today
        let q;
        if (user.role === 'student') {
          q = query(bookingsRef, where('studentId', '==', user.id), where('date', '==', todayStr), where('status', '==', 'approved'));
        } else {
          q = query(bookingsRef, where('date', '==', todayStr), where('status', '==', 'approved'));
        }
        
        const snap = await getDocs(q);
        const todayBookings = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as Booking));
        
        const now = new Date();
        let nextLesson = null;

        for (const booking of todayBookings) {
          const [hours, mins] = booking.startTime.split(':').map(Number);
          const lessonTime = setMinutes(setHours(new Date(), hours), mins);
          
          const diff = differenceInMinutes(lessonTime, now);
          // If lesson is between 0 and 30 minutes away
          if (diff > 0 && diff <= 30) {
            nextLesson = booking;
            break;
          }
        }
        
        setUpcomingLesson(nextLesson);
      } catch (error) {
        console.error("Error checking upcoming lessons:", error);
      }
    };

    checkUpcomingLessons();
    const interval = setInterval(checkUpcomingLessons, 60000); // check every minute
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = async () => {
    setLoginError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setCachedToken(credential.accessToken);
      }
    } catch (error: any) {
      console.error("Login failed", error);
      if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/operation-not-supported-in-this-environment') {
        // Popups blocked (common on mobile / in-app browsers): fall back to a full-page redirect
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectError) {
          console.error("Redirect login failed", redirectError);
          setLoginError(loginErrorMessage(redirectError));
        }
      } else {
        setLoginError(loginErrorMessage(error));
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    setCachedToken(null);
    await signOut(auth);
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-stone-100 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-stone-800">Lớp học Như Quỳnh</h1>
            <p className="mt-2 text-stone-500">Đăng nhập để tiếp tục học tập</p>
          </div>
          <button
            onClick={handleLogin}
            disabled={signingIn}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-stone-300 bg-white px-4 py-3 font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-50 active:bg-stone-100 disabled:cursor-wait disabled:opacity-60"
          >
            <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
            </svg>
            {signingIn ? 'Đang đăng nhập...' : 'Đăng nhập với Google'}
          </button>
          {loginError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {loginError}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-stone-50 md:flex-row">
      {/* Mobile Nav */}
      <div className="fixed bottom-0 z-50 flex w-full border-t border-stone-200 bg-white pb-safe md:hidden">
        <button
          onClick={() => setActiveTab(user.role === 'teacher' ? 'students' : 'profile')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            (activeTab === 'profile' || activeTab === 'students') ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <UserIcon className="mb-0.5 h-4.5 w-4.5" />
          {user.role === 'teacher' ? 'Học viên' : 'Hồ sơ'}
        </button>
        <button
          onClick={() => setActiveTab('schedule')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            activeTab === 'schedule' ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Calendar className="mb-0.5 h-4.5 w-4.5" />
          {user.role === 'teacher' ? 'Lịch' : 'Đặt lịch'}
        </button>
        <button
          onClick={() => setActiveTab('vocabulary')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            activeTab === 'vocabulary' ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <BookOpen className="mb-0.5 h-4.5 w-4.5" />
          Từ vựng
        </button>
        <button
          onClick={() => setActiveTab('games')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            activeTab === 'games' ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Gamepad2 className="mb-0.5 h-4.5 w-4.5" />
          Trò chơi
        </button>
        <button
          onClick={() => setActiveTab('exercises')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            activeTab === 'exercises' ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Edit3 className="mb-0.5 h-4.5 w-4.5" />
          Bài tập
        </button>
        <button
          onClick={() => setActiveTab('ai-speaking')}
          className={`flex flex-1 flex-col items-center justify-center py-2.5 text-[10px] font-medium ${
            activeTab === 'ai-speaking' ? 'text-orange-600 font-bold' : 'text-stone-500'
          }`}
        >
          <Bot className="mb-0.5 h-4.5 w-4.5" />
          Nói AI
        </button>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden w-64 flex-col border-r border-stone-200 bg-white md:flex">
        <div className="flex items-center gap-3 border-b border-stone-100 p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <BookOpen size={24} />
          </div>
          <h1 className="font-bold text-stone-800">Như Quỳnh</h1>
        </div>
        <div className="flex-1 space-y-1 p-4">
          <button
            onClick={() => setActiveTab(user.role === 'teacher' ? 'students' : 'profile')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              (activeTab === 'profile' || activeTab === 'students')
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <UserIcon size={18} />
            {user.role === 'teacher' ? 'Quản lý học viên' : 'Hồ sơ cá nhân'}
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'schedule'
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <Calendar size={18} />
            {user.role === 'teacher' ? 'Quản lý lịch học' : 'Lịch học & Đặt lịch'}
          </button>
          <button
            onClick={() => setActiveTab('vocabulary')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'vocabulary'
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <BookOpen size={18} />
            {user.role === 'teacher' ? 'Kho từ vựng chung' : 'Từ vựng của tôi'}
          </button>
          <button
            onClick={() => setActiveTab('games')}
            className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'games'
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <div className="flex items-center gap-3">
              <Gamepad2 size={18} className="text-orange-600" />
              <span>Trò chơi học từ</span>
            </div>
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700 uppercase">
              HSK 1-6
            </span>
          </button>
          <button
            onClick={() => setActiveTab('exercises')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'exercises'
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <Edit3 size={18} />
            Bài tập
          </button>
          <button
            onClick={() => setActiveTab('ai-speaking')}
            className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'ai-speaking'
                ? 'bg-orange-50 text-orange-700 font-bold'
                : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
            }`}
          >
            <div className="flex items-center gap-3">
              <Bot size={18} className="text-orange-600" />
              <span>Luyện nói với AI</span>
            </div>
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700 uppercase">
              AI 24/7
            </span>
          </button>
        </div>
        <div className="border-t border-stone-100 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-stone-600 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={18} />
            Đăng xuất
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto pb-20 md:pb-0 relative">
        {upcomingLesson && (
          <div className="sticky top-0 z-40 bg-orange-50 p-4 border-b border-orange-100 flex items-center justify-between text-orange-800">
            <div className="flex items-center gap-3">
              <Bell size={20} className="animate-pulse" />
              <div>
                <p className="font-semibold text-sm">Sắp có buổi học!</p>
                <p className="text-xs">
                  {user.role === 'teacher' ? `Với học viên ${upcomingLesson.studentName}` : 'Lớp học tiếng Trung của bạn'} diễn ra lúc {upcomingLesson.startTime}.
                </p>
              </div>
            </div>
            <button onClick={() => setUpcomingLesson(null)} className="text-orange-500 hover:text-orange-700">
              <span className="sr-only">Đóng</span>
              &times;
            </button>
          </div>
        )}

        <main className="mx-auto max-w-5xl p-4 md:p-8">
          <ErrorBoundary resetKey={activeTab}>
            <Suspense
              fallback={
                <div className="flex justify-center py-16">
                  <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-orange-500" />
                </div>
              }
            >
              {activeTab === 'profile' && <ProfileTab user={user} setUser={setUser} />}
              {activeTab === 'students' && <StudentsTab />}
              {activeTab === 'schedule' && <ScheduleTab user={user} />}
              {activeTab === 'vocabulary' && <VocabularyTab user={user} />}
              {activeTab === 'games' && <VocabularyGamesTab user={user} />}
              {activeTab === 'exercises' && <ExercisesTab user={user} />}
              {activeTab === 'ai-speaking' && <AiSpeakingTab />}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
