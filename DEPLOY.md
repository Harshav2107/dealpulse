# 🚀 Deploy DealPulse on Render (frontend + backend, free)

Everything runs on **Render** via the included Blueprint (`render.yaml`): backend web service + frontend static site. ~10 minutes, one deploy.

## Step 0 — Push the code to GitHub (Render deploys from a repo)
1. Go to https://github.com/new → repository name **`dealpulse`**, Public → **Create repository** (do *not* add a README — this repo already has history).
2. In PowerShell, in the `dealpulse` folder, run (replace `<username>`):
   ```powershell
   git remote add origin https://github.com/<username>/dealpulse.git
   git push -u origin master
   ```
   (Your local `.env` with real keys is git-ignored and will **not** be uploaded — verified.)

## Step 1 — Create both services from the Blueprint
1. Create a free account at https://render.com (sign in with GitHub)
2. **New → Blueprint** → connect the `dealpulse` repo → Render reads `render.yaml` and creates **both**:
   - `dealpulse-server` (backend, `server/`)
   - `dealpulse-web` (frontend static site, `client/`)
3. When prompted, paste the two secret keys (stored only in Render, never in git):
   | Key | Value |
   |---|---|
   | `HINDSIGHT_API_KEY` | your `hsk_...` key |
   | `OPENAI_API_KEY` | your Groq `gsk_...` key |
4. Apply → both services build and deploy automatically.

## Step 2 — Share the frontend link
- Frontend URL: the `dealpulse-web` service URL, e.g. `https://dealpulse-web.onrender.com` — **this is the link to share with everyone/judges.**
- The frontend automatically calls the backend (`VITE_API_BASE` is wired to the backend service URL in the Blueprint).

## Step 3 — Smoke test
1. Open the frontend URL → pills should read **Live (Hindsight)** + **Live AI**
2. Verify backend directly: `https://dealpulse-server.onrender.com/api/health` → `"hindsight":"live","llm":"live"`
3. Run the 2-minute demo from `README.md` (Before 🧊 → After 🧠 → log a win → regenerate)

## Notes
- ⚠️ Render **free tier sleeps** when idle: first visit after a nap takes ~30–60s to wake the backend, then it's fast. Normal for hackathon demos.
- If the frontend shows *Demo mode* pills: check the backend service env vars are set (Step 1), then redeploy **both** services (frontend env is baked in at build time; manual fallback: set `VITE_API_BASE=https://dealpulse-server.onrender.com` on `dealpulse-web` and redeploy it).
- Push new commits to GitHub and Render auto-deploys both services.
- Local dev unchanged: `npm run dev` in the repo root.
