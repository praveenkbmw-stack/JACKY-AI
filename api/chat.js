import { getAssistantReply } from "../lib/gemini.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({error: "Method not allowed."});
  }
  try {
    const {messages, language = "auto", friendMode = false, tutorLanguage = ""} = req.body || {};
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 24) {
      return res.status(400).json({error: "Send between 1 and 24 messages."});
    }
    const clean = messages.map(m => {
      if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
        throw new Error("Invalid message format.");
      }
      return {role: m.role, content: m.content.slice(0, 6000)};
    });
    const allowedTutorLanguages = ["", "English", "Tamil", "Hindi"];
    const safeOptions = {friendMode: friendMode === true, tutorLanguage: allowedTutorLanguages.includes(tutorLanguage) ? tutorLanguage : ""};
    const reply = await getAssistantReply(clean, language, safeOptions);
    return res.status(200).json({reply});
  } catch (error) {
    return res.status(error.status || 400).json({
      error: error.message || "JACKY could not reach the AI service."
    });
  }
}