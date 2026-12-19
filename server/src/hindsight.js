// Hindsight memory wrapper — the heart of DealPulse's learning loop.
//
// retain  = save what happened (call notes, objections, outcomes, rep edits)
// recall  = pull back relevant past context for this account (bank_id scoped)
// reflect = reason over everything remembered ("what works with this buyer?")
//
// When HINDSIGHT_API_KEY is set we call the real Hindsight Cloud API:
//   POST /v1/default/banks/:bank_id/memories          (retain)
//   POST /v1/default/banks/:bank_id/memories/recall   (recall)
//   POST /v1/default/banks/:bank_id/reflect           (reflect)
// Docs: https://docs.hindsight.ai/api-reference/hindsight-cloud-api
//
// With no key we fall back to an in-memory mock store with the SAME shape,
// so the app (and the Before vs After demo) works instantly with zero setup.
// Every result carries `mode: 'live' | 'demo'` so the UI can show it honestly.

import { v4 as uuidv4 } from 'uuid';

const API_KEY = process.env.HINDSIGHT_API_KEY?.trim();
const BASE = (process.env.HINDSIGHT_API_BASE || 'https://api.hindsight.vectorize.io').replace(/\/$/, '');
export const hindsightMode = API_KEY ? 'live' : 'demo';

// --- Mock store: bank_id -> [{id, text, context, metadata, created_at}] ---
const mockStore = new Map();

function mockList(bankId) {
  if (!mockStore.has(bankId)) mockStore.set(bankId, []);
  return mockStore.get(bankId);
}

async function liveFetch(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Hindsight ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

function bankPath(bankId, suffix = '') {
  return `/v1/default/banks/${encodeURIComponent(bankId)}${suffix}`;
}

// ---------- retain ----------
export async function retain(bankId, content, { context = 'DealPulse call note', metadata = {} } = {}) {
  const text = String(content).trim();
  if (!text) return { mode: hindsightMode, items: [] };
  // Hindsight metadata values must be strings (booleans/numbers cause HTTP 422) — coerce defensively.
  const cleanMeta = Object.fromEntries(Object.entries(metadata || {}).map(([k, v]) => [k, String(v)]));

  if (hindsightMode === 'live') {
    try {
      const data = await liveFetch(bankPath(bankId, '/memories'), {
        items: [{ content: text, context, metadata: cleanMeta, document_id: `dealpulse-${uuidv4()}` }],
        async: false,
      });
      return { mode: 'live', items: data.items || [{ content: text }], raw: data };
    } catch (err) {
      console.warn('[hindsight] retain failed, falling back to demo store:', err.message);
    }
  }

  const item = { id: `mem_${uuidv4().slice(0, 8)}`, text, context, metadata: cleanMeta, created_at: new Date().toISOString() };
  mockList(bankId).push(item);
  return { mode: 'demo', items: [item] };
}

// ---------- recall ----------
function mockRecall(bankId, query, limit = 6) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  const scored = mockList(bankId).map((m) => {
    const hay = `${m.text} ${m.context}`.toLowerCase();
    const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
    return { ...m, score: score + (m.metadata?.outcome === 'win' ? 0.5 : 0) };
  });
  return scored.filter((m) => m.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

export async function recall(bankId, query, { limit = 6 } = {}) {
  if (hindsightMode === 'live') {
    try {
      const data = await liveFetch(bankPath(bankId, '/memories/recall'), {
        query,
        budget: 'mid',
        max_tokens: 2048,
      });
      const results = (data.results || []).map((r) => ({
        id: r.id || uuidv4(),
        text: r.text || r.content || '',
        type: r.type || 'world',
      }));
      if (results.length) return { mode: 'live', results, raw: data };
    } catch (err) {
      console.warn('[hindsight] recall failed, falling back to demo store:', err.message);
    }
  }
  return { mode: 'demo', results: mockRecall(bankId, query, limit) };
}

// ---------- reflect ----------
export async function reflect(bankId, query, { context } = {}) {
  if (hindsightMode === 'live') {
    try {
      const data = await liveFetch(bankPath(bankId, '/reflect'), {
        query,
        budget: 'mid',
        context,
        include_facts: true,
      });
      if (data.text) {
        return {
          mode: 'live',
          text: data.text,
          based_on: data.based_on || data.facts || [],
          raw: data,
        };
      }
    } catch (err) {
      console.warn('[hindsight] reflect failed, falling back to demo reasoning:', err.message);
    }
  }

  // Demo reflect: distil the remembered wins into a short, plain-English insight.
  const all = mockList(bankId);
  const wins = all.filter((m) => m.metadata?.outcome === 'win');
  const objections = all.filter((m) => m.context?.includes('objection'));
  const text =
    all.length === 0
      ? 'No saved history for this account yet. Log a call outcome (Step 3) and I will start learning what works here.'
      : `From ${all.length} saved memor${all.length === 1 ? 'y' : 'ies'} for this account: ` +
        (wins.length
          ? `${wins.length} approach${wins.length > 1 ? 'es have' : ' has'} worked before — lead with those. `
          : 'No logged wins yet — keep replies short and concrete. ') +
        (objections.length
          ? `The buyer has raised objections like: "${objections[objections.length - 1].text.slice(0, 120)}${objections[objections.length - 1].text.length > 120 ? '…' : ''}". Acknowledge it directly instead of pitching past it.`
          : 'Anchor your reply in the stakeholder names and numbers already discussed with this buyer.');
  return { mode: 'demo', text, based_on: all.slice(-3).map((m) => m.id) };
}

// ---------- demo helpers ----------
export function listMemories(bankId) {
  return [...mockList(bankId)];
}

export function resetBank(bankId, seedMemories = []) {
  mockStore.set(
    bankId,
    seedMemories.map((text, i) => ({
      id: `seed_${bankId}_${i}`,
      text,
      context: 'Seeded account history',
      metadata: { seed: true },
      created_at: new Date().toISOString(),
    })),
  );
}

export function clearAllBanks() {
  mockStore.clear();
}
