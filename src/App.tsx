import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { useStore } from './lib/store';
import Shell from './ui/Shell';
import { Loading } from './ui/bits';
import Login from './pages/Login';

const Onboarding = lazy(() => import('./pages/Onboarding'));
const Sheet = lazy(() => import('./pages/Sheet'));
const Lessons = lazy(() => import('./pages/Lessons'));
const Daily = lazy(() => import('./pages/Daily'));
const Games = lazy(() => import('./pages/Games'));
const Play = lazy(() => import('./pages/Play'));
const Arena = lazy(() => import('./pages/Arena'));
const Homework = lazy(() => import('./pages/Homework'));
const Speaking = lazy(() => import('./pages/Speaking'));
const Notebook = lazy(() => import('./pages/Notebook'));
const Classroom = lazy(() => import('./pages/Classroom'));
const Schedule = lazy(() => import('./components/ScheduleTab'));

function Blocked({ kind }: { kind: 'rules' | 'network' }) {
  const { user, logout } = useStore();
  return (
    <main className="grid min-h-screen place-items-center p-5">
      <div className="panel max-w-lg">
        <h1 className="poster text-2xl">{kind === 'rules' ? 'Kho dữ liệu chưa mở cửa' : 'Không tải được dữ liệu'}</h1>
        <p className="muted mt-3">
          {kind === 'rules'
            ? 'Tài khoản đã đăng nhập, nhưng Firestore từ chối truy cập. Quản trị viên cần chọn đúng cơ sở dữ liệu của lớp trong Firebase Console, mở thẻ Security, dán nội dung tệp firestore.rules rồi bấm Publish.'
            : 'Hãy kiểm tra kết nối mạng rồi tải lại trang.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-main" onClick={() => location.reload()}>Tải lại trang</button>
          {user && <button className="btn btn-quiet" onClick={logout}>Đăng xuất</button>}
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const { user, profile, loading, blocked } = useStore();
  const { pathname } = useLocation();
  if (blocked) return <Blocked kind={blocked} />;
  if (loading) return <Loading full />;
  if (!user) return <Login />;
  if (!profile)
    return (
      <ErrorBoundary>
        <Suspense fallback={<Loading full />}>
          <Onboarding />
        </Suspense>
      </ErrorBoundary>
    );
  return (
    <Shell>
      <ErrorBoundary resetKey={pathname}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Sheet />} />
            <Route path="/nhan-vat/:uid" element={<Sheet />} />
            <Route path="/kiem-tra" element={<Onboarding retest />} />
            <Route path="/bai-hoc" element={<Lessons />} />
            <Route path="/so-tu" element={<Notebook />} />
            <Route path="/on-tap" element={<Daily />} />
            <Route path="/choi" element={<Games />} />
            <Route path="/choi/:game/:band" element={<Play />} />
            <Route path="/dau-truong" element={<Arena />} />
            <Route path="/dau-truong/:matchId" element={<Arena />} />
            <Route path="/bai-tap" element={<Homework />} />
            <Route path="/luyen-noi" element={<Speaking />} />
            <Route path="/lich-hoc" element={<Schedule user={user} />} />
            {user.role === 'teacher' && <Route path="/lop-hoc" element={<Classroom />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Shell>
  );
}
