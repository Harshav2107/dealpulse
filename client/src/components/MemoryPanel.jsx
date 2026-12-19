function tagFor(m) {
  if (m.metadata?.outcome === 'win' || m.text?.startsWith('WIN')) return <span className="tag win">✓ Worked before</span>;
  if (m.metadata?.seed) return <span className="tag seed">Account history</span>;
  if (m.context?.includes('objection')) return <span className="tag note">Buyer pushback</span>;
  return <span className="tag note">Saved note</span>;
}

export default function MemoryPanel({ memories, loading }) {
  if (loading) return <p className="empty">Loading what DealPulse remembers about this account…</p>;
  if (!memories?.length) {
    return (
      <p className="empty">
        Nothing saved yet for this account. Run Step 2, then log the outcome in Step 3 —
        DealPulse will start remembering what works with this buyer.
      </p>
    );
  }
  return (
    <div>
      {memories.slice().reverse().map((m) => (
        <div key={m.id} className="memory-item">
          {tagFor(m)}
          {m.text}
          <small>
            {m.context ? `${m.context} · ` : ''}
            {m.created_at ? new Date(m.created_at).toLocaleString() : ''}
          </small>
        </div>
      ))}
    </div>
  );
}
