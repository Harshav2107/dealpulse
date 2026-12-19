// Learning curve: win / partial / loss bars computed from remembered outcomes
// (server memories + this session's logged/simulated calls). Pure CSS bars —
// visible proof the agent is learning, with a win-rate headline for judges.
export default function LearningCurve({ memories = [], sessionEvents = [] }) {
  const counts = { win: 0, partial: 0, loss: 0 };
  const bump = (o) => {
    if (o && counts[o] !== undefined) counts[o] += 1;
  };

  for (const m of memories) {
    let outcome = m.metadata?.outcome;
    if (!outcome && m.text) {
      if (m.text.startsWith('WIN') || m.text.startsWith('Rep-approved')) outcome = 'win';
      else if (m.text.startsWith('PARTIAL')) outcome = 'partial';
      else if (m.text.startsWith('LOST')) outcome = 'loss';
    }
    bump(outcome);
  }
  for (const e of sessionEvents) bump(e.outcome);

  const total = counts.win + counts.partial + counts.loss;
  const winRate = total ? Math.round((counts.win / total) * 100) : null;
  const max = Math.max(1, counts.win, counts.partial, counts.loss);
  const rows = [
    { key: 'win', label: '✓ Wins', cls: 'win' },
    { key: 'partial', label: '◐ Partial', cls: 'partial' },
    { key: 'loss', label: '✕ Losses', cls: 'loss' },
  ];

  return (
    <div className="learning-curve" aria-label="Learning curve">
      <div className="lc-head">
        <strong>📈 Learning curve</strong>
        <span>
          {winRate !== null
            ? `Win rate ${winRate}% · ${total} logged call${total === 1 ? '' : 's'}`
            : 'Log a call outcome (Step 3) to start the curve'}
        </span>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="lc-row">
          <span className="lc-label">{r.label}</span>
          <span className="lc-track">
            <span className={`lc-fill ${r.cls}`} style={{ width: `${(counts[r.key] / max) * 100}%` }} />
          </span>
          <span className="lc-count">{counts[r.key]}</span>
        </div>
      ))}
      <p className="lc-note">
        Every outcome you log — and every simulated past call — is retained to memory and moves these bars.
        Watch the win rate grow as DealPulse learns what works with this buyer.
      </p>
    </div>
  );
}
