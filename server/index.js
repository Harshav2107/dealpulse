import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { ACCOUNTS, OBJECTION_CHIPS, SIMULATED_CALLS } from './src/seed.js';
import { retain, recall, reflect, listMemories, resetBank, clearAllBanks, hindsightMode } from './src/hindsight.js';
import { generatePrep, generateRoleplayOpener, generateRoleplayTurn, llmMode } from './src/llm.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const accountById = (id) => ACCOUNTS.find((a) => a.id === id);
const publicAccount = ({ memories, pastWins, bank_id, ...rest }) => rest; // don't leak seed internals

// Seed demo memory for every account on boot (mock mode) — live mode seeds too,
// so judges see a working "After Memory" vs "Before" contrast immediately.
function seedAll() {
  for (const a of ACCOUNTS) {
    const combined = [...a.memories];
    for (const w of a.pastWins || []) combined.push(`WIN: ${w.approach} — Outcome: ${w.outcome}`);
    resetBank(a.bank_id, combined);
    // tag wins so reflect/recall can surface them
    const list = listMemories(a.bank_id);
    a.pastWins?.forEach((w) => {
      const entry = list.find((m) => m.text.includes(w.approach));
      if (entry) entry.metadata = { ...entry.metadata, outcome: 'win' };
    });
  }
}
seedAll();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'dealpulse-server',
    hindsight: hindsightMode,
    llm: llmMode,
    models: { llm: process.env.LLM_MODEL || 'openai/gpt-oss-120b (demo default)' },
  });
});

app.get('/api/accounts', (_req, res) => {
  res.json({ accounts: ACCOUNTS.map(publicAccount), chips: OBJECTION_CHIPS });
});

