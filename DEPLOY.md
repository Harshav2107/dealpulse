# 🚀 Deploy DealPulse (so everyone can use it)

Two free services: **backend on Render** (long-running Express + your Hindsight/Groq keys) and **frontend on Vercel** (static site pointing at the backend). ~10 minutes, no code changes.

## Step 1 — Backend on Render
1. Create a free account at https://render.com
2. **New → Web Service** → connect this GitHub repo → set:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
   (Or use the included `render.yaml` Blueprint — same result.)
3. In **Environment**, add:
   | Key | Value |
   |---|---|
   | `HINDSIGHT_API_KEY` | your `hsk_...` key |
   | `OPENAI_API_KEY` | your Groq `gsk_...` key |
   | `OPENAI_API_BASE` | `https://api.groq.com/openai/v1` |
   | `LLM_MODEL` | `openai/gpt-oss-120b` |
4. Deploy → copy your URL, e.g. `https://dealpulse-server.onrender.com`
   - Verify: open `<url>/api/health` → should show `"hindsight":"live","llm":"live"`
   - ⚠️ Free tier sleeps when idle — first visit after a nap takes ~30s to wake. That's fine for judges.

## Step 2 — Frontend on Vercel
1. Create a free account at https://vercel.com (sign in with GitHub)
2. **Add New → Project** → import this repo → set:
   - **Root Directory:** `client`
   - **Framework:** Vite (auto-detected; `client/vercel.json` included)
3. **Environment variable** (Production): `VITE_API_BASE` = your Render URL from Step 1 (no trailing slash)
4. Deploy → you get `https://dealpulse-xxx.vercel.app` — **share this link with everyone.**

## Step 3 — Smoke test the public link
1. Open the Vercel URL → pills should read **Live (Hindsight)** + **Live AI**
2. Run the 2-minute demo: Northstar → Before 🧊 generate → After 🧠 generate → log a win in Step 3 → regenerate
3. If pills say *Demo mode*: check Render env vars + redeploy the backend, then redeploy the frontend (env is baked in at build time)

## Notes
- **Never** put real keys in git or in frontend env vars — keys live only in Render's Environment settings. `VITE_API_BASE` is public by design (it's just your backend URL).
- The backend is CORS-open and stateless per request except the demo mock store; real memory lives in Hindsight Cloud, so restarts/sleep cost nothing.
- Local dev still works exactly as in `README.md` (`npm run dev`).
- Optional single-project alternative: the server exports the Express `app` (`server/index.js`) so it can also run as a Vercel serverless function under `api/` — handy for a quick temporary share link, but Render+Vercel above is the durable setup for submission.
