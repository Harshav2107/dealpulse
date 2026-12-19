function initials(name) {
  return (name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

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
          <span className="account-top">
            <span className="avatar" aria-hidden="true">{initials(a.name)}</span>
            <span>
              <strong>{a.name}</strong>
              <small>{a.industry}</small>
            </span>
          </span>
          <span className="meta-row">
            {a.dealSize && <span>{a.dealSize}</span>}
            {a.stage && <span>{a.stage}</span>}
          </span>
          {a.stakeholders?.length > 0 && (
            <small className="account-people">
              Key people: {a.stakeholders.map((s) => s.name).join(', ')}
            </small>
          )}
        </button>
      ))}
    </div>
  );
}
