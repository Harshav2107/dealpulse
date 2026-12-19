import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client.js';
import { FALLBACK_ACCOUNTS, FALLBACK_CHIPS } from './data/seed.js';
import AccountPicker from './components/AccountPicker.jsx';
import ObjectionInput from './components/ObjectionInput.jsx';
import PrepCard from './components/PrepCard.jsx';
import MemoryPanel from './components/MemoryPanel.jsx';
import OutcomeLogger from './components/OutcomeLogger.jsx';
import BeforeAfterToggle from './components/BeforeAfterToggle.jsx';

export default function App() {
  const [accounts, setAccounts] = useState(FALLBACK_ACCOUNTS);
  const [chips, setChips] = useState(FALLBACK_CHIPS);
  const [account, setAccount] = useState(FALLBACK_ACCOUNTS[0]);
  const [objection, setObjection] = useState(FALLBACK_ACCOUNTS[0].objections?.[0] || '');
  const [useMemory, setUseMemory] = useState(true);

  const [prep, setPrep] = useState(null);
  const [editedReply, setEditedReply] = useState('');
  const [generating, setGenerating] = useState(false);
  const [prepError, setPrepError] = useState('');

  const [memories, setMemories] = useState([]);
  const [memLoading, setMemLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState(null); // {type:'ok'|'info', text}
  const [reflection, setReflection] = useState('');
  const [health, setHealth] = useState(null);
  const [resetting, setResetting] = useState(false);

  const loadMemories = useCallback(async (id) => {
    setMemLoading(true);
    try {
      const data = await api.memories(id);
      setMemories(data.memories || []);
    } catch {
      setMemories([]);
    } finally {
      setMemLoading(false);
    }
  }, []);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
    api
      .accounts()
      .then((data) => {
        if (data.accounts?.length) {
          setAccounts(data.accounts);
          setAccount((prev) => data.accounts.find((a) => a.id === prev.id) || data.accounts[0]);
        }
        if (data.chips) setChips(data.chips);
      })
      .catch(() => { /* fallback seed already shown */ });
  }, []);

  useEffect(() => {
    if (account?.id) loadMemories(account.id);
  }, [account?.id, loadMemories]);

  function pickAccount(a) {
    setAccount(a);
    setObjection(a.objections?.[0] || '');
    setPrep(null);
    setEditedReply('');
    setSaveNotice(null);
    setReflection('');
  }

  async function handleGenerate() {
    setGenerating(true);
    setPrepError('');
    setSaveNotice(null);
    try {
      const result = await api.prep({
        accountId: account.id,
        objection: objection.trim() || account.objections?.[0] || '',
        useMemory,
      });
      setPrep(result);
      setEditedReply(result.reply || '');
      if (result.reflection) setReflection(result.reflection);
      loadMemories(account.id); // the objection itself was just retained
    } catch (err) {
      setPrepError(err.message || 'Could not generate prep. Is the server running on port 4000?');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveReply() {
    if (!editedReply.trim()) return;
    setSaving(true);
    try {
      await api.saveReply({ accountId: account.id, reply: editedReply });
      setSaveNotice({ type: 'ok', text: '✓ Saved to memory — DealPulse will reuse this wording for this account next time.' });
      await loadMemories(account.id);
    } catch (err) {
      setSaveNotice({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleOutcome({ outcome, note }) {
    setSaving(true);
    setSaveNotice(null);
    try {
      const result = await api.outcome({ accountId: account.id, outcome, note, editedReply });
      setSaveNotice({
        type: 'ok',
        text: `✓ Saved. DealPulse now remembers ${result.count} thing(s) about ${account.name}. Watch the reflection below update.`,
      });
      if (result.reflection) setReflection(result.reflection);
      await loadMemories(account.id);
    } catch (err) {
      setSaveNotice({ type: 'err', text: err.message || 'Could not save. Is the server running?' });
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await api.resetDemo();
      setPrep(null);
      setEditedReply('');
      setReflection('');
      setSaveNotice({ type: 'info', text: 'Demo reset — seeded account history restored. Try the Before vs After toggle again!' });
      await loadMemories(account.id);
    } catch {
      setSaveNotice({ type: 'info', text: 'Reset needs the server running (port 4000). Start it with: npm --prefix server run dev' });
    } finally {
      setResetting(false);
    }
  }

  const hindsightLive = health?.hindsight === 'live';
  const llmLive = health?.llm === 'live';

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <div className="logo" aria-hidden="true">⚡</div>
          <div>
            <h1>DealPulse</h1>
            <p>Deal Intelligence &amp; Objection Coach — powered by Hindsight memory</p>
          </div>
        </div>
        <div className="pills">
          <span className={`pill ${health ? (hindsightLive ? 'live' : 'demo') : ''}`}>
            {health ? (hindsightLive ? '🧠 Memory: Live (Hindsight)' : '🧠 Memory: Demo mode') : 'Connecting…'}
          </span>
          <span className={`pill ${health ? (llmLive ? 'live' : 'demo') : ''}`}>
            {health ? (llmLive ? '✨ Replies: Live AI' : '✨ Replies: Built-in demo') : ''}
          </span>
          <button type="button" className="btn-ghost" onClick={handleReset} disabled={resetting}>
            {resetting ? 'Resetting…' : '↺ Reset Demo'}
          </button>
        </div>
      </header>

      <main className="wrap">
        <div className="hero">
          <h2>Walk into every call ready — and get smarter after every call.</h2>
          <p>
            Pick a deal, see the buyer&apos;s pushback, and get a call brief, a reply, and a follow-up email in seconds.
            Save what happened and DealPulse remembers — next time, it&apos;s personal.
          </p>
        </div>

        <div className="steps">
          {/* STEP 1 */}
          <section className="card" aria-labelledby="step1">
            <div className="step-head">
              <div className="step-num">1</div>
              <div>
                <h3 id="step1">Pick a deal &amp; the buyer&apos;s pushback</h3>
                <p>Choose a sample account, or describe the objection in your own words.</p>
              </div>
            </div>
            <AccountPicker accounts={accounts} selectedId={account?.id} onSelect={pickAccount} />
            <ObjectionInput
              value={objection}
              onChange={setObjection}
              chips={chips}
              accountObjections={account?.objections}
            />
            <BeforeAfterToggle useMemory={useMemory} onChange={setUseMemory} />
          </section>

          {/* STEP 2 */}
          <section className="card" aria-labelledby="step2">
            <div className="step-head">
              <div className="step-num">2</div>
              <div>
                <h3 id="step2">Get your call prep, reply &amp; follow-up</h3>
                <p>
                  {useMemory
                    ? 'After Memory is on: DealPulse pulls this account’s saved history first (Hindsight recall + reflect), then writes your prep.'
                    : 'Before Memory is on: a cold-start reply with no saved history — flip the toggle in Step 1 to compare.'}
                </p>
              </div>
            </div>

            <button type="button" className="btn-primary" onClick={handleGenerate} disabled={generating}>
              {generating ? <><span className="spinner" />Preparing your call…</> : '⚡ Generate my prep'}
            </button>

            {prepError && <div className="notice err">{prepError}</div>}

            {prep ? (
              <>
                <div className="notice info" style={{ marginBottom: 14 }}>
                  {prep.useMemory
                    ? `🧠 Written with memory: used ${prep.memoryUsed ?? 0} saved thing(s) about ${account.name}.`
                    : '🧊 Cold start: no saved history was used for this reply.'}
                  {prep.mode === 'demo' && ' (Built-in demo replies — add OPENAI_API_KEY in server/.env for live AI.)'}
                  {prep.mode === 'demo-fallback' && ' (Live model unavailable — showing built-in demo reply.)'}
                </div>
                <div className="prep-grid">
                  <PrepCard title="Call brief — read in 10 seconds" icon="📋" text={prep.brief} wide />
                  <PrepCard
                    title="What to say to the pushback"
                    icon="💬"
                    text={prep.reply}
                    editable
                    onSaveEdit={(v) => { setEditedReply(v); setSaveNotice({ type: 'info', text: 'Edited reply kept locally — hit “This worked — save to memory” below to teach DealPulse.' }); }}
                  />
                  <PrepCard title="Follow-up email" icon="✉️" text={prep.followUp} />
                </div>
                <div className="prep-actions">
                  <button type="button" className="btn-win" onClick={handleSaveReply} disabled={saving}>
                    {saving ? 'Saving…' : '✓ This worked — save to memory'}
                  </button>
                </div>
              </>
            ) : (
              !generating && <p className="empty" style={{ marginTop: 16 }}>Your call brief, reply, and follow-up will appear here.</p>
            )}
          </section>

          {/* STEP 3 */}
          <section className="card" aria-labelledby="step3">
            <div className="step-head">
              <div className="step-num">3</div>
              <div>
                <h3 id="step3">Save what happened &amp; watch it learn</h3>
                <p>Log the call outcome — this is how DealPulse gets smarter for the next call with this buyer.</p>
              </div>
            </div>
            <OutcomeLogger onLog={handleOutcome} saving={saving} />
            {saveNotice && <div className={`notice ${saveNotice.type === 'err' ? 'err' : saveNotice.type}`}>{saveNotice.text}</div>}

            {reflection && (
              <div className="notice info">
                <strong>🧠 What DealPulse has learned (reflection):</strong>
                <div style={{ marginTop: 4 }}>{reflection}</div>
              </div>
            )}
          </section>

          {/* MEMORY PANEL */}
          <section className="card memory-panel" aria-labelledby="memory-title">
            <div className="step-head">
              <div className="step-num" style={{ background: 'var(--win)' }}>🧠</div>
              <div>
                <h3 id="memory-title">What DealPulse remembers about {account?.name}</h3>
                <p>Saved with Hindsight <strong>retain</strong> · pulled back with <strong>recall</strong> · reasoned over with <strong>reflect</strong>. Every account keeps its own separate memory.</p>
              </div>
            </div>
            <MemoryPanel memories={memories} loading={memLoading} />

            <details className="tech">
              <summary>View Memory Details (technical — IDs &amp; raw records)</summary>
              <pre>{JSON.stringify({ account: account?.name, bank_id: account?.bank_id || 'dealpulse-' + account?.id, mode: health?.hindsight || 'demo', count: memories.length, memories }, null, 2)}</pre>
            </details>
          </section>
        </div>

        <p className="footer-note">
          DealPulse · Hindsight memory (retain → recall → reflect) · Demo-safe: add keys in <code>server/.env</code> when ready — the app runs either way.
        </p>
      </main>
    </div>
  );
}
