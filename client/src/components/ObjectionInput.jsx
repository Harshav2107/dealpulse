export default function ObjectionInput({ value, onChange, chips, accountObjections }) {
  const allChips = [...new Set([...(accountObjections || []), ...(chips || [])])];
  return (
    <div>
      <label className="field-label" htmlFor="objection">
        What did the buyer push back on? (type it in your own words, or tap a chip)
      </label>
      <textarea
        id="objection"
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. They said a 12-month contract feels too risky and FleetCore is cheaper…"
      />
      <div className="chips">
        {allChips.map((chip) => (
          <button
            key={chip}
            type="button"
            className={`chip ${value === chip ? 'active' : ''}`}
            onClick={() => onChange(chip)}
          >
            {chip}
          </button>
        ))}
      </div>
    </div>
  );
}