app.get('/api/accounts/:id/memories', async (req, res) => {
  const account = accountById(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  const memories = listMemories(account.bank_id);
  res.json({ mode: hindsightMode, bank_id: account.bank_id, count: memories.length, memories });
});

// Step 2 — generate brief + reply + follow-up.
// Body: { accountId, objection, useMemory (Before/After toggle) }
app.post('/api/prep', async (req, res) => {
  try {
    const { accountId, objection, useMemory = true } = req.body || {};
    const account = accountById(accountId || ACCOUNTS[0].id);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    const cleanObjection = String(objection || '').trim() || account.objections[0];

    // retain the objection first — every pushback becomes learnable history
    await retain(account.bank_id, `Buyer objection: ${cleanObjection}`, {
      context: 'Buyer objection raised on call',
      metadata: { type: 'objection', account: account.name },
    });

    let memories = [];
    let reflection = '';
    if (useMemory) {
      const recalled = await recall(account.bank_id, `${account.name} ${cleanObjection} stakeholders pricing contract competitor`);
      memories = recalled.results;
      const reflected = await reflect(
        account.bank_id,
        `What approaches have worked with ${account.name} before, and what should the rep say to "${cleanObjection}"?`,
        { context: `Preparing for a call with ${account.name}` },
      );
      reflection = reflected.text;
    }

    const prep = await generatePrep({ account, objection: cleanObjection, memories, useMemory, reflection });
    res.json({ account: publicAccount(account), objection: cleanObjection, useMemory, ...prep, memories, reflection });
  } catch (err) {
    console.error('[prep]', err);
    res.status(500).json({ error: 'Could not generate prep. Please try again.' });
  }
});

// Step 3 — log what happened so the agent visibly learns (retain).
app.post('/api/outcome', async (req, res) => {
  try {
    const { accountId, outcome, note, editedReply } = req.body || {};
    const account = accountById(accountId);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    const label = outcome === 'win' ? 'WIN' : outcome === 'partial' ? 'PARTIAL WIN' : 'LOST / NEEDS WORK';
    const saved = await retain(
      account.bank_id,
      `${label}: ${note || 'Rep logged a call outcome.'}${editedReply ? ` Final reply used: "${editedReply.slice(0, 300)}"` : ''}`,
      { context: 'Call outcome logged by rep', metadata: { type: 'outcome', outcome, account: account.name } },
    );
    const reflected = await reflect(account.bank_id, `What has the rep learned about selling to ${account.name}? What approach works best?`);
    res.json({ ok: true, mode: saved.mode, saved: saved.items, reflection: reflected.text, count: listMemories(account.bank_id).length });
  } catch (err) {
    console.error('[outcome]', err);
    res.status(500).json({ error: 'Could not save outcome.' });
  }
});

// "This worked — save to memory" for an edited reply.
app.post('/api/save-reply', async (req, res) => {
  const { accountId, reply } = req.body || {};
  const account = accountById(accountId);
  if (!account || !reply) return res.status(400).json({ error: 'accountId and reply are required' });
  const saved = await retain(account.bank_id, `Rep-approved reply that worked: "${String(reply).slice(0, 600)}"`, {
    context: 'Rep edit saved as a winning approach',
    metadata: { type: 'win', outcome: 'win' },
  });
  res.json({ ok: true, mode: saved.mode, saved: saved.items, count: listMemories(account.bank_id).length });
});

// "Simulate 5 Past Calls" — fast-forwards the learning curve for a live demo:
// retains 5 realistic past-call outcomes for the account, then reflects over them.
// ---- Role-play simulator: AI buyer persona (from reflect) + coaching ----
app.post('/api/roleplay/start', async (req, res) => {
  try {
    const { accountId } = req.body || {};
    const account = accountById(accountId || ACCOUNTS[0].id);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    const reflected = await reflect(
      account.bank_id,
      `Describe the main buyer at ${account.name}: their role, negotiation style, top concerns, and what approaches persuade them. Be specific and concise.`,
      { context: `Role-play practice for a call with ${account.name}` },
    );
    const { opener, mode } = await generateRoleplayOpener({ account, persona: reflected.text });
    res.json({ ok: true, persona: reflected.text, opener, mode, account: publicAccount(account) });
  } catch (err) {
    console.error('[roleplay/start]', err);
    res.status(500).json({ error: 'Could not start role-play.' });
  }
});

app.post('/api/roleplay/turn', async (req, res) => {
  try {
    const { accountId, persona, history } = req.body || {};
    const account = accountById(accountId || ACCOUNTS[0].id);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    if (!Array.isArray(history) || history.length === 0) return res.status(400).json({ error: 'history is required' });
    const result = await generateRoleplayTurn({ account, persona: persona || '', history });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[roleplay/turn]', err);
    res.status(500).json({ error: 'Role-play turn failed.' });
  }
});

app.post('/api/roleplay/save-lesson', async (req, res) => {
  try {
    const { accountId, lesson, stars } = req.body || {};
    const account = accountById(accountId);
    if (!account || !lesson) return res.status(400).json({ error: 'accountId and lesson are required' });
    const saved = await retain(account.bank_id, `Role-play coaching lesson: ${String(lesson).slice(0, 400)} (practice score ${stars ?? '?'}/5)`, {
      context: 'Role-play practice debrief — coaching lesson retained',
      metadata: { type: 'roleplay-lesson', outcome: Number(stars) >= 4 ? 'win' : 'partial', account: account.name },
    });
    const reflected = await reflect(account.bank_id, `What is the coaching insight for selling to ${account.name} from recent practice and calls?`);
    res.json({ ok: true, mode: saved.mode, reflection: reflected.text, count: listMemories(account.bank_id).length });
  } catch (err) {
    console.error('[roleplay/save-lesson]', err);
    res.status(500).json({ error: 'Could not save lesson.' });
  }
});

app.post('/api/simulate', async (req, res) => {
  try {
    const { accountId } = req.body || {};
    const account = accountById(accountId || ACCOUNTS[0].id);
    if (!account) return res.status(404).json({ error: 'Account not found' });
    const first = account.stakeholders?.[0]?.name?.split(' ')[0] || 'The champion';
    const saved = [];
    for (const call of SIMULATED_CALLS) {
      const note = call.note.replaceAll('{first}', first).replaceAll('{account}', account.name);
      const label = call.outcome === 'win' ? 'WIN' : call.outcome === 'partial' ? 'PARTIAL WIN' : 'LOST / NEEDS WORK';
      const result = await retain(account.bank_id, `${label} (simulated past call): ${note}`, {
        context: 'Simulated past call — learning demonstration',
        metadata: { type: 'simulation', outcome: call.outcome, simulated: true, account: account.name },
      });
      saved.push(result.items?.[0] || { content: note });
    }
    const reflected = await reflect(account.bank_id, `What has the rep learned about selling to ${account.name}? Which approaches work best with this buyer?`);
    res.json({ ok: true, simulated: SIMULATED_CALLS.length, mode: hindsightMode, saved, reflection: reflected.text, count: listMemories(account.bank_id).length });
  } catch (err) {
    console.error('[simulate]', err);
    res.status(500).json({ error: 'Could not simulate past calls.' });
  }
});

// One-click demo reset.
app.post('/api/reset-demo', (_req, res) => {
  clearAllBanks();
  seedAll();
  res.json({ ok: true, message: 'Demo reset to seeded accounts.', counts: Object.fromEntries(ACCOUNTS.map((a) => [a.id, listMemories(a.bank_id).length])) });
});

const PORT = process.env.PORT || 4000;

// Export the app so it can also run as a serverless function (e.g. Vercel `api/index.js`).
// Only listen when run directly (`node index.js`), not when imported.
export default app;
const isMainModule = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, '/')}`).href;
if (isMainModule || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\nDealPulse server → http://localhost:${PORT}`);
    console.log(`  Hindsight memory : ${hindsightMode === 'live' ? 'LIVE (cloud API)' : 'DEMO (in-memory mock — set HINDSIGHT_API_KEY for live)'}`);
    console.log(`  LLM              : ${llmMode === 'live' ? `LIVE (${process.env.LLM_MODEL || 'default model'})` : 'DEMO (built-in replies — set OPENAI_API_KEY for live)'}\n`);
  });
}
