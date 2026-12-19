// LLM prep generation — OpenAI-compatible (OpenAI or Groq) with a built-in
// mock generator so the app is fully clickable with zero API keys.
//
// configure via server/.env:
//   OPENAI_API_KEY=...            (Groq key or OpenAI key)
//   OPENAI_API_BASE=https://api.groq.com/openai/v1   (or omit for OpenAI)
//   LLM_MODEL=openai/gpt-oss-120b                  (or qwen/qwen3-32b, gpt-4o…)

import OpenAI from 'openai';

const apiKey = process.env.OPENAI_API_KEY?.trim();
// Normalize the common Groq base-URL typo: correct is .../openai/v1 (not /open/v1)
const baseURL = (process.env.OPENAI_API_BASE?.trim() || undefined)?.replace('api.groq.com/open/v1', 'api.groq.com/openai/v1');
const model = process.env.LLM_MODEL?.trim() || 'openai/gpt-oss-120b';
export const llmMode = apiKey ? 'live' : 'demo';

let client = null;
if (apiKey) {
  client = new OpenAI({
    apiKey,
    baseURL,
    maxRetries: 2, // safe retries built into the SDK
    timeout: 45000,
  });
}

const SYSTEM = `You are DealPulse, a B2B sales objection coach. You write short, human, credible prep — never hype, never invented facts.
Use ONLY the account facts and remembered context provided. If memory is empty, say what a generic good reply looks like and note it is a cold start.
Return JSON only, exactly this shape:
{"brief":"2-3 sentence call brief a rep can skim in 10 seconds","reply":"spoken reply to the objection, 3-5 sentences, plain English","followUp":"short follow-up email (subject line + 4-6 lines)"}`;

function mockPrep({ account, objection, memories, useMemory, reflection }) {
  const firstName = account.stakeholders?.[0]?.name?.split(' ')[0] || 'there';
  const win = memories.find((m) => m.metadata?.outcome === 'win') || account.pastWins?.[0];
  const memoryLine = useMemory && memories.length
    ? `You remember ${memories.length} thing(s) about ${account.name}${win ? ` — including that "${win.approach || win.text}" worked before` : ''}.`
    : 'Cold start: no saved history is being used, so this is a solid generic reply. Save a call outcome and it gets personal.';
  const cleanObjection = objection.trim().replace(/[.?!\s]+$/, '');
  const memoryTail = useMemory && win
    ? ` This is the same shape that worked with ${account.name} before: ${win.approach || win.text}.`
    : '';

  return {
    mode: 'demo',
    brief:
      `${account.name} (${account.industry}, ${account.dealSize}). Key people: ${account.stakeholders.map((s) => `${s.name} — ${s.role}`).join('; ')}. ` +
      `${account.summary} ${memoryLine}`,
    reply:
      `${firstName}, that's a fair concern — ${cleanObjection.charAt(0).toLowerCase()}${cleanObjection.slice(1)}. ` +
      `Here's what I'd propose: we start with a small, time-boxed pilot tied to the numbers we already discussed, with a clear exit if it doesn't deliver. ` +
      `You keep full visibility the whole way, and nothing is locked in before you've seen results yourselves.${memoryTail} ` +
      `If that works, I'll send a one-page plan with dates and owners today.`,
    followUp:
      `Subject: Quick recap — pilot plan for ${account.name}\n\n` +
      `Hi ${firstName},\nThanks for the candid feedback on the call. I've attached a short pilot plan: scope, dates, and the success measures we discussed.\n` +
      `No lock-in before the pilot proves itself. Happy to walk through it for 15 minutes this week.\n\nBest regards`,
    reflection: reflection || '',
    memoryUsed: useMemory ? memories.length : 0,
  };
}

