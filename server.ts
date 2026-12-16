import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";

const app = express();
const PORT = 3000;

// Set up multer for file uploads in memory
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Gemini API
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

// API routes
app.use(express.json());

app.post("/api/scan-word", upload.single("image"), async (req, res) => {
  if (!ai) {
    return res.status(500).json({ error: "Gemini API key is not configured" });
  }
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image provided" });
    }

    const base64Image = req.file.buffer.toString("base64");
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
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
      const words = JSON.parse(jsonStr);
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
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
