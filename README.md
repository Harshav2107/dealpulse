# ⚡ DealPulse — Deal Intelligence & Objection Coach Agent

**Pick a deal → handle the pushback → watch the coach learn.** DealPulse turns every B2B sales call into durable memory: it saves what buyers say, what worked, and what didn't (Hindsight `retain`), pulls the right history back before the next call (`recall`), and reasons over it to coach the rep (`reflect`). The result: a call brief, an objection reply, and a follow-up email that get more personal — and more effective — with every logged outcome.

Built for the **Hindsight Memory Hackathon** (Vectorize). Judging alignment: Memory 25% · Innovation 30% · Technical 20% · UX 15% · Impact 10%.

> 🌐 **Live demo:** https://dealpulse-web-tyh4.onrender.com · Backend health: https://dealpulse-server.onrender.com/api/health
> The header badge always shows **🟢 LIVE MODE** (Hindsight + AI connected) or **🟡 DEMO MOCK MODE** (built-in fallback) — hover it for how to connect keys.

**✨ Judge highlights:** **🎬 Time-Travel Replay** (drag a slider call 0→5 and watch the reply morph generic→personal as each lesson layers in), **"Why this reply?" receipts** (the exact Hindsight memories recalled, vs cold-start), **objection-type detector + playbook** (Price/Contract/Security/Competitor/Timing/Adoption, live as you type), **📈 learning-curve chart** (win-rate bars that grow with every logged/simulated call), **▶ Simulate 5 Past Calls** (10-second learning fast-forward), **🥊 Same Objection × 4 Buyers** (one pushback answered personally by four account memories side-by-side), **🎭 AI Buyer Role-Play** (Hindsight-reflect persona spars live, coach scores each reply, lessons retained), an in-app **🏛️ System Design drawer** (architecture diagram + scaling/fallback rationale for technical judges), and the **Before 🧊 vs After 🧠 Memory** toggle.

---

## 🚀 Run it (from a fresh folder, ~2 minutes)

> **No API keys needed to start.** With no keys the app runs in demo/mock mode (in-memory memory + built-in replies). Add keys in `server/.env` and it automatically switches to live Hindsight + live LLM.

```bash
# 1. Install everything
npm install
npm --prefix client install
npm --prefix server install

# 2. (Optional) Turn on live memory + AI — see .env.example
cp server/.env.example server/.env
#    edit server/.env: HINDSIGHT_API_KEY=...  OPENAI_API_KEY=...

# 3. Run frontend + backend together
npm run dev
#    Frontend → http://localhost:5173
#    Backend  → http://localhost:4000  (GET /api/health shows live/demo mode)
```

**Smoke check (health + core endpoints, ~15s):**
```bash
npm run smoke                # local backend :4000
npm run smoke:live           # public Render backend + frontend URLs
node scripts/smoke-check.mjs --simulate   # also exercises "Simulate 5 Past Calls"
```

**First-launch demo script (30 seconds):**
1. Leave **Northstar Logistics** selected → tap **Generate my prep** (After Memory on).
2. Flip **Before vs After** to *Before Memory* → generate again → compare (generic vs personal).
3. In Step 3, log: *"Maya accepted the 90-day pilot"* → the Memory panel grows and the Reflection updates.
4. Demo shortcut: click **▶ Simulate 5 Past Calls** (Step 3) → 5 past-call outcomes are retained instantly and the learning curve jumps — then regenerate prep to feel the difference.
5. Click **↺ Reset Demo** to restore the seeded state for judges.

