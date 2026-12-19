# ✍️ DealPulse — Content Drafts (customize before posting)

Starter drafts for the Hackathon Content Guide. Each team member: personalize, record/post, and link back to the repo + live demo.

---

## 1) Technical article starter — “Our agent forgets every buyer. Hindsight fixed that.”

**Hook:** Every AI sales coach demos beautifully on call #1 and knows nothing on call #2. Deals are won on history — who said what, which pilot structure survived procurement, which objection keeps resurfacing. We built DealPulse around one idea: *memory is the product.*

**The loop (explain simply, with a screenshot of the Memory panel):**
- **Retain** — "save what happened": buyer objections, rep-approved reply edits, and logged call outcomes, each scoped to an account bank (`bank_id`).
- **Recall** — before drafting a reply, pull back what's relevant for *this* buyer and *this* objection.
- **Reflect** — reason over the whole history: "what worked with Maya at Northstar before?" → the 90-day pilot with an exit clause, not another feature pitch.

**Demo moment:** the Before/After toggle. Cold start gives a good generic answer. After Memory cites the Columbus depot overtime number, Procurement's quarterly-billing preference, and the pilot that already worked. Same prompt, visibly smarter — that's memory earning its keep.

**Engineering notes:** REST-only Hindsight wrapper (`hindsight.js`) with live Cloud endpoints (`/memories`, `/memories/recall`, `/reflect`); in-memory mock with identical shapes so judges can run zero-config; LLM behind an OpenAI-compatible interface (Groq `openai/gpt-oss-120b` in our demo) with SDK retries + a built-in fallback generator so a model hiccup never reaches the user; Vite proxy for local dev.

**What's next:** Band AI desktop side-by-side in live calls (transcribe → prep → retain outcome), OpenClaw sharing the same bank, and CRM write-back. Links: repo · live demo · Hindsight docs.

---

## 2) Social media post starter

> 🧠⚡ We built **DealPulse** — an objection coach that *remembers*.
>
> Most AI sales tools forget your last call. DealPulse (powered by @Vectorize Hindsight memory) retains every objection + outcome, recalls what's relevant per account, and reflects on what actually worked — so reply #5 beats reply #1.
>
> Flip Before 🧊 vs After 🧠 and watch it go from generic → personal in one click. Demo 👇
>
> #BuildInPublic #AIAgents #Hindsight #Hackathon
> [live demo link] · [GitHub link]

*Alternate short version:* "Your buyers don't reset between calls. Why does your AI? DealPulse + Hindsight memory: retain → recall → reflect. 🧠⚡"

---

## 3) 60-second demo video script (timestamps)

| Time | Say / do | On screen |
|---|---|---|
| 0:00–0:08 | "Sales reps lose deals for one reason: they walk in cold." | Title card: DealPulse |
| 0:08–0:20 | "Pick Northstar Logistics. Maya's pushback: a 12-month lock-in feels risky." (tap account + chip) | Step 1 |
| 0:20–0:35 | "Hit generate with **Before Memory** — solid, generic." → generate | Generic reply |
| 0:35–0:48 | "Now flip to **After Memory**. It remembers Maya's depot overtime, James in Procurement, and the 90-day pilot that worked in March." → generate | Personal reply citing history |
| 0:48–0:58 | "Log the outcome — 'Maya accepted the pilot.' Memory updates, reflection learns. Next call starts smarter." | Step 3 + Memory panel grows |
| 0:58–1:00 | "DealPulse: retain, recall, reflect. Memory is the product." | End card + links |

**Recording tips:** 1080p, mouse slow, read the reply aloud once. Keep keys out of frame; show "Live (Hindsight)" pill if configured, otherwise say demo mode runs anywhere.

---

## 4) Submission links (fill in)

- GitHub repo: _TODO_
- Live demo: _TODO_
- Demo video: _TODO_
- Article: _TODO_
- Social post: _TODO_
