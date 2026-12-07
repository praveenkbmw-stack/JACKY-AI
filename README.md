# JACKY AI — Personal Multilingual Assistant

JACKY is an independent multilingual AI and language-learning assistant. Its emerald-green visual identity, structured English/Tamil/Hindi tutoring, friend mode, voice controls and scroll-contained chat distinguish it from other assistant projects.

## Requirements
- Node.js 20+
- Gemini API key. Google currently offers a free tier for selected Gemini models; quotas and availability may vary.

## Setup
1. Extract the project and open its folder in VS Code.
2. Run `npm install` (installs the dotenv package used to load your local `.env` file).
3. Copy `.env.example` to `.env`.
4. Add your key to `.env` as `GEMINI_API_KEY=your_key_here`.
5. Get a key from Google AI Studio: https://aistudio.google.com/app/apikey
6. Run `npm start`, then open http://localhost:3000.

For development with automatic restart: `npm run dev`.

## Vercel deployment
1. Push this project to your own GitHub repository.
2. Import the repository in Vercel.
3. Add `GEMINI_API_KEY` in Project Settings → Environment Variables.
4. Optionally set `GEMINI_MODEL` to a model available to your Google AI Studio API key. The example default is `gemini-2.5-flash`; update it if your account reports that model is unavailable.
5. Deploy. Vercel serves the static site and `api/chat.js` serverless endpoint.

## Included
- Responsive desktop/mobile UI
- Installable PWA app shell
- English/Tamil/Hindi text chat
- Browser speech recognition where supported
- Browser speech synthesis for spoken replies
- Response language preference\n- Language tutor mode for English, Tamil and Hindi (`/learn`)\n- Casual friend mode (`/friend`) and standard mode (`/normal`)\n- Stop-speaking control for speech output\n- Chat-only scrolling area with fixed composer and header
- Recent chats in this browser's localStorage
- Server-side API key handling

## Notes
- The Gemini free tier is subject to quotas, region, model availability and policy changes. Check https://ai.google.dev/gemini-api/docs/pricing
- Voice support varies by browser/device and may require microphone permission and internet access.
- Recent chats are stored locally on this device/browser, not synced to a cloud account.
- The offline cache covers the app shell only. AI replies need internet.
- Before sharing publicly, add authentication, rate limiting and a privacy review.
- Never put your API key in frontend code or commit `.env`.