### Go live — Hindsight Cloud ($50 free for hackathon teams)
1. Register at **https://ui.hindsight.vectorize.io**
2. In **Billing**, apply promo code **`MEMHACK1218`** → $50 free credits.
3. Create an API key (`hsk_…`) and put it in `server/.env` as `HINDSIGHT_API_KEY`.
4. Optionally add a Groq key (https://groq.com) as `OPENAI_API_KEY` with `LLM_MODEL=openai/gpt-oss-120b` (or `qwen/qwen3-32b`). OpenAI keys also work — just omit `OPENAI_API_BASE`.

---

## 🧠 How Hindsight memory powers the learning loop

| Hindsight op | Plain English | Where in DealPulse |
|---|---|---|
| **`retain`** | *Save what happened* | Every buyer objection (Step 2), every rep-approved reply edit ("This worked — save to memory"), and every logged call outcome (Step 3) is stored per account. |
| **`recall`** | *Remember what's relevant* | Before generating prep (After Memory mode), the server recalls memories for that account's `bank_id` matching the objection, stakeholders, pricing and competitor context. |
| **`reflect`** | *Learn what works* | `reflect` reasons over the whole bank — "what approaches worked with this buyer?" — producing the insight shown under Step 3 and feeding the reply. |

**Account scoping:** each sample account has its own memory bank (`dealpulse-northstar-logistics`, `dealpulse-vanguard-freight`, …), so Northstar's history never leaks into Vanguard's prep. In live mode these map 1:1 to real Hindsight banks at `POST /v1/default/banks/:bank_id/...`.

**Before vs After toggle:** *Before* = cold start (no recall/reflect — generic-but-good reply). *After* = recall + reflect run first. Judges can flip it live to *see* memory create value. Seeded wins (e.g. Northstar's 90-day pilot) make the contrast visible immediately, even in demo mode.

**Graceful fallback:** if a live call fails (network, credits, model error), the server falls back to the in-memory store / built-in reply generator and labels the mode honestly in the UI (`demo` / `demo-fallback`). The app never shows a raw error wall.

### Live endpoints used (Hindsight Cloud API)
- Retain: `POST /v1/default/banks/:bank_id/memories` — `{ items: [{ content, context, metadata, document_id }] }`
- Recall: `POST /v1/default/banks/:bank_id/memories/recall` — `{ query, budget, max_tokens }`
- Reflect: `POST /v1/default/banks/:bank_id/reflect` — `{ query, budget, context, include_facts }`
- Auth: `Authorization: Bearer hsk_…` · Base: `https://api.hindsight.vectorize.io` (override with `HINDSIGHT_API_BASE` for self-hosted Hindsight).
- Docs: https://docs.hindsight.ai/api-reference/hindsight-cloud-api · Open source: https://github.com/vectorize-io/hindsight

---

## 🖥️ Band AI desktop & OpenClaw workflow

- **Band AI desktop (https://www.band.ai):** run DealPulse alongside Band AI during a live call — Band transcribes/notes the conversation; paste the key objection + outcome into DealPulse Step 1/3. DealPulse's prep (brief + reply) goes back into your call notes, and the logged outcome is retained to memory. Tip for the demo video: screen-share Band on the left, DealPulse on the right.
- **OpenClaw + Hindsight plugin (https://hindsight.vectorize.io/sdks/integrations/openclaw):** OpenClaw can use the same Hindsight bank as its long-term memory provider, so a rep's assistant in OpenClaw recalls the same account history DealPulse retained. Point both at the same `bank_id` (e.g. `dealpulse-northstar-logistics`) and the same Cloud API key/base to share one memory across tools. (Integration is optional for the hackathon demo — DealPulse works standalone via REST.)

---

## 📁 Project structure

```
dealpulse/
├── client/                  React + Vite frontend (port 5173)
│   └── src/
│       ├── App.jsx          3-step guided flow + memory panel
│       ├── api/client.js    typed fetch wrapper (/api/*, proxied by Vite)
│       ├── data/seed.js     instant fallback seed (UI works offline-first)
│       └── components/      AccountPicker, ObjectionInput, PrepCard,
│                            OutcomeLogger, MemoryPanel, BeforeAfterToggle
├── server/                  Express API (port 4000)
│   ├── index.js             /api/accounts, /api/prep, /api/outcome, /api/reset-demo
│   └── src/
│       ├── hindsight.js     retain/recall/reflect wrapper + mock store
│       ├── llm.js           OpenAI-compatible/Groq generation + mock fallback
│       └── seed.js          Northstar, Vanguard, Kestrel, Redwood (+ wins)
├── scripts/smoke-check.mjs  health/core-endpoint smoke test (npm run smoke)
├── .env.example             setup + MEMHACK1218 promo instructions
├── README.md                you are here
└── CONTENT_DRAFTS.md        article / social / 60s video starters
```

**Seed accounts:** Northstar Logistics (Maya Chen, James Okafor, Priya Nair), Vanguard Freight (Derek Lawson, Sara Whitfield, Tom Ruiz), Kestrel Supply (Elena Brooks, Marcus Hale), Redwood Cold Chain (Hannah Kim, Omar Haddad) — each with believable objections (12-month lock-in, security review, competitor pricing, rollout time) and past deal outcomes the coach learns from.

---

## ✅ Submission checklist

- [ ] **GitHub repo** — push this folder publicly; confirm `README.md` + `.env.example` (no real keys committed — `.env` is git-ignored).
- [ ] **Live demo URL** — deploy `client/` (Vercel/Netlify) + `server/` (Render/Railway/Fly), set `VITE_API_BASE` on the client, and verify `/api/health` shows `hindsight: live`.
- [ ] **Demo video (60s)** — use the script in `CONTENT_DRAFTS.md`; show Before→After toggle flip + a logged outcome changing the reflection.
- [ ] **Hindsight memory explanation** — the retain→recall→reflect table above + the on-screen Memory panel ("View Memory Details" drawer shows bank_id/records). Keep the promo/hackathon details accurate.
- [ ] **Per team member** (per Hackathon Content Guide — confirm exact formats/deadlines in the guide):
  - [ ] Technical **article** (draft starter in `CONTENT_DRAFTS.md`)
  - [ ] **Social media** post (draft starter provided)
  - [ ] **Video** (60-second script provided)

## 🔧 Troubleshooting
- **Windows "Application Control policy has blocked this file" on `vite build/dev`:** some managed Windows machines (WDAC/AppLocker) block unsigned native binaries, which Rollup/esbuild ship as `.node`/`.exe` files — this is a machine policy, not an app bug. The backend (pure JS) runs anywhere; for the frontend, run on a standard machine/CI or deploy (`npm --prefix client run build` on Vercel/Netlify works unchanged), or temporarily allow the binaries per your IT policy.
- **Blank prep / connection error:** start the server (`npm --prefix server run dev`) — Vite proxies `/api` to port 4000. The UI still renders with fallback seed data.
- **"Demo mode" pill:** expected until `server/.env` contains keys; restart the server after editing.
- **Port busy:** change `PORT` in `server/.env` and the Vite proxy target in `client/vite.config.js`.
