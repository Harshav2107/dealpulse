export default function AccountPicker({ accounts, selectedId, onSelect }) {
  return (
    <div className="account-grid">
      {accounts.map((a) => (
        <button
          key={a.id}
          type="button"
          className={`account-card ${a.id === selectedId ? 'selected' : ''}`}
          onClick={() => onSelect(a)}
          aria-pressed={a.id === selectedId}
        >
          <strong>{a.name}</strong>
          <small>{a.industry}</small>
          <div className="meta-row">
            {a.dealSize && <span>{a.dealSize}</span>}
            {a.stage && <span>{a.stage}</span>}
          </div>
          {a.stakeholders?.length > 0 && (
            <small style={{ marginTop: 8 }}>
              Key people: {a.stakeholders.map((s) => s.name).join(', ')}
            </small>
          )}
        </button>
      ))}
    </div>
  );
}
