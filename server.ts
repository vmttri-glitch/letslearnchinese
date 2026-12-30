import 'dotenv/config';
import express from 'express';
import path from 'path';
import multer from 'multer';
import { initializeApp as initAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json';
import { aiStatus, arr, dailyQuestions, draftExercise, gradeHomework, readLesson, speakTurn, str, UserError } from './server/ai';
import { readPptx } from './server/slides';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
app.set('trust proxy', 1);

// Gemini accepts about 20 MB per request including base64 overhead, so 12 MB files are the safe ceiling
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024, files: 1 } });

// Firebase Admin only verifies sign-in tokens here (project id is enough, no service account),
// so strangers can't use up the AI quota.
const adminApp = initAdminApp({ projectId: firebaseConfig.projectId });

type Handler = (req: express.Request, res: express.Response) => Promise<unknown>;
const usage = new Map<string, { minute: number; perMinute: number; day: number; perDay: number }>();

/** Signed-in users only, with a per-user limit on AI calls. */
const ai = (handler: Handler): express.RequestHandler => async (req, res, next) => {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) throw new UserError(401, 'Bạn cần đăng nhập trước.');
    const user = await getAdminAuth(adminApp)
      .verifyIdToken(token)
      .catch(() => {
        throw new UserError(401, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      });
    const minute = Math.floor(Date.now() / 60_000);
    const day = Math.floor(minute / 1440);
    const u = usage.get(user.uid) ?? { minute, perMinute: 0, day, perDay: 0 };
    if (u.minute !== minute) Object.assign(u, { minute, perMinute: 0 });
    if (u.day !== day) Object.assign(u, { day, perDay: 0 });
    if (u.perMinute >= 15 || u.perDay >= 300) throw new UserError(429, 'Bạn đang dùng AI hơi nhanh. Nghỉ một phút rồi thử lại nhé.');
    u.perMinute++;
    u.perDay++;
    usage.set(user.uid, u);
    res.json(await handler(req, res));
  } catch (e) {
    next(e);
  }
};
const band = (v: unknown) => Math.min(6, Math.max(1, Math.round(Number(v)) || 1));

app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: aiStatus });
});

app.post('/api/lesson', upload.single('file'), ai(async (req) => {
  const file = req.file;
  const text = str(req.body?.text, 30_000);
  if (!file) {
    if (!text) throw new UserError(400, 'Hãy chọn tệp hoặc dán nội dung bài học.');
    return readLesson([{ text }]);
  }
  const data = file.buffer.toString('base64');
  if (/^image\/(png|jpeg|webp|heic|heif)$/.test(file.mimetype) || file.mimetype === 'application/pdf') {
    return readLesson([{ text: text || 'Tài liệu bài học:' }, { inlineData: { data, mimeType: file.mimetype } }]);
  }
  if (/presentationml/.test(file.mimetype) || /\.pptx$/i.test(file.originalname)) {
    let slides;
    try {
      slides = readPptx(file.buffer);
    } catch {
      throw new UserError(400, 'Không mở được tệp PowerPoint này. Hãy thử xuất ra PDF.');
    }
    if (!slides.text.trim() && !slides.images.length) throw new UserError(400, 'Tệp PowerPoint này không có nội dung đọc được.');
    return readLesson([{ text: `${text}\n${slides.text}` }, ...slides.images.map((inlineData) => ({ inlineData }))]);
  }
  throw new UserError(400, 'Chỉ nhận PowerPoint (.pptx), PDF hoặc ảnh.');
}));

app.post('/api/daily', ai(async (req) => {
  const items = arr(req.body?.items, 12)
    .map((i) => ({ id: str(i?.id, 60), word: str(i?.word, 60), pinyin: str(i?.pinyin, 120), meaning: str(i?.meaning, 300), kind: i?.kind === 'grammar' ? 'grammar' : 'word' }))
    .filter((i) => i.id && i.word);
  if (!items.length) throw new UserError(400, 'Chưa có từ nào để ôn.');
  return { questions: await dailyQuestions(items, band(req.body?.band)) };
}));

app.post('/api/exercise', ai(async (req) => {
  const request = str(req.body?.request, 1000);
  if (!request) throw new UserError(400, 'Hãy mô tả bài tập bạn muốn soạn.');
  const draft = await draftExercise(request, band(req.body?.band), str(req.body?.words, 3000));
  if (!draft.sections.length) throw new UserError(502, 'AI chưa soạn được bài này. Hãy mô tả rõ hơn.');
  return draft;
}));

app.post('/api/grade', ai(async (req) => {
  const questions = arr(req.body?.questions, 150).map((q) => ({
    key: str(q?.key, 20),
    section: str(q?.section, 200),
    type: str(q?.type, 30),
    question: str(q?.question, 2000),
    ...(Array.isArray(q?.choices) ? { choices: arr(q.choices, 6).map((c) => str(c, 200)) } : {}),
    answer: str(q?.answer, 3000),
  }));
  if (!questions.length) throw new UserError(400, 'Bài làm đang trống.');
  return gradeHomework(str(req.body?.title, 200), questions);
}));

app.post('/api/speak', upload.single('audio'), ai(async (req) => {
  let body: any;
  try {
    body = JSON.parse(req.body?.payload || '{}');
  } catch {
    throw new UserError(400, 'Dữ liệu gửi lên không hợp lệ.');
  }
  const text = str(body.text, 300);
  if (!text && !req.file) throw new UserError(400, 'Bạn chưa nói gì cả.');
  return speakTurn({
    scene: str(body.scene, 300),
    partner: str(body.partner, 100),
    band: band(body.band),
    history: arr(body.history, 12).map((h) => ({ who: h?.who === 'me' ? 'học viên' : 'bạn', zh: str(h?.zh, 300) })),
    text,
    audio: req.file ? { data: req.file.buffer.toString('base64'), mimeType: 'audio/wav' } : undefined,
  });
}));

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Không tìm thấy.' });
});

// Turn every failure into a short JSON message instead of an HTML stack trace
const onError: express.ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof UserError) return void res.status(err.status).json({ error: err.message, reason: err.reason });
  if (err?.code === 'LIMIT_FILE_SIZE') return void res.status(413).json({ error: 'Tệp quá lớn (tối đa 12 MB).' });
  console.error('Request error:', err);
  res.status(err?.status || 500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
};
app.use('/api', onError);

async function start() {
  if (process.env.NODE_ENV === 'production') {
    const dist = path.join(process.cwd(), 'dist');
    app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(dist, { index: false }));
    // index.html must never be cached, or a deploy leaves people on missing chunks
    app.get('*', (_req, res) => {
      res.set('Cache-Control', 'no-cache').sendFile(path.join(dist, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    app.use((await createServer({ server: { middlewareMode: true }, appType: 'spa' })).middlewares);
  }
  app.listen(PORT, '0.0.0.0', () => console.log(`Server running on http://0.0.0.0:${PORT} (Gemini ${aiStatus.gemini ? 'on' : 'off'}, Claude ${aiStatus.claude ? 'on' : 'off'})`));
}

start().catch((e) => {
  console.error('Failed to start server:', e);
  process.exit(1);
});
