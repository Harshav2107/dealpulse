// Instant objection classifier — runs locally in the browser as the rep types.
// No API call needed: pattern-match the pushback, then coach with a playbook.
const RULES = [
  {
    id: 'competitor',
    icon: '🥊',
    label: 'Competitor pushback',
    pattern: /competitor|fleetcore|routewise|other vendor|another vendor|cheaper alternative/i,
    tips: [
      'Don\'t fight on sticker price — reframe to total cost (onboarding, integrations, surprises the cheap quote excludes).',
      'Ask what the competitor quote leaves out, then offer a small pilot tied to a number they care about.',
    ],
  },
  {
    id: 'contract',
    icon: '📜',
    label: 'Contract / lock-in concern',
    pattern: /contract|lock-?in|12[ -]month|month-to-month|annual term|multi-year|long-term/i,
    tips: [
      'Shrink the commitment, not the vision: propose a short pilot with a clear exit clause and success milestones.',
      'Put the exit + renewal terms in writing in the follow-up email so procurement can forward it internally.',
    ],
  },
  {
    id: 'security',
    icon: '🔒',
    label: 'Security / compliance review',
    pattern: /security|soc\s?2|compliance|audit|data resid|sso|legal review|certification/i,
    tips: [
      'Send the security pack (SOC 2, SSO/SAML, DPA) *before* they ask — and name the exact reviewer + a date.',
      'Offer a 15-minute security walkthrough; reviewers approve tools they\'ve actually seen.',
    ],
  },
  {
    id: 'price',
    icon: '💰',
    label: 'Price / budget pushback',
    pattern: /price|pricing|cheaper|expensive|discount|budget|too much|quote/i,
    tips: [
      'Anchor on the cost of doing nothing (overtime, empty miles, missed follow-ups) using their own numbers.',
      'If budget is frozen, sell the paid pilot for when it opens — with a dated next step, not a vague "keep in touch".',
    ],
  },
  {
    id: 'timing',
    icon: '⏱️',
    label: 'Timing / rollout concern',
    pattern: /rollout|roll out|how fast|how long|timeline|peak season|implementation|go-live|start date/i,
    tips: [
      'Give dated milestones (week 1/2/3) with owners — vague timelines kill deals, dated ones reassure.',
      'Start at one site/depot/team to prove value fast, then expand before their peak or deadline.',
    ],
  },
  {
    id: 'adoption',
    icon: '👥',
    label: 'Team adoption concern',
    pattern: /adopt|won'?t use|wont use|will not use|refused to use|another tool|another crm|add-on|addon|resistance|user experience/i,
    tips: [
      'Make the end users co-designers of the pilot, not bystanders — adoption fights are won in week 1.',
      'Lead with the one workflow it improves today, inside tools they already open every morning.',
    ],
  },
];

const GENERAL = {
  id: 'general',
  icon: '💬',
  label: 'General pushback',
  tips: [
    'Mirror their exact words back ("sounds like the risk is…") before answering — people listen harder after feeling heard.',
    'End with one small, concrete next step (15-min walkthrough, one-page pilot plan) instead of a big ask.',
  ],
};

/** Returns {id, icon, label, tips} for objection text, or null if too short to classify. */
export function classifyObjection(text) {
  if (!text || text.trim().length < 8) return null;
  const hit = RULES.find((r) => r.pattern.test(text));
  return hit ? { id: hit.id, icon: hit.icon, label: hit.label, tips: hit.tips } : { ...GENERAL };
}
