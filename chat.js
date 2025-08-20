// chat.js — VIREON front logic (chat + library). Fully offline with simulation, professional enhancements.

(function () {
  /* ========= UTIL ========= */
  const qs = (sel, el=document)=> el.querySelector(sel);
  const qsa = (sel, el=document)=> Array.from(el.querySelectorAll(sel));
  const lang = (navigator.language||"en").slice(0,2).toLowerCase();
  const i18n = {
    welcome: {
      en: "Welcome to VIREON Assistant — ask about history, science, tech, culture and travel.",
      tr: "VIREON Asistan'a hoş geldiniz — tarih, bilim, teknoloji, kültür ve seyahat hakkında sorabilirsiniz.",
      es: "Bienvenido al asistente VIREON — pregunta sobre historia, ciencia, tecnología, cultura y viajes.",
      fr: "Bienvenue sur l’assistant VIREON — posez vos questions sur l’histoire, la science, la technologie, la culture et les voyages."
    },
    short: {
      en: q => `Short answer: "${q}". For deeper insight, visit our YouTube channel.`,
      tr: q => `Kısa yanıt: "${q}". Daha fazlası için YouTube kanalımıza göz atın.`,
      es: q => `Respuesta breve: "${q}". Para más, visita nuestro canal de YouTube.`,
      fr: q => `Réponse courte : « ${q} ». Pour plus de détails, consultez notre chaîne YouTube.`
    },
    tip: {
      en: "\n\nTip: type “sources” or “explain more” for extended reply.",
      tr: "\n\nİpucu: daha uzun yanıt için “sources” veya “explain more” yazın.",
      es: "\n\nConsejo: escribe “sources” o “explain more” para una respuesta extendida.",
      fr: "\n\nAstuce : tapez « sources » ou « explain more » pour une réponse développée."
    },
    noResults: { en:"No results.", tr:"Sonuç bulunamadı.", es:"Sin resultados.", fr:"Aucun résultat." },
    notFound:  { en:"library.json not found (optional).", tr:"library.json bulunamadı (opsiyonel).", es:"No se encontró library.json (opcional).", fr:"library.json introuvable (optionnel)." }
  };

  function t(k, ...args){
    const pack = i18n[k];
    if(!pack) return "";
    const v = pack[lang] || pack.en;
    return typeof v === "function" ? v(...args) : v;
  }

  function sanitize(text){
    return String(text)
      .replace(/&/g,"&amp;")
      .replace(/</g,"&lt;")
      .replace(/>/g,"&gt;");
  }

  /* ========= CHAT ========= */
  const chatWidget = qs("#chat-widget");
  const inputEl = qs("input", chatWidget);
  const buttonEl = qs("button", chatWidget);
  const chatHistory = qs("#chat-history", chatWidget);

  inputEl.disabled = false; buttonEl.disabled = false;

  (function restore(){
    const raw = localStorage.getItem("vireonChat");
    if(!raw) return;
    try{
      JSON.parse(raw).forEach(m=>addMessage(m.sender, m.text, m.time, false));
    } catch{}
  })();

  function saveChat(){
    const items = qsa(".chat-message", chatHistory).map(m=>({
      sender: m.classList.contains("user")?"user":"ai",
      text: qs(".msg-body", m).innerText,
      time: qs(".msg-time", m)?.innerText||""
    }));
    localStorage.setItem("vireonChat", JSON.stringify(items));
  }

  function addMessage(sender, text, customTime, save=true){
    const row = document.createElement("div");
    row.className = `chat-message ${sender}`;
    const time = customTime || new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    row.innerHTML = `
      <div class="avatar">${sender==="user"?"👤":"🤖"}</div>
      <div>
        <div class="msg-body">${sanitize(text)}</div>
        <div class="msg-meta"><span class="msg-sender">${sender==="user"?"You":"VIREON AI"}</span> · <span class="msg-time">${time}</span></div>
      </div>`;
    chatHistory.appendChild(row);
    chatHistory.scrollTop = chatHistory.scrollHeight;
    if(save) saveChat();
  }

  function showTyping(){
    const row = document.createElement("div");
    row.className = "chat-message ai typing";
    row.innerHTML = `<div class="avatar">🤖</div><div class="typing-indicator"><span></span><span></span><span></span></div>`;
    chatHistory.appendChild(row);
    chatHistory.scrollTop = chatHistory.scrollHeight;
    return row;
  }

  addMessage("ai", t("welcome"));

  inputEl.addEventListener("keydown", e=>{
    if(e.key==="Enter" && !e.shiftKey){ e.preventDefault(); buttonEl.click(); }
  });

  let lastSent=0, COOLDOWN=1200, queue=[];
  buttonEl.addEventListener("click", ()=>processInput());

  function processInput(){
    const now=Date.now();
    if(now - lastSent < COOLDOWN) return;
    const q = inputEl.value.trim();
    if(!q) return;
    lastSent = now;
    addMessage("user", q);
    inputEl.value = "";
    buttonEl.disabled = true; buttonEl.textContent = "Thinking…";

    queue.push(q);
    processQueue();
  }

  async function processQueue(){
    if(!queue.length) { buttonEl.disabled=false; buttonEl.textContent="Send"; return; }
    const q = queue.shift();
    const typing = showTyping();
    try{
      const ans = (i18n.short[lang]||i18n.short.en)(q) + (i18n.tip[lang]||i18n.tip.en);
      await new Promise(r=>setTimeout(r, 600 + Math.random()*800));
      typing.remove();
      addMessage("ai", ans);
    }catch(e){
      typing.remove();
      addMessage("ai","Sorry, I couldn’t respond now. Try again.");
    }finally{
      processQueue(); // next in queue
    }
  }

  async function callBackend(question){
    const res = await fetch("/api/chat", {
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ message: question, lang })
    });
    if(!res.ok) throw new Error("API error");
    const data = await res.json();
    return data.answer || "No answer.";
  }

  /* ========= LIBRARY ========= */
  const searchInput = qs("#lib-search");
  const clearBtn = qs("#lib-clear");
  const results = qs("#lib-results");
  const empty = qs("#lib-empty");
  const status = qs("#lib-status");

  let LIB = [];

  initLibrary();

  async function initLibrary(){
    setStatus("Loading library…");
    try{
      const res = await fetch("library.json", { cache:"no-store" });
      if(!res.ok) throw new Error("missing");
      const data = await res.json();
      // support array format or { items: [] }
      LIB = Array.isArray(data) ? data : (data.items||[]);
      setStatus(`${LIB.length} item(s) loaded.`);
      renderList(LIB);
    }catch(e){
      setStatus(t("notFound"));
      renderList([]);
    }
  }

  function setStatus(msg){ status.textContent = msg||""; }

  function renderList(items){
    results.innerHTML = "";
    if(!items.length){
      empty.style.display = "block";
      empty.textContent = t("noResults");
      return;
    }
    empty.style.display = "none";
    for(const it of items){
      const div = document.createElement("div");
      div.className = "lib-item";
      div.innerHTML = `
        <h4>${sanitize(it.title||"Untitled")}</h4>
        <div class="meta">${sanitize(it.category||"")}</div>
        <div class="body">${sanitize(it.summary||"")}</div>
        <div class="tags">${(it.tags||[]).map(tag=>`<span class="tag">${sanitize(tag)}</span>`).join("")}</div>
        ${it.url ? `<div style="margin-top:8px"><a href="${sanitize(it.url)}" target="_blank" rel="noopener">Read more →</a></div>` : ""}`;
      results.appendChild(div);
    }
  }

  function normalize(s){ return (s||"").toLowerCase(); }

  function search(q){
    q = normalize(q);
    if(!q) return LIB;
    return LIB.filter(it=>{
      return normalize(it.title).includes(q)
          || normalize(it.summary).includes(q)
          || normalize(it.category||"").includes(q)
          || (it.tags||[]).some(t=> normalize(t).includes(q))
          || (it.keywords||[]).some(k=> normalize(k).includes(q))
          || String(it.related_entries||"").includes(q);
    });
  }

  let timer;
  searchInput?.addEventListener("input", e=>{
    const v = e.target.value;
    clearTimeout(timer);
    timer = setTimeout(()=> renderList(search(v)), 180);
  });

  clearBtn?.addEventListener("click", ()=>{
    searchInput.value = "";
    renderList(LIB);
  });

})();