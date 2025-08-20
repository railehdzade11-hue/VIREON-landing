// server.js (VIREON Backend - Pro Edition with improved search + custom fallback)
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";
import fs from "fs";
import path from "path";

dotenv.config();

const PORT = process.env.PORT || 3000;
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";
const LIBRARY_FILE = path.resolve("./library.json");

// ----------------------------
// Globals
// ----------------------------
let LIBRARY = [];
let uptimeStart = Date.now();

const ALLOWED_LANGS = ["en","tr","zh","es","hi","ar","fr","ru","pt","ja"];

// ----------------------------
// Helpers
// ----------------------------
function sanitizeText(s) {
  if (!s) return "";
  return String(s).trim().slice(0, 2000);
}

function loadLibrary() {
  try {
    if (!fs.existsSync(LIBRARY_FILE)) {
      console.warn("⚠️ No library.json found, knowledge base empty.");
      LIBRARY = [];
      return;
    }
    const raw = fs.readFileSync(LIBRARY_FILE, "utf-8");
    LIBRARY = JSON.parse(raw);
    console.log(`✅ Library loaded: ${LIBRARY.length} entries`);
  } catch (err) {
    console.error("❌ Failed to load library.json:", err.message);
    LIBRARY = [];
  }
}
loadLibrary();

// ----------------------------
// OpenAI Client
// ----------------------------
let openai = null;
if (OPENAI_KEY) {
  openai = new OpenAI({ apiKey: OPENAI_KEY });
  console.log("✅ OpenAI client initialized.");
} else {
  console.warn("⚠️ No OpenAI key detected, using simulated mode.");
}

// ----------------------------
// Custom fallback messages
// ----------------------------
function fallbackMessage(lang="en") {
  const msgs = {
    en: "Right now, we don’t have information on this topic. But soon, VIREON will grow into a larger global platform. We are working on big projects.",
    tr: "Şimdilik bu konuda bilgi yok. Ama yakında VIREON daha büyük bir küresel platform olacak. Büyük projeler üzerinde çalışıyoruz.",
    zh: "目前我们没有关于此主题的信息。但很快，VIREON 将发展为更大的全球平台。我们正在进行大型项目。",
    es: "Por ahora no tenemos información sobre este tema. Pero pronto, VIREON crecerá hasta convertirse en una plataforma global más grande. Estamos trabajando en grandes proyectos.",
    hi: "अभी इस विषय पर जानकारी उपलब्ध नहीं है। लेकिन जल्द ही VIREON एक बड़ा वैश्विक प्लेटफ़ॉर्म बनेगा। हम बड़े प्रोजेक्ट्स पर काम कर रहे हैं।",
    ar: "حالياً لا تتوفر معلومات حول هذا الموضوع. لكن قريباً سيكبر VIREON ليصبح منصة عالمية أكبر. نحن نعمل على مشاريع كبيرة.",
    fr: "Pour l’instant, nous n’avons pas d’informations sur ce sujet. Mais bientôt, VIREON deviendra une plateforme mondiale encore plus grande. Nous travaillons sur de grands projets.",
    ru: "Сейчас информации по этой теме нет. Но скоро VIREON станет ещё более крупной глобальной платформой. Мы работаем над большими проектами.",
    pt: "No momento não temos informações sobre este tópico. Mas em breve, o VIREON crescerá para se tornar uma plataforma global maior. Estamos trabalhando em grandes projetos.",
    ja: "現時点ではこのトピックに関する情報はありません。しかしまもなく、VIREON はより大きなグローバル プラットフォームに成長します。私たちは大規模なプロジェクトに取り組んでいます。"
  };
  return msgs[lang] || msgs.en;
}

// ----------------------------
// Library Search (improved)
// ----------------------------
function searchLibrary(query, lang="en") {
  if (!LIBRARY.length) return null;
  const q = query.toLowerCase();

  const found = LIBRARY.find(item =>
    (item.keywords || []).some(k =>
      q.includes(k.toLowerCase()) || k.toLowerCase().includes(q)
    ) ||
    (item.title && (
      item.title.toLowerCase().includes(q) || q.includes(item.title.toLowerCase())
    )) ||
    (item.summary && item.summary.toLowerCase().includes(q)) ||
    (item.tags || []).some(t => t.toLowerCase().includes(q))
  );

  if (found) {
    return found.content?.[lang] || found.content?.["en"] || null;
  }
  return null;
}

// ----------------------------
// Express App
// ----------------------------
const app = express();
app.use(cors());
app.use(express.json());

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, slow down a bit." }
});
app.use("/api/", apiLimiter);

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ----------------------------
// API Endpoints
// ----------------------------
app.post("/api/chat", async (req, res) => {
  try {
    const rawMessage = req.body.message || "";
    const rawLang = (req.body.lang || "en").slice(0,2).toLowerCase();

    const message = sanitizeText(rawMessage);
    const lang = ALLOWED_LANGS.includes(rawLang) ? rawLang : "en";

    if (!message) return res.status(400).json({ error: "Message is required" });

    // 1. Try library
    const libraryAnswer = searchLibrary(message, lang);
    if (libraryAnswer) {
      return res.json({ answer: libraryAnswer, model: "library", simulated: false });
    }

    // 2. No library match → return custom fallback
    return res.json({ answer: fallbackMessage(lang), model: "fallback", simulated: true });

    // Eğer ileride OpenAI’yi de fallback olarak eklemek istersen,
    // buraya koyabilirsin.
  } catch (err) {
    console.error("❌ API Chat error:", err);
    return res.status(500).json({ error: "AI service error" });
  }
});

app.get("/api/library", (req, res) => {
  res.json(LIBRARY.map(item => ({
    id: item.id,
    title: item.title,
    keywords: item.keywords
  })));
});

app.post("/api/reload-library", (req, res) => {
  loadLibrary();
  res.json({ status: "reloaded", entries: LIBRARY.length });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    uptime_seconds: Math.floor((Date.now() - uptimeStart) / 1000),
    library_entries: LIBRARY.length,
    mode: openai ? "live" : "simulated"
  });
});

// ----------------------------
// Start
// ----------------------------
app.listen(PORT, () => {
  console.log(`🚀 VIREON backend listening on http://localhost:${PORT}`);
});