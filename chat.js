// chat.js — VIREON Assistant (Simulated AI, Multilingual, Production-ready UX)
// Place this file next to index.html. Ensure <script src="chat.js"></script> is included just before </body>.

(function () {
  // Elements
  const chatWidget = document.querySelector("#chat-widget");
  if (!chatWidget) {
    console.error("chat.js: #chat-widget bulunamadı.");
    return;
  }

  const inputEl = chatWidget.querySelector("input");
  const buttonEl = chatWidget.querySelector("button");

  // Enable input/button
  inputEl.disabled = false;
  buttonEl.disabled = false;
  inputEl.setAttribute("aria-label", "Chat input");
  buttonEl.setAttribute("aria-label", "Send message");

  // Create or reuse chat history
  let chatHistory = document.getElementById("chat-history");
  if (!chatHistory) {
    chatHistory = document.createElement("div");
    chatHistory.id = "chat-history";
    chatHistory.setAttribute("role", "log");
    chatHistory.setAttribute("aria-live", "polite");
    chatWidget.insertBefore(chatHistory, chatWidget.querySelector(".chat-controls") || inputEl);
  }

  // Small UX helpers
  function scrollToBottom() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
  }

  function sanitize(text) {
    // simple sanitizer to avoid injecting HTML
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Add message to UI
  function addMessage(sender, text) {
    const wrapper = document.createElement("div");
    wrapper.className = `chat-message ${sender}`;
    const time = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    wrapper.innerHTML = `<div class="msg-body">${sanitize(text)}</div><div class="msg-meta"><span class="msg-sender">${sender === "user" ? "You" : "VIREON AI"}</span> · <span class="msg-time">${time}</span></div>`;
    chatHistory.appendChild(wrapper);
    scrollToBottom();
  }

  // Simple cooldown to prevent spam (2s)
  let lastSentAt = 0;
  const COOLDOWN_MS = 1200;

  // Retry helper (for real API later)
  async function retryAIResponse(question, retries = 2) {
    for (let i = 0; i <= retries; i++) {
      try {
        return await getAIResponse(question);
      } catch (err) {
        if (i === retries) throw err;
        await new Promise(r => setTimeout(r, 500));
      }
    }
  }

  // Enter key sends
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      buttonEl.click();
    }
  });

  // Send button
  buttonEl.addEventListener("click", async () => {
    const now = Date.now();
    if (now - lastSentAt < COOLDOWN_MS) {
      // small UX feedback
      addMessage("ai", "Please wait a moment before sending another question.");
      return;
    }
    const question = inputEl.value.trim();
    if (!question) return;

    lastSentAt = now;
    addMessage("user", question);
    inputEl.value = "";
    buttonEl.disabled = true;
    buttonEl.innerText = "Thinking…";

    try {
      const answer = await retryAIResponse(question);
      addMessage("ai", answer);
    } catch (err) {
      console.error("chat.js - AI error:", err);
      addMessage("ai", "Sorry — I couldn't get a response right now. Try again in a moment.");
    } finally {
      buttonEl.disabled = false;
      buttonEl.innerText = "Send";
    }
  });

  // -------------------------
  // Simulated AI response
  // (No external API calls — safe for testing & free usage)
  // Replace getAIResponse with a backend call to your API when you have a key.
  // -------------------------
  async function getAIResponse(question) {
    // detect user language (two-letter)
    const userLang = (navigator.language || navigator.userLanguage || "en").slice(0,2).toLowerCase();

    // Professional simulated answers: short summary + pointer to channel
    const base = {
      en: `Short summary answer to: "${question}". For deeper content, check our YouTube channel or ask for sources.`,
      tr: `Kısa yanıt: "${question}". Daha fazla içerik için YouTube kanalımıza göz atın veya kaynak isteyin.`,
      zh: `对此问题的简短回答: "${question}"。欲了解更多，请查看我们的 YouTube 频道。`,
      es: `Respuesta breve a: "${question}". Para más, visite nuestro canal de YouTube o pida fuentes.`,
      hi: `संक्षिप्त उत्तर: "${question}"। अधिक के लिए हमारे YouTube चैनल को देखें।`,
      ar: `إجابة مختصرة على: "${question}". للمزيد، راجع قناتنا على YouTube.`,
      fr: `Réponse courte à : "${question}". Pour en savoir plus, consultez notre chaîne YouTube.`,
      ru: `Краткий ответ на: "${question}". Для подробностей смотрите наш канал на YouTube.`,
      pt: `Resposta curta a: "${question}". Para mais, veja nosso canal do YouTube.`,
      ja: `"${question}" に対する短い回答です。詳しくはYouTubeチャンネルを参照してください。`
    };

    // friendly, slightly varied phrasing
    const simulated = base[userLang] || base.en;

    // simulate thinking delay that feels natural
    await new Promise(r => setTimeout(r, 600 + Math.random() * 800));

    // return a slightly extended simulated answer
    return simulated + `\n\nTip: ask "sources" or "explain more" to get a longer reply.`;
  }

  // initial welcome message (multilingual)
  (function initialWelcome() {
    const lang = (navigator.language || navigator.userLanguage || "en").slice(0,2).toLowerCase();
    const welcome = {
      en: "Welcome to VIREON Assistant — ask about history, science, tech, culture and travel.",
      tr: "VIREON Asistan'a hoş geldiniz — tarih, bilim, teknoloji, kültür ve seyahat hakkında sorabilirsiniz.",
      zh: "欢迎使用 VIREON 助手——您可以询问历史、科学、技术、文化和旅行方面的问题。",
      es: "Bienvenido al asistente VIREON: pregunta sobre historia, ciencia, tecnología, cultura y viajes.",
      hi: "VIREON असिस्टेंट में आपका स्वागत है — इतिहास, विज्ञान, तकनीक, संस्कृति और यात्रा के बारे में पूछें।",
      ar: "مرحبًا بك في مساعد VIREON — اسأل عن التاريخ والعلم والتكنولوجيا والثقافة والسفر.",
      fr: "Bienvenue sur l'assistant VIREON — posez des questions sur l'histoire, la science, la technologie, la culture et les voyages.",
      ru: "Добро пожаловать в помощник VIREON — задавайте вопросы о науке, истории, технологиях, культуре и путешествиях.",
      pt: "Bem-vindo ao assistente VIREON — pergunte sobre história, ciência, tecnologia, cultura e viagens.",
      ja: "VIREONアシスタントへようこそ — 歴史、科学、技術、文化、旅行について質問してください。"
    };
    addMessage("ai", welcome[lang] || welcome.en);
  })();

  // Expose a safe debug hook (optional)
  window.__vireon_chat = {
    addMessage,
    getHistory: () => Array.from(chatHistory.children).map(n => n.innerText)
  };

})();