async function livePrep({ account, objection, memories, useMemory, reflection }) {
  const context = [
    `Account: ${account.name} (${account.industry}), deal ${account.dealSize || ''}, stage ${account.stage || ''}.`,
    `Stakeholders: ${account.stakeholders.map((s) => `${s.name}, ${s.role}`).join('; ')}`,
    `Summary: ${account.summary}`,
    useMemory
      ? `Remembered context (use this — it is why memory-on replies are better):\n${memories.map((m) => `- ${m.text}`).join('\n') || '- (none found)'}${reflection ? `\nReflection insight: ${reflection}` : ''}`
      : 'Memory is OFF for this request (Before vs After demo: cold start). Do not pretend to know this account.',
    `Buyer objection to answer: "${objection}"`,
  ].join('\n');

  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: context },
  ];
  let completion;
  try {
    completion = await client.chat.completions.create({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages,
    });
  } catch (err) {
    // Some Groq/OpenAI-compatible models reject JSON mode — retry plain, parse leniently below.
    console.warn('[llm] JSON mode rejected, retrying without:', err.message);
    completion = await client.chat.completions.create({ model, temperature: 0.4, messages });
  }

  const rawText = completion.choices?.[0]?.message?.content || '{}';
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/);
    parsed = match ? JSON.parse(match[0]) : {};
  }

  // Response validation: never surface an incomplete generation — the caller's
  // fallback (built-in demo generator) handles this thrown error gracefully.
  if (!parsed.brief?.trim() || !parsed.reply?.trim() || !parsed.followUp?.trim()) {
    throw new Error('LLM response failed validation: missing brief/reply/followUp');
  }
  return {
    mode: 'live',
    brief: parsed.brief || '',
    reply: parsed.reply || '',
    followUp: parsed.followUp || '',
    reflection: reflection || '',
    memoryUsed: useMemory ? memories.length : 0,
  };
}

export async function generatePrep(input) {
  if (llmMode === 'live') {
    try {
      return await livePrep(input);
    } catch (err) {
      // Fallback handling: never surface a raw tool/function-calling error to the UI.
      console.warn('[llm] live generation failed, using demo generator:', err.message);
      return { ...mockPrep(input), mode: 'demo-fallback', note: 'Live model unavailable — showing built-in demo reply.' };
    }
  }
  return mockPrep(input);
}

// ---------- Role-play simulator (AI buyer + coach scoring) ----------

function parseJsonLoose(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = (text || '').match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : {};
  }
}

async function liveJson(messages) {
  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.5,
      response_format: { type: 'json_object' },
      messages,
    });
    return parseJsonLoose(completion.choices?.[0]?.message?.content || '{}');
  } catch (err) {
    console.warn('[llm] JSON mode rejected, retrying plain:', err.message);
    const completion = await client.chat.completions.create({ model, temperature: 0.5, messages });
    return parseJsonLoose(completion.choices?.[0]?.message?.content || '{}');
  }
}

function mockOpener({ account }) {
  const topObjection = (account.objections?.[0] || 'convince me this is worth changing').replace(/[.\s]+$/, '');
  return `Thanks for making time. I'll be honest upfront: ${topObjection.charAt(0).toLowerCase()}${topObjection.slice(1)}. Convince me this is different from the last vendor we tried.`;
}

// Heuristic coach scoring for demo mode: rewards replies that sound like the
// winning patterns DealPulse retains (personal, numbers-first, small pilot, exit).
function heuristicScore(text, account) {
  const t = String(text || '');
  const first = account.stakeholders?.[0]?.name?.split(' ')[0] || '';
  const checks = [
    { ok: t.length >= 120, good: 'Substantive reply — not a one-liner.', improve: 'Go deeper: bring a concrete number or example.' },
    { ok: first && t.toLowerCase().includes(first.toLowerCase()), good: `Personalized — addressed ${first} directly.`, improve: `Address ${first || 'your buyer'} by name and role.` },
    { ok: /pilot|trial|90-day|90 day|start small/i.test(t), good: 'Offered a low-risk way to start.', improve: 'Offer a small pilot instead of asking for a big commitment.' },
    { ok: /\d|%|savings|overtime|empty mile|roi|save/i.test(t), good: 'Numbers-first — credible with operators.', improve: 'Lead with a number (theirs, ideally) before features.' },
    { ok: /exit|milestone|no lock|short-term|quarterly|dates/i.test(t), good: 'De-risked the decision with an exit/milestones.', improve: 'Name the exit clause and dated milestones explicitly.' },
  ];
  const hits = checks.filter((c) => c.ok);
  const stars = Math.max(1, Math.min(5, 1 + hits.length));
  const missed = checks.find((c) => !c.ok);
  return {
    stars,
    good: hits[0]?.good || 'Polite and engaged — now add specifics.',
    improve: missed?.improve || 'Strong reply — tighten the close with one clear next step.',
  };
}

