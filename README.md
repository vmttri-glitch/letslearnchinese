# Lớp học tiếng Trung Như Quỳnh

A Chinese learning app where every learner has a Peking-opera character whose stats come from what they really know.

- **Google sign-in** and an entry test (HSK 1–6) that sets the first stats
- **Character sheet**: level, XP, six skills, forgotten words; classmates can view it
- **Lessons**: upload today's slides (PDF, PPTX, photo, text), AI pulls out words and grammar, you confirm them
- **Daily test**: AI writes it from what you learned; remembered words move up, forgotten ones show on the sheet
- **Games** by HSK level: matching, word chain, sentence order, listening, picture quiz, speed quiz, leaderboards, chat
- **Arena**: fight six bosses or another learner live
- **Homework**: teachers assign (AI can draft), AI grades, the teacher approves before the learner sees the score
- **Speaking** practice with AI, and the class schedule

## Run locally

```bash
npm install
cp .env.example .env   # add a Gemini or Claude key
npm run dev            # http://localhost:3000
```

This talks to the live Firebase project. To use throwaway data instead, start the emulators in a second terminal:

```bash
npx firebase-tools emulators:start --project polar-pixel-77c1c   # needs Java 25 or newer
VITE_EMULATOR=1 npm run dev
```

Checks: `npm run lint` (type check) and `npm run build`.

## AI services

Requests go to Gemini first and to Claude if Gemini is not set up, fails or runs out of quota.
Claude has no audio input, so spoken answers need Gemini; without it, learners type instead.
Claude is billed per request: the app stops at `CLAUDE_DAILY_LIMIT` requests a day (100 by default, counted since the
server last started), so also set a spend limit in the Claude Console. `/api/health` shows which services are on.

## Teachers

The main teachers are listed by email in **both** `src/data/teachers.ts` and `firestore.rules`; keep the two lists the same.
They can give or remove teacher rights for anyone else under **Lớp học → Học viên**.

## Deploy (Render)

The repo includes `render.yaml`, so Render can create the service automatically:

1. In Render, choose **New → Blueprint** and pick this repository.
2. Paste `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` or both, then deploy. Keys can be changed later under **Environment**.
3. When it's live, add the Render domain (e.g. `letslearnchinese.onrender.com`) in
   **Firebase Console → Authentication → Settings → Authorized domains**, otherwise Google sign-in is refused.

Every push to `main` redeploys automatically.

## Firestore database and rules

The class data is in the database `ai-studio-e89d6f0f-ad04-4930-b3d1-6c109147618b` (Enterprise edition, Native mode);
the project has no `(default)` one. The id is set in `firebase-applet-config.json` (used by the app) and in
`firebase.json` (used by the Firebase CLI).

Render does not deploy `firestore.rules`. After changing the file, choose that database in
**Firebase Console → Firestore**, open **Security**, paste the file and publish it
(or run `npx firebase-tools deploy --only firestore:rules`).
Without the current rules the app cannot save profiles and shows "Kho dữ liệu chưa mở cửa".
Editing the old app in AI Studio can overwrite these rules; publish them again if that happens.
