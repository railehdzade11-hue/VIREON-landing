// server.js (production-ready, multilingual, simulation fallback)
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import OpenAI from "openai";

dotenv.config();

const PORT = process.env.PORT || 3000;
const OPENAI_KEY = process.env.OPENAI_API_KEY || "";

// Create OpenAI client only if key present
let openai = null;
if (OPENAI_KEY) {
  openai = new OpenAI({ apiKey: OPENAI_KEY });
}

// Basic rate limiter (protects endpoint from abuse)
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 30,             // limit each IP to 30 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, slow down a bit." }
});

const app = express();
app.use(cors()); // İstersen burada kaynakları daralt (origin: 'https://yourdomain.com')
app.use(express.json());
app.use("/api/", apiLimiter);

// Allowed languages (two-letter)
const ALLOWED_LANGS = ["en","tr","zh","es","hi","ar","fr","ru","pt","ja"];

// Simple sanitizer (keeps strings safe)
function sanitizeText(s) {
  if (!s) return "";
  return String(s).trim().slice(0, 2000); // max 2000 characters from user
}

// Simulation fallback (free)
function simulatedAnswer(question, lang = "en") {
  const base = {
    en: `Short, reliable summary for: "${question}". For more depth, visit our YouTube channel or ask "explain more".`,
    tr: `Kısa, güvenilir özet: "${question}". Daha fazla için YouTube kanalımıza bakın veya "daha fazla açıkla" deyin.`,
    zh: `对此的简短可靠摘要: "${question}"。更多请查看我们的YouTube频道。`,
    es: `Resumen breve y fiable: "${question}". Para más, visita nuestro canal de YouTube o pide "explica más".`,
    hi: `संक्षिप्त और भरोसेमंद सारांश: "${question}"। अधिक जानकारी के लिए हमारे YouTube चैनल को देखें।`,
    ar: `ملخص قصير وموثوق: "${question}". للمزيد راجع قناتنا على YouTube.`,
    fr: `Résumé court et fiable : "${question}". Pour en savoir plus, consultez notre chaîne YouTube.`,
    ru: `Краткое и надежное резюме: "${question}". Подробнее смотрите на нашем канале YouTube.`,
    pt: `Resumo curto e confiável: "${question}". Para mais, visite nosso canal do YouTube.`,
    ja: `簡潔で信頼できる要約: "${question}"。詳しくはYouTubeチャンネルをご覧ください。`
  };
  const text = base[lang] || base.en;
  return text + `\n\nTip: ask "sources" or "expand" for a longer reply.`;
}

// API endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const rawMessage = req.body.message || "";
    const rawLang = (req.body.lang || "en").slice(0,2).toLowerCase();

    const message = sanitizeText(rawMessage);
    const lang = ALLOWED_LANGS.includes(rawLang) ? rawLang : "en";

    if (!message) return res.status(400).json({ error: "Message is required" });

    // If we don't have an API key, return simulated answer (free mode)
    if (!openai) {
      const answer = simulatedAnswer(message, lang);
      return res.json({ answer, model: "simulated", simulated: true });
    }

    // Prepare system prompt to enforce brand/privacy rules
    const systemPrompt = [
      {
        role: "system",
        content:
          `You are "VIREON Assistant", a professional multilingual assistant. ` +
          `Always avoid revealing private or internal information about the VIREON brand or its operations. ` +
          `Do not provide personally identifiable information (PII). Answer concisely in the user's language (${lang}). ` +
          `If the user asks for very sensitive or disallowed content, refuse politely and offer general info.`
      }
    ];

    // User message
    const userMessages = [
      { role: "user", content: message }
    ];

    // Call OpenAI
    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [...systemPrompt, ...userMessages],
      max_tokens: 600,
      temperature: 0.2
    });

    const answer = resp.choices && resp.choices[0] && resp.choices[0].message && resp.choices[0].message.content
      ? resp.choices[0].message.content
      : "Sorry, I couldn't generate a response.";

    return res.json({ answer, model: resp.model || "gpt-4o-mini", simulated: false });
  } catch (err) {
    console.error("API Chat error:", err);
    return res.status(500).json({ error: "AI service error" });
  }
});

// Health check
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.listen(PORT, () => {
  console.log(`VIREON backend listening on http://localhost:${PORT} (simulated=${!openai})`);
});