const MOCK_BUYER_FOLLOWUPS = [
  'That\'s a reasonable start, but procurement will ask why this isn\'t the cheaper option. What am I actually paying for?',
  'Maybe. But my team has heard pitches like this before and rollout still took forever. How is this different?',
  'Okay, you\'ve answered a lot. What would the first 90 days actually look like — concretely?',
];
const MOCK_BUYER_CLOSING =
  'Alright — send me the one-page version with dates and what success looks like. If the pilot hits those numbers, we\'ll talk expansion.';

function mockRoleplayTurn({ account, history }) {
  const userMsgs = (history || []).filter((m) => m.role === 'user');
  const lastRepText = userMsgs[userMsgs.length - 1]?.content || '';
  const score = heuristicScore(lastRepText, account);
  const round = Math.max(0, userMsgs.length - 1);
  const buyerReply = userMsgs.length >= 3 ? MOCK_BUYER_CLOSING : MOCK_BUYER_FOLLOWUPS[Math.min(round, MOCK_BUYER_FOLLOWUPS.length - 1)];
  return { mode: 'demo', buyerReply, ...score };
}

async function liveRoleplayTurn({ account, persona, history }) {
  const me = account.stakeholders?.[0] || { name: 'the buyer', role: 'decision-maker' };
  const parsed = await liveJson([
    {
      role: 'system',
      content:
        `You role-play ${me.name} (${me.role}) at ${account.name} in a sales practice session. Persona from memory: ${persona || 'a cautious B2B buyer'}\n` +
        'Stay in character as the buyer: respond to the rep\'s last message with ONE new concern, 2-4 sentences, first person, realistic.\n' +
        'Also coach: score the rep\'s LAST reply 1-5 stars (5 = personalized, numbers-first, low-risk next step). ' +
        'Winning patterns to reward: naming the buyer, concrete numbers, a small pilot, clear exit/milestones.\n' +
        'Return JSON only: {"buyerReply":"...","stars":3,"good":"one short praise","improve":"one short fix, actionable"}',
    },
    ...(history || []),
  ]);
  const buyerReply = (parsed.buyerReply || '').trim();
  if (!buyerReply) throw new Error('Role-play response failed validation: empty buyerReply');
  const stars = Math.max(1, Math.min(5, Math.round(Number(parsed.stars) || 3)));
  return {
    mode: 'live',
    buyerReply,
    stars,
    good: (parsed.good || '').trim() || 'Engaged reply.',
    improve: (parsed.improve || '').trim() || 'Add a number and a concrete next step.',
  };
}

export async function generateRoleplayOpener({ account, persona }) {
  if (llmMode === 'live') {
    try {
      const me = account.stakeholders?.[0] || { name: 'the buyer', role: 'decision-maker' };
      const parsed = await liveJson([
        {
          role: 'system',
          content:
            `Write a 2-3 sentence opening line, first person, as ${me.name} (${me.role}) at ${account.name} starting a sales call. ` +
            `Persona from memory: ${persona || 'cautious buyer'}. Open by raising their top concern: "${account.objections?.[0] || ''}". Skeptical but fair. Return JSON only: {"opener":"..."}`,
        },
      ]);
      const opener = (parsed.opener || '').trim();
      if (!opener) throw new Error('Opener failed validation: empty opener');
      return { mode: 'live', opener };
    } catch (err) {
      console.warn('[llm] role-play opener failed, using demo opener:', err.message);
      return { mode: 'demo-fallback', opener: mockOpener({ account }) };
    }
  }
  return { mode: 'demo', opener: mockOpener({ account }) };
}

export async function generateRoleplayTurn(input) {
  if (llmMode === 'live') {
    try {
      return await liveRoleplayTurn(input);
    } catch (err) {
      console.warn('[llm] role-play turn failed, using demo turn:', err.message);
      return { ...mockRoleplayTurn(input), mode: 'demo-fallback' };
    }
  }
  return mockRoleplayTurn(input);
}
