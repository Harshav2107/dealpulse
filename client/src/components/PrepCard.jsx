import { useState } from 'react';

function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { /* clipboard may be blocked */ }
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? '✓ Copied!' : 'Copy'}
    </button>
  );
}

export default function PrepCard({ title, icon, text, wide, editable, onSaveEdit }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);

  // Keep draft in sync when a fresh prep arrives
  if (!editing && draft !== text) setDraft(text);

  return (
    <section className={`prep-box ${wide ? 'wide' : ''}`}>
      <h4>{icon} {title}</h4>
      {editing ? (
        <>
          <textarea rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="prep-actions">
            <button
              type="button"
              className="btn-win"
              onClick={() => { onSaveEdit?.(draft); setEditing(false); }}
            >
              Save my version
            </button>
            <button type="button" className="btn-ghost" onClick={() => { setDraft(text); setEditing(false); }}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          <p>{text}</p>
          <div className="prep-actions">
            <CopyBtn text={text} />
            {editable && (
              <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
                ✎ Edit
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
