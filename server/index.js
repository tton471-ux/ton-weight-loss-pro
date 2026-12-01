import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 8787;
const dir = path.dirname(fileURLToPath(import.meta.url));
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "https://tton471-ux.github.io").split(",").map(x => x.trim()).filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "TON WEIGHT LOSS PRO AI", timestamp: new Date().toISOString() }));

app.post("/api/analyze-food", async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า Gemini API Key" });
  const { base64, mimeType, language = "th" } = req.body || {};
  if (!base64 || typeof base64 !== "string" || !["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"].includes(mimeType)) {
    return res.status(400).json({ error: "กรุณาเลือกรูปอาหาร JPG, PNG หรือ WEBP" });
  }
  if (base64.length > 10_000_000) return res.status(413).json({ error: "รูปภาพมีขนาดใหญ่เกินไป กรุณาเลือกรูปไม่เกินประมาณ 7 MB" });
  try {
    const prompt = `Analyze the food image and estimate the visible food and portion size. Return ONLY valid JSON with keys foodName, calories, protein, carbs, fat, note. calories is an integer kcal; protein, carbs, fat are numeric grams. Use language code ${language}. If portion is uncertain, say so in note. Do not invent hidden ingredients. This is an estimate, not medical advice.`;
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64 } }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      })
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(502).json({ error: payload.error?.message || "ผู้ให้บริการ AI ตอบกลับผิดพลาด" });
    const raw = payload.candidates?.[0]?.content?.parts?.find(p => p.text)?.text;
    if (!raw) return res.status(502).json({ error: "AI ไม่ได้ส่งผลวิเคราะห์กลับมา" });
    const parsed = JSON.parse(raw);
    const result = {
      foodName: String(parsed.foodName || "อาหารที่ตรวจพบ"),
      calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
      protein: Math.max(0, Number(parsed.protein) || 0),
      carbs: Math.max(0, Number(parsed.carbs) || 0),
      fat: Math.max(0, Number(parsed.fat) || 0),
      note: String(parsed.note || "ค่าทางโภชนาการเป็นการประมาณจากภาพ โปรดตรวจสอบก่อนบันทึก")
    };
    return res.json(result);
  } catch (error) {
    return res.status(502).json({ error: "วิเคราะห์รูปอาหารไม่สำเร็จ: " + error.message });
  }
});

app.use(express.static(path.resolve(dir, "../dist")));
app.get("/{*splat}", (_req, res) => res.sendFile(path.resolve(dir, "../dist/index.html")));
app.listen(port, () => console.log("TON WLP AI server listening on " + port));
