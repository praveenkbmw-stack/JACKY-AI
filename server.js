import "dotenv/config";
import http from "node:http";
import {readFile} from "node:fs/promises";
import {extname, join, normalize} from "node:path";
import {fileURLToPath} from "node:url";
import {getAssistantReply} from "./lib/gemini.js";

const base = fileURLToPath(new URL(".", import.meta.url));
const port = Number(process.env.PORT || 3000);
const types = {
  ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8",
  ".js":"text/javascript; charset=utf-8", ".json":"application/json; charset=utf-8",
  ".svg":"image/svg+xml", ".png":"image/png", ".ico":"image/x-icon"
};
async function bodyOf(req) {
  let raw = "";
  for await (const part of req) {
    raw += part;
    if (raw.length > 120000) throw new Error("Request too large.");
  }
  return JSON.parse(raw || "{}");
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname === "/api/chat") {
    if (req.method !== "POST") {
      res.writeHead(405, {"Content-Type":"application/json", "Allow":"POST"});
      return res.end(JSON.stringify({error:"Method not allowed."}));
    }
    try {
      const input = await bodyOf(req);
      if (!Array.isArray(input.messages) || !input.messages.length || input.messages.length > 24) {
        res.writeHead(400, {"Content-Type":"application/json"});
        return res.end(JSON.stringify({error:"Send between 1 and 24 messages."}));
      }
      const messages = input.messages.map(m => {
        if (!m || !["user","assistant"].includes(m.role) || typeof m.content !== "string") throw new Error("Invalid message format.");
        return {role:m.role, content:m.content.slice(0,6000)};
      });
      const allowedTutorLanguages = ["", "English", "Tamil", "Hindi"];
      const options = {friendMode: input.friendMode === true, tutorLanguage: allowedTutorLanguages.includes(input.tutorLanguage) ? input.tutorLanguage : ""};
      const reply = await getAssistantReply(messages, input.language || "auto", options);
      res.writeHead(200, {"Content-Type":"application/json"});
      return res.end(JSON.stringify({reply}));
    } catch (error) {
      res.writeHead(error.status || 400, {"Content-Type":"application/json"});
      return res.end(JSON.stringify({error:error.message || "Request failed."}));
    }
  }
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const relative = normalize(pathname).replace(/^([/\\]|\\.\\.[/\\])+/, "");
  try {
    const file = join(base, relative);
    const content = await readFile(file);
    res.writeHead(200, {"Content-Type":types[extname(file)] || "application/octet-stream", "X-Content-Type-Options":"nosniff"});
    res.end(content);
  } catch {
    res.writeHead(404, {"Content-Type":"text/plain; charset=utf-8"});
    res.end("Not found");
  }
});
server.listen(port, () => console.log(`JACKY is running at http://localhost:${port}`));