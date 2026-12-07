const DEFAULT_MODEL = "gemini-2.5-flash";

export async function getAssistantReply(messages, language = "auto", options = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error("AI is not configured. Add GEMINI_API_KEY to the server environment.");
    error.status = 503;
    throw error;
  }
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const languageRule = language && language !== "auto"
    ? `The preferred response language is ${language}.`
    : "Reply in the language of the latest user message. Understand English, Tamil and Hindi; mirror mixed-language messages naturally.";
  const systemInstruction = [
    "You are JACKY, a friendly and capable personal AI assistant in an independent project.",
    "Be accurate, respectful and helpful. Explain technical topics step by step when asked.",
    "Communicate in English, Tamil and Hindi as requested.",
    options.friendMode ? "FRIEND MODE: speak casually, warmly and naturally, like a supportive friend. Keep it respectful and avoid pretending to be a real human or claiming a personal relationship." : "STANDARD MODE: use a helpful, clear, professional-but-approachable assistant tone.",
    options.tutorLanguage ? `LANGUAGE TUTOR MODE: teach the user ${options.tutorLanguage}. Start at beginner level unless they specify otherwise. Give short lessons with vocabulary, meaning, example sentences, pronunciation guidance using simple transliteration when useful, grammar tips and a small practice exercise. Correct mistakes kindly. Explain in the user's preferred response language.` : "When the user asks to learn English, Tamil or Hindi, act as a structured language tutor with beginner-friendly lessons, examples and practice.",
    "Never claim to have performed actions on the user's device or accounts unless the app actually provides that capability.",
    "Never ask for passwords, API keys or sensitive authentication information.",
    languageRule
  ].join(" ");
  const contents = messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }]
  }));
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {"Content-Type": "application/json", "x-goog-api-key": apiKey},
    body: JSON.stringify({
      systemInstruction: {parts: [{text: systemInstruction}]},
      contents,
      generationConfig: {temperature: 0.7, maxOutputTokens: 1200}
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error?.message || `AI request failed (${response.status}).`);
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }
  const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
  if (!reply) {
    const error = new Error("JACKY received an empty response. Please try again.");
    error.status = 502;
    throw error;
  }
  return reply;
}