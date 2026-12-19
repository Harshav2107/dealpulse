// Time-Travel Replay engine: builds the reply at each "memory level" (0-5 calls).
// Level 0 = the real cold-start prep reply; level 5 = the real full-memory prep reply.
// Levels 1-4 progressively layer in the lessons memory teaches, using this
// account's stakeholders — so judges can watch personalization happen step by step.

export const REPLAY_STAGES = [
  { title: 'Cold start', desc: 'No memory yet — a solid generic reply.' },
  { title: 'Remembers the people', desc: 'Knows who to talk to and what they own.' },
  { title: 'Remembers what worked', desc: 'Reuses the pilot / numbers-first approach that won before.' },
  { title: 'Remembers the pushback pattern', desc: 'Names the exact concern from past calls first.' },
  { title: 'Remembers the commercial terms', desc: 'Matches how this buyer actually buys (exit clause, milestones).' },
  { title: 'Full memory', desc: 'Every lesson applied — the real After-Memory reply.' },
];

function firstName(account) {
  return account?.stakeholders?.[0]?.name?.split(' ')[0] || 'your champion';
}

function lessonSentences(account) {
  const first = firstName(account);
  return [
    `Say it to ${first} directly — name their role and the number they are accountable for, not a generic pitch.`,
    `Lead with the approach that already worked here — a small, numbers-first pilot — instead of a feature tour.`,
    `Acknowledge the exact pushback pattern from past calls before proposing anything new.`,
    `Match how this buyer actually buys: modest first step, clear exit, and dated milestones procurement can forward.`,
  ];
}

/**
 * Build the reply text shown at a given memory level.
 * @param {{level:number, genericReply:string, fullReply:string, account:object}} input
 */
export function buildStagedReply({ level, genericReply, fullReply, account }) {
  const generic = (genericReply || '').trim();
  const full = (fullReply || '').trim();
  const lvl = Math.max(0, Math.min(5, Number(level) || 0));
  if (lvl === 0) return generic;
  if (lvl === 5) return full || generic;
  const lessons = lessonSentences(account).slice(0, lvl);
  return [generic, ...lessons].join(' ');
}
