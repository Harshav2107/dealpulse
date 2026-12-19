import { useState } from 'react';

export default function OutcomeLogger({ onLog, saving }) {
  const [outcome, setOutcome] = useState('win');
  const [note, setNote] = useState('');

  return (
    <div>
      <label className="field-label">How did the call go?</label>
      <div className="outcome-row" style={{ marginTop: 0 }}>
        <button
          type="button"
          className={`btn-ghost ${outcome === 'win' ? 'selected-win' : ''}`}
          onClick={() => setOutcome('win')}
        >
          ✓ This worked
        </button>
        <button
          type="button"
          className={`btn-ghost ${outcome === 'partial' ? 'selected-win' : ''}`}
          onClick={() => setOutcome('partial')}
        >
          ◐ Partial win
        </button>
        <button
          type="button"
          className={`btn-ghost ${outcome === 'loss' ? 'selected-loss' : ''}`}
          onClick={() => setOutcome('loss')}
        >
          ✕ Didn&apos;t land
        </button>
      </div>

      <label className="field-label" htmlFor="outcome-note">
        What happened? (one line is plenty)
      </label>
      <input
        id="outcome-note"
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="e.g. Maya accepted the 90-day pilot and asked for the one-page plan."
      />

      <button
        type="button"
        className="btn-primary"
        disabled={saving || !note.trim()}
        onClick={() => onLog({ outcome, note: note.trim() })}
      >
        {saving ? 'Saving to memory…' : '💾 Save what happened — teach DealPulse'}
      </button>
      <p style={{ color: 'var(--muted)', fontSize: 13, margin: '10px 0 0' }}>
        This is Hindsight <strong>retain</strong>: the outcome is saved for this account, so the next prep (and the
        Reflection below) gets smarter.
      </p>
    </div>
  );
}
