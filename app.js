const $ = s => document.querySelector(s);
const welcome = $("#welcome"), messagesEl = $("#messages"), input = $("#messageInput");
const sendBtn = $("#sendBtn"), connectionText = $("#connectionText");
const recentList = $("#recentList"), speakToggle = $("#speakToggle"), panelSpeak = $("#panelSpeak");
const responseLanguage = $("#responseLanguage");
let history = [], busy = false, friendMode = false, tutorLanguage = "";
let conversations = JSON.parse(localStorage.getItem("jacky-conversations") || "[]");
let deferredInstallPrompt = null;

const escapeHtml = value => value.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function formatText(text) {
  let safe = escapeHtml(text);
  safe = safe.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
  return safe.replace(/`([^`]+)`/g, "<code>$1</code>");
}
function addMessage(role, text, raw = false) {
  const node = document.createElement("article");
  node.className = `message ${role}`;
  node.innerHTML = `<div class="message-avatar">${role === "assistant" ? "J" : "Y"}</div><div class="message-body"><div class="message-name">${role === "assistant" ? "JACKY" : "YOU"}</div><div class="message-text">${raw ? text : formatText(text)}</div></div>`;
  messagesEl.appendChild(node);
  messagesEl.scrollTo({top:messagesEl.scrollHeight, behavior:"smooth"});
  return node;
}
function showChat() { welcome.hidden = true; messagesEl.classList.add("active"); }
function newChat() {
  history = []; messagesEl.innerHTML = ""; messagesEl.classList.remove("active");
  welcome.hidden = false; input.focus(); connectionText.textContent = "READY";
}
function setSpeak(value) {
  speakToggle.checked = value; panelSpeak.checked = value;
  localStorage.setItem("jacky-speak", String(value));
}
function speak(text) {
  if (!speakToggle.checked || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const pref = responseLanguage.value;
  u.lang = ({English:"en-IN",Tamil:"ta-IN",Hindi:"hi-IN"})[pref] || "en-IN";
  u.rate = 1; window.speechSynthesis.speak(u);
}
function saveConversation() {
  if (!history.length) return;
  const first = history.find(m => m.role === "user");
  conversations.unshift({id:Date.now(), title:(first?.content || "New chat").slice(0,42), messages:history.slice(-24)});
  conversations = conversations.slice(0,12);
  localStorage.setItem("jacky-conversations", JSON.stringify(conversations));
  renderRecent();
}
function renderRecent() {
  recentList.innerHTML = "";
  if (!conversations.length) { recentList.innerHTML = '<p class="empty-recent">Your recent chats appear here.</p>'; return; }
  conversations.forEach(chat => {
    const b = document.createElement("button"); b.className = "recent-item"; b.textContent = chat.title; b.title = chat.title;
    b.addEventListener("click", () => {
      history = chat.messages.slice(); messagesEl.innerHTML = ""; showChat();
      history.forEach(m => addMessage(m.role, m.content));
    });
    recentList.appendChild(b);
  });
}
async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  showChat(); history.push({role:"user",content}); addMessage("user",content);
  input.value = ""; resizeInput(); busy = true; sendBtn.disabled = true;
  connectionText.textContent = "THINKING";
  const typing = addMessage("assistant", '<span class="typing">JACKY is thinking…</span>', true);
  try {
    const response = await fetch("/api/chat", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({messages:history.slice(-20),language:responseLanguage.value,friendMode,tutorLanguage})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    const reply = String(data.reply || "").trim();
    if (!reply) throw new Error("JACKY received an empty reply.");
    typing.remove(); history.push({role:"assistant",content:reply}); addMessage("assistant",reply);
    speak(reply); connectionText.textContent = "CONNECTED"; saveConversation();
  } catch (error) {
    typing.remove();
    addMessage("assistant", error.message || "I couldn't connect. Check the server and API configuration.");
    connectionText.textContent = "OFFLINE";
  } finally { busy = false; sendBtn.disabled = false; input.focus(); }
}
function resizeInput() { input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight,150)}px`; }

$("#sendBtn").addEventListener("click", () => sendMessage(input.value));
input.addEventListener("input", resizeInput);
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input.value); } });
$("#newChatBtn").addEventListener("click", () => { friendMode = false; tutorLanguage = ""; newChat(); });
$("#clearBtn").addEventListener("click", () => { if (history.length) saveConversation(); friendMode = false; tutorLanguage = ""; newChat(); });
document.querySelectorAll(".suggestion").forEach(b => b.addEventListener("click", () => sendMessage(b.dataset.prompt)));
speakToggle.addEventListener("change", () => setSpeak(speakToggle.checked));
panelSpeak.addEventListener("change", () => setSpeak(panelSpeak.checked));
setSpeak(localStorage.getItem("jacky-speak") === "true");
renderRecent();

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micBtn = $("#micBtn");
const stopVoiceBtn = $("#stopVoiceBtn");
stopVoiceBtn.addEventListener("click", () => {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  connectionText.textContent = busy ? "THINKING" : "READY";
});
if (!SpeechRecognition) {
  micBtn.disabled = true; micBtn.title = "Speech recognition is not supported here. You can type instead.";
} else {
  const recognition = new SpeechRecognition();
  recognition.continuous = false; recognition.interimResults = false;
  micBtn.addEventListener("click", () => {
    recognition.lang = $("#voiceLanguage").value;
    try { recognition.start(); } catch {}
  });
  recognition.onstart = () => { micBtn.innerHTML = "● <span>Listening…</span>"; connectionText.textContent = "LISTENING"; };
  recognition.onresult = e => {
    const transcript = e.results?.[0]?.[0]?.transcript || "";
    input.value = transcript; resizeInput(); sendMessage(transcript);
  };
  recognition.onerror = () => { connectionText.textContent = "READY"; micBtn.innerHTML = "🎙 <span>Voice</span>"; };
  recognition.onend = () => { micBtn.innerHTML = "🎙 <span>Voice</span>"; if (!busy) connectionText.textContent = "READY"; };
}
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); deferredInstallPrompt = e; $("#installBtn").hidden = false;
});
$("#installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null; $("#installBtn").hidden = true;
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}