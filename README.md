# Lớp học tiếng Trung Như Quỳnh

Chinese learning platform: lesson booking, homework exercises, personal vocabulary (with photo scan via Gemini), HSK 1–6 vocabulary games, and AI speaking practice.

## Run locally

```bash
npm install
cp .env.example .env   # add your GEMINI_API_KEY
npm run dev            # http://localhost:3000
```

Checks: `npm run lint` (type check) and `npm run build`.

## Deploy (Render)

The repo includes `render.yaml`, so Render can create the service automatically:

1. In Render, choose **New → Blueprint** and pick this repository.
2. Paste your `GEMINI_API_KEY` when asked, then **Apply**.
3. When it's live, add the Render domain (e.g. `letslearnchinese.onrender.com`) in
   **Firebase Console → Authentication → Settings → Authorized domains**, otherwise Google sign-in is refused.

Every push to `main` redeploys automatically.

## Firestore rules

`firestore.rules` is not deployed by Render. After changing it, publish it in
**Firebase Console → Firestore Database → Rules** (or `firebase deploy --only firestore:rules`).
