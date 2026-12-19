#!/usr/bin/env node
// DealPulse smoke / health check — no dependencies (Node 18+ built-in fetch).
//
// Usage:
//   npm run smoke
//   node scripts/smoke-check.mjs --base=http://localhost:4000
//   node scripts/smoke-check.mjs --base=https://dealpulse-server.onrender.com --frontend=https://dealpulse-web-tyh4.onrender.com
//   node scripts/smoke-check.mjs --simulate        (also exercises POST /api/simulate; writes 5 memories)
// Env alternatives: SMOKE_BASE_URL, SMOKE_FRONTEND_URL
//
// Exit code 0 = all checks passed, 1 = at least one failure.

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const BASE = (args.base || process.env.SMOKE_BASE_URL || 'http://localhost:4000').replace(/\/$/, '');
const FRONTEND = args.frontend || process.env.SMOKE_FRONTEND_URL || null;
const DO_SIMULATE = Boolean(args.simulate);

let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? '✓ PASS' : '✗ FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  ok ? passed++ : failed++;
  return ok;
}

async function getJson(path, timeoutMs = 30000) {
  const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
async function postJson(path, body, timeoutMs = 90000) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

console.log(`DealPulse smoke check → backend: ${BASE}${FRONTEND ? ` · frontend: ${FRONTEND}` : ''}\n`);

// 1) Health + mode reporting
try {
  const { status, data } = await getJson('/api/health');
  check('GET /api/health', status === 200 && data.ok === true, `hindsight=${data.hindsight} llm=${data.llm}`);
} catch (err) {
  check('GET /api/health', false, err.message);
}

// 2) Accounts + seed data
let firstAccountId = 'northstar-logistics';
try {
  const { status, data } = await getJson('/api/accounts');
  const names = (data.accounts || []).map((a) => a.name);
  firstAccountId = data.accounts?.[0]?.id || firstAccountId;
  check(
    'GET /api/accounts (4 seed accounts)',
    status === 200 && names.length === 4 && names.includes('Northstar Logistics'),
    names.join(', '),
  );
} catch (err) {
  check('GET /api/accounts', false, err.message);
}

// 3) Cold-start prep (Before Memory)
try {
  const { status, data } = await postJson('/api/prep', {
    accountId: firstAccountId,
    objection: 'A 12-month contract lock-in feels risky — can we start smaller?',
    useMemory: false,
  });
  check(
    'POST /api/prep (cold start)',
    status === 200 && Boolean(data.brief && data.reply && data.followUp),
    `mode=${data.mode}`,
  );
} catch (err) {
  check('POST /api/prep (cold start)', false, err.message);
}

// 4) Memory-on prep (After Memory: recall + reflect)
try {
  const { status, data } = await postJson('/api/prep', {
    accountId: firstAccountId,
    objection: 'Competitor FleetCore is 20% cheaper on paper.',
    useMemory: true,
  });
  check(
    'POST /api/prep (with memory)',
    status === 200 && Boolean(data.brief && data.reply) && typeof data.reflection === 'string',
    `memoryUsed=${data.memoryUsed} reflection=${data.reflection ? 'present' : 'missing'}`,
  );
} catch (err) {
  check('POST /api/prep (with memory)', false, err.message);
}

// 5) Memories endpoint (panel data)
try {
  const { status, data } = await getJson(`/api/accounts/${firstAccountId}/memories`);
  check('GET memories', status === 200 && Array.isArray(data.memories), `count=${data.count} bank=${data.bank_id}`);
} catch (err) {
  check('GET memories', false, err.message);
}

// 6) Optional: Simulate 5 Past Calls learning loop
if (DO_SIMULATE) {
  try {
    const before = await getJson(`/api/accounts/${firstAccountId}/memories`);
    const { status, data } = await postJson('/api/simulate', { accountId: firstAccountId }, 120000);
    check(
      'POST /api/simulate (5 past calls)',
      status === 200 && data.ok === true && data.simulated === 5,
      `count ${before.data.count} → ${data.count} · reflection=${data.reflection ? 'present' : 'missing'}`,
    );
  } catch (err) {
    check('POST /api/simulate', false, err.message);
  }
}

// 6b) Role-play simulator: persona start + one scored turn
try {
  const start = await postJson('/api/roleplay/start', { accountId: firstAccountId });
  const turnOk = start.status === 200 && Boolean(start.data.opener);
  let turnDetail = 'start failed';
  if (turnOk) {
    const turn = await postJson('/api/roleplay/turn', {
      accountId: firstAccountId,
      persona: start.data.persona || '',
      history: [
        { role: 'assistant', content: start.data.opener },
        { role: 'user', content: 'Let\'s start with a 90-day pilot tied to measurable savings, with a clear exit clause.' },
      ],
    });
    turnDetail = `stars=${turn.data.stars} buyerReply=${turn.data.buyerReply ? 'present' : 'missing'}`;
    check('POST /api/roleplay/start + turn', turn.status === 200 && Boolean(turn.data.buyerReply) && turn.data.stars >= 1 && turn.data.stars <= 5, turnDetail);
  } else {
    check('POST /api/roleplay/start + turn', false, turnDetail);
  }
} catch (err) {
  check('POST /api/roleplay/start + turn', false, err.message);
}

// 7) Optional: frontend serves the DealPulse app
if (FRONTEND) {
  try {
    const res = await fetch(FRONTEND, { signal: AbortSignal.timeout(30000) });
    const html = await res.text();
    check('GET frontend', res.status === 200 && html.includes('DealPulse'), `HTTP ${res.status}`);
  } catch (err) {
    check('GET frontend', false, err.message);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
