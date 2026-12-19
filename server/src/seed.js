// Realistic B2B seed accounts. bank_id scopes Hindsight memory per account.
export const ACCOUNTS = [
  {
    id: 'northstar-logistics',
    bank_id: 'dealpulse-northstar-logistics',
    name: 'Northstar Logistics',
    industry: 'Freight & Logistics',
    dealSize: '$84k / year',
    stage: 'Procurement review',
    stakeholders: [
      { name: 'Maya Chen', role: 'VP Operations' },
      { name: 'James Okafor', role: 'Head of Procurement' },
      { name: 'Priya Nair', role: 'IT Security Lead' },
    ],
    summary:
      'Regional freight network, 14 depots. Manual dispatch planning causes weekend overtime. Evaluating DealPulse to cut empty-mile costs.',
    objections: [
      'A 12-month contract lock-in feels risky — can we start smaller?',
      'Competitor FleetCore is 20% cheaper on paper.',
      'Security review will take 6 weeks before we can sign.',
      'Rollout across 14 depots sounds like a 6-month project.',
    ],
    memories: [
      'Maya Chen said weekend overtime at the Columbus depot cost $18k last quarter. Speed of value matters more than feature breadth.',
      'James Okafor (Procurement) prefers quarterly billing and a 90-day pilot exit clause. He approved budgets under $25k without CFO sign-off.',
      'Priya Nair requires SOC 2 Type II, SSO/SAML, and data residency in us-east-1 before any vendor contract.',
      'FleetCore quoted $67k/year but excludes onboarding and depot integrations. Northstar disliked their opaque pricing after a previous vendor surprise.',
      'A short 90-day pilot at the Columbus depot was offered in March and Maya called it "the sensible way to de-risk this".',
    ],
    pastWins: [
      { approach: 'Offer a paid 90-day single-depot pilot with a clear exit clause', outcome: 'Moved procurement from "maybe" to security review in 2 weeks' },
      { approach: 'Lead with Columbus overtime numbers, not generic ROI slides', outcome: 'Maya requested a depot-level savings breakdown for her CFO' },
    ],
  },
  {
    id: 'vanguard-freight',
    bank_id: 'dealpulse-vanguard-freight',
    name: 'Vanguard Freight',
    industry: 'LTL Freight',
    dealSize: '$120k / year',
    stage: 'Champion identified',
    stakeholders: [
      { name: 'Derek Lawson', role: 'Director of Network Planning' },
      { name: 'Sara Whitfield', role: 'CFO Delegate' },
      { name: 'Tom Ruiz', role: 'Dispatch Systems Manager' },
    ],
    summary:
      'National LTL carrier. Empty repositioning and manual load tendering are the top margin leaks. Derek is the internal champion.',
    objections: [
      'Your price is higher than RouteWise — justify the gap.',
      'We tried automation last year and dispatchers refused to use it.',
      'Integration with our TMS will take forever.',
      'Can we do a month-to-month deal instead of annual?',
    ],
    memories: [
      'Derek Lawson measured 11% empty miles on Midwest lanes. He wants lane-level proof before asking Sara Whitfield for budget.',
      'Sara will approve multi-year deals only with a price-lock and termination-for-convenience after month 12.',
      'Tom Ruiz owns dispatcher adoption. Past tool failed because dispatchers were not involved in the pilot design.',
      'RouteWise quoted $95k/year. Vanguard still prefers DealPulse support, but needs the premium tied to measurable savings.',
    ],
    pastWins: [
      { approach: 'Run the pilot with dispatchers as co-designers, not end users', outcome: 'Adoption risk flagged early; Tom Ruiz became a sponsor' },
      { approach: 'Tie pricing to a savings share-out on 3 lanes', outcome: 'Sara asked for a one-page business case instead of a full RFP' },
    ],
  },
  {
    id: 'kestrel-supply',
    bank_id: 'dealpulse-kestrel-supply',
    name: 'Kestrel Supply',
    industry: 'Industrial Supply Distribution',
    dealSize: '$52k / year',
    stage: 'Discovery',
    stakeholders: [
      { name: 'Elena Brooks', role: 'VP Sales' },
      { name: 'Marcus Hale', role: 'Operations Manager' },
    ],
    summary:
      'Distributor with 320 inside reps. Reps lose deals because follow-ups slip and objection handling is inconsistent.',
    objections: [
      'Our reps will not use another CRM add-on.',
      'We need proof this works for distributors, not just carriers.',
      'Budget is frozen until Q3.',
      'How fast can we see results? We cannot wait a quarter.',
    ],
    memories: [
      'Elena Brooks said missed follow-ups cost Kestrel an estimated 40 deals last year. She wants coaching inside the tools reps already use.',
      'Marcus Hale cares about rollout time: anything over 3 weeks will lose momentum with branch managers.',
      'Kestrel has no security team yet, so legal review is light but procurement wants a DPA and insurance certificate.',
    ],
    pastWins: [
      { approach: 'Show a 10-rep, 14-day pilot with weekly follow-up coaching scores', outcome: 'Elena agreed to a small paid pilot once budget opens in Q3' },
    ],
  },
  {
    id: 'redwood-cold-chain',
    bank_id: 'dealpulse-redwood-cold-chain',
    name: 'Redwood Cold Chain',
    industry: 'Cold Chain Logistics',
    dealSize: '$96k / year',
    stage: 'Technical validation',
    stakeholders: [
      { name: 'Hannah Kim', role: 'VP Supply Chain' },
      { name: 'Omar Haddad', role: 'QA & Compliance Lead' },
    ],
    summary:
      'Refrigerated transport for food distributors. Temperature excursions and audit readiness drive buying decisions.',
    objections: [
      'Compliance and audit trails are non-negotiable for us.',
      'Rollout time matters — peak season starts in 8 weeks.',
      'A 12-month lock-in during peak season is a hard no.',
      'Your competitor offers free implementation.',
    ],
    memories: [
      'Hannah Kim loses sleep over temperature excursions during handoffs. Audit evidence matters as much as savings.',
      'Omar Haddad needs tamper-evident logs and retention controls before signing anything.',
      'Redwood signed a competitor last year and churned after 4 months because implementation missed peak-season deadlines.',
    ],
    pastWins: [
      { approach: 'Promise a pre-peak-season rollout plan with dated milestones and an exit clause', outcome: 'Hannah moved the deal to technical validation with Omar' },
    ],
  },
];

