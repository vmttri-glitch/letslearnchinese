import { useEffect, useState } from 'react';
import { getRedirectResult, GoogleAuthProvider, signInWithCredential, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { auth, EMULATOR, googleProvider } from '../firebase';
import { setCachedToken } from '../data/googleCalendarService';
import { COLORS } from '../lib/skills';
import Character from '../ui/Character';
import Waves from '../ui/Waves';

function explain(e: any): string | null {
  switch (e?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/unauthorized-domain':
      return `Tên miền "${location.hostname}" chưa được phép đăng nhập. Quản trị viên cần thêm nó trong Firebase Console, mục Authentication, Settings, Authorized domains.`;
    case 'auth/network-request-failed':
      return 'Không có kết nối mạng. Hãy kiểm tra Internet rồi thử lại.';
    default:
      return 'Đăng nhập không thành công. Vui lòng thử lại.';
  }
}

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getRedirectResult(auth)
      .then((r) => {
        const token = r && GoogleAuthProvider.credentialFromResult(r)?.accessToken;
        if (token) setCachedToken(token);
      })
      .catch((e) => setError(explain(e)));
  }, []);

  const login = async () => {
    setError(null);
    setBusy(true);
    try {
      if (EMULATOR) {
        // Local testing only: ?as=name signs in as a throwaway account on the emulator
        const name = new URLSearchParams(location.search).get('as') || 'hocvien';
        const token = JSON.stringify({ sub: name, email: name.includes('@') ? name : `${name}@example.com`, email_verified: true, name });
        await signInWithCredential(auth, GoogleAuthProvider.credential(token));
        return;
      }
      const r = await signInWithPopup(auth, googleProvider);
      const token = GoogleAuthProvider.credentialFromResult(r)?.accessToken;
      if (token) setCachedToken(token);
    } catch (e: any) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider).catch((x) => setError(explain(x)));
      } else setError(explain(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="stage flex min-h-screen flex-col">
      <div className="mx-auto grid w-full max-w-[88rem] flex-1 items-center gap-6 px-6 pt-10 lg:grid-cols-[1fr_1.35fr] lg:gap-6 lg:px-12">
        <div className="relative z-10">
          <p className="font-semibold text-aqua">Lớp học tiếng Trung Như Quỳnh</p>
          <h1 className="poster mt-3 text-[2.1rem] sm:text-5xl xl:text-6xl">Vào vai.<br />Lên cấp.<br /><span className="whitespace-nowrap">Nói tiếng Trung.</span></h1>
          <p className="muted mt-5 max-w-md text-lg">Tạo một nhân vật kinh kịch của riêng bạn. Mỗi từ nhớ được, mỗi trận thắng đều làm nhân vật mạnh lên.</p>
          <button onClick={login} disabled={busy} className="btn mt-8 min-h-14 bg-white px-6 text-base text-ink hover:bg-[#e4eeec]">
            <svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập với Google'}
          </button>
          {error && <p role="alert" className="notice mt-4 max-w-md">{error}</p>}
        </div>
        <div className="flex items-end justify-center self-end" aria-hidden="true">
          <Character look={{ role: 'dan', paint: 2, color: COLORS[3] }} level={5} className="-mr-[8%] w-[37%]" />
          <Character look={{ role: 'tinh', paint: 0, color: COLORS[0] }} level={40} className="z-10 w-[62%]" />
          <Character look={{ role: 'suu', paint: 1, color: COLORS[1] }} level={5} className="-ml-[8%] w-[37%]" />
        </div>
      </div>
      <Waves />
    </main>
  );
}
