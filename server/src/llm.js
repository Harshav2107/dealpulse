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