export const OBJECTION_CHIPS = [
  '12-month contract lock-in feels risky',
  'Competitor is cheaper — justify the price',
  'Security review will take weeks',
  'Rollout will take too long',
  'Our team won\'t adopt a new tool',
  'Budget is frozen this quarter',
];

// Five past calls used by POST /api/simulate ("Simulate 5 Past Calls" demo button).
// {first} = first stakeholder's first name, {account} = account name — filled in at runtime.
export const SIMULATED_CALLS = [
  {
    outcome: 'win',
    note: '{first} accepted a 90-day pilot with a clear exit clause after the rep led with depot-level savings numbers instead of a feature list.',
  },
  {
    outcome: 'partial',
    note: 'Procurement pushed back on price and asked for quarterly terms; the rep switched to a savings share-out and the conversation reopened.',
  },
  {
    outcome: 'win',
    note: '{first} introduced the budget owner, and security accepted our SOC 2 / SSO documentation, moving {account} to commercial terms.',
  },
  {
    outcome: 'loss',
    note: 'A cheaper competitor quote won the round because the reply was too feature-led; rep logged to retry numbers-first with the champion.',
  },
  {
    outcome: 'win',
    note: 'After the pilot discussion, {first} requested a one-page business case for the CFO delegate with dated rollout milestones.',
  },
];
