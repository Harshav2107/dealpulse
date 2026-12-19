// Fallback seed shown instantly (before the API responds) and if the server
// is offline — the UI must always open smoothly on first launch.
export const FALLBACK_ACCOUNTS = [
  {
    id: 'northstar-logistics', name: 'Northstar Logistics', industry: 'Freight & Logistics',
    dealSize: '$84k / year', stage: 'Procurement review',
    stakeholders: [
      { name: 'Maya Chen', role: 'VP Operations' },
      { name: 'James Okafor', role: 'Head of Procurement' },
      { name: 'Priya Nair', role: 'IT Security Lead' },
    ],
    summary: 'Regional freight network, 14 depots. Manual dispatch planning causes weekend overtime.',
    objections: [
      'A 12-month contract lock-in feels risky — can we start smaller?',
      'Competitor FleetCore is 20% cheaper on paper.',
      'Security review will take 6 weeks before we can sign.',
      'Rollout across 14 depots sounds like a 6-month project.',
    ],
  },
  {
    id: 'vanguard-freight', name: 'Vanguard Freight', industry: 'LTL Freight',
    dealSize: '$120k / year', stage: 'Champion identified',
    stakeholders: [
      { name: 'Derek Lawson', role: 'Director of Network Planning' },
      { name: 'Sara Whitfield', role: 'CFO Delegate' },
      { name: 'Tom Ruiz', role: 'Dispatch Systems Manager' },
    ],
    summary: 'National LTL carrier. Empty repositioning and manual load tendering are the top margin leaks.',
    objections: [
      'Your price is higher than RouteWise — justify the gap.',
      'We tried automation last year and dispatchers refused to use it.',
      'Integration with our TMS will take forever.',
    ],
  },
  {
    id: 'kestrel-supply', name: 'Kestrel Supply', industry: 'Industrial Supply Distribution',
    dealSize: '$52k / year', stage: 'Discovery',
    stakeholders: [
      { name: 'Elena Brooks', role: 'VP Sales' },
      { name: 'Marcus Hale', role: 'Operations Manager' },
    ],
    summary: 'Distributor with 320 inside reps. Reps lose deals because follow-ups slip.',
    objections: [
      'Our reps will not use another CRM add-on.',
      'Budget is frozen until Q3.',
      'How fast can we see results? We cannot wait a quarter.',
    ],
  },
  {
    id: 'redwood-cold-chain', name: 'Redwood Cold Chain', industry: 'Cold Chain Logistics',
    dealSize: '$96k / year', stage: 'Technical validation',
    stakeholders: [
      { name: 'Hannah Kim', role: 'VP Supply Chain' },
      { name: 'Omar Haddad', role: 'QA & Compliance Lead' },
    ],
    summary: 'Refrigerated transport. Temperature excursions and audit readiness drive buying decisions.',
    objections: [
      'Compliance and audit trails are non-negotiable for us.',
      'A 12-month lock-in during peak season is a hard no.',
      'Your competitor offers free implementation.',
    ],
  },
];

export const FALLBACK_CHIPS = [
  '12-month contract lock-in feels risky',
  'Competitor is cheaper — justify the price',
  'Security review will take weeks',
  'Rollout will take too long',
  "Our team won't adopt a new tool",
  'Budget is frozen this quarter',
];
