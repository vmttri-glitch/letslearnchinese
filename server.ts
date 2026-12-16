import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
import { initializeApp as initAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import firebaseConfig from "./firebase-applet-config.json";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Set up multer for file uploads in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max per image
});

// Initialize Gemini API
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

// Firebase Admin is only used to verify the signed-in user's ID token
// (needs just the project id, no service account), so strangers can't use up the Gemini quota.
const adminApp = initAdminApp({ projectId: firebaseConfig.projectId });

async function requireUser(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return res.status(401).json({ error: "Please sign in first" });
  }
  try {
    await getAdminAuth(adminApp).verifyIdToken(token);
    next();
  } catch (err) {
    console.warn("Invalid ID token:", err);
    res.status(401).json({ error: "Your session has expired, please sign in again" });
  }
}

// API routes
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ai: Boolean(ai) });
});

app.post("/api/scan-word", requireUser, upload.single("image"), async (req, res) => {
  if (!ai) {
    return res.status(500).json({ error: "Gemini API key is not configured" });
  }
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }
    if (!req.file.mimetype.startsWith("image/")) {
      return res.status(400).json({ error: "Please upload an image file" });
    }

    const base64Image = req.file.buffer.toString("base64");
    
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      config: { responseMimeType: "application/json" },
      contents: [
        {
          role: "user",
          parts: [
            { text: "Extract the Chinese vocabulary from this image. Return a JSON array with objects containing 'word' (Chinese character), 'pinyin', 'meaning' (Vietnamese meaning), and 'example' (a short example sentence in Chinese with Vietnamese translation). ONLY output valid JSON. Example format: [{\"word\": \"你好\", \"pinyin\": \"nǐ hǎo\", \"meaning\": \"Xin chào\", \"example\": \"你好吗？ (Bạn khỏe không?)\"}]" },
            {
              inlineData: {
                data: base64Image,
                mimeType: req.file.mimetype
              }
            }
          ]
        }
      ]
    });

    const text = response.text;
    if (!text) {
      return res.status(500).json({ error: "No response text" });
    }
    // basic cleanup in case there are markdown code blocks
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    try {
      const parsed = JSON.parse(jsonStr);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.words) ? parsed.words : [];
      // Keep only well-formed entries so Firestore validation never rejects them
      const words = list
        .filter((w: any) => w && typeof w.word === "string" && w.word.trim())
        .map((w: any) => ({
          word: String(w.word).trim(),
          pinyin: typeof w.pinyin === "string" ? w.pinyin.trim() : "",
          meaning: typeof w.meaning === "string" ? w.meaning.trim() : "",
          example: typeof w.example === "string" ? w.example.trim() : "",
        }));
      res.json({ words });
    } catch (parseError) {
      console.error("Failed to parse Gemini output as JSON", text);
      res.status(500).json({ error: "Failed to parse vocabulary from image" });
    }

  } catch (error) {
    console.error("Error scanning word with Gemini:", error);
    res.status(500).json({ error: "An error occurred while scanning the image" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { index: false, maxAge: '1h' }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

// Turn multer / JSON errors into clean JSON responses instead of HTML stack traces
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Request error:", err);
  const status = err?.code === "LIMIT_FILE_SIZE" ? 413 : err?.status || 500;
  res.status(status).json({ error: err?.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 10 MB)" : "Server error" });
});

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
