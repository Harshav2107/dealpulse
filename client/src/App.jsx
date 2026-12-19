import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client.js';
import { FALLBACK_ACCOUNTS, FALLBACK_CHIPS } from './data/seed.js';
import AccountPicker from './components/AccountPicker.jsx';
import ObjectionInput from './components/ObjectionInput.jsx';
import PrepCard from './components/PrepCard.jsx';
import MemoryPanel from './components/MemoryPanel.jsx';
import OutcomeLogger from './components/OutcomeLogger.jsx';
import BeforeAfterToggle from './components/BeforeAfterToggle.jsx';
import LearningCurve from './components/LearningCurve.jsx';
import { classifyObjection } from './utils/objectionType.js';
import { buildStagedReply, REPLAY_STAGES } from './utils/replay.js';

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
  const [simulating, setSimulating] = useState(false);
  const [sessionEvents, setSessionEvents] = useState([]); // outcomes logged/simulated this session (learning-curve chart)
  const [replayLevel, setReplayLevel] = useState(0);
  const [replayData, setReplayData] = useState({ generic: '', full: '', key: '' });
  const [replayLoading, setReplayLoading] = useState(false);
  const [replayError, setReplayError] = useState('');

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
    setSessionEvents([]);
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
      setSessionEvents((prev) => [...prev, { outcome }]);
      await loadMemories(account.id);
    } catch (err) {
      setSaveNotice({ type: 'err', text: err.message || 'Could not save. Is the server running?' });
    } finally {
      setSaving(false);
    }
  }

  async function handleSimulate() {
    setSimulating(true);
    setSaveNotice(null);
    try {
      const result = await api.simulate(account.id);
      setSaveNotice({
        type: 'ok',
        text: `✓ Simulated ${result.simulated || 5} past calls for ${account.name} — DealPulse now remembers ${result.count} thing(s). Now generate prep with 🧠 After Memory and compare!`,
      });
      if (result.reflection) setReflection(result.reflection);
      setSessionEvents((prev) => [...prev, { outcome: 'win' }, { outcome: 'partial' }, { outcome: 'win' }, { outcome: 'loss' }, { outcome: 'win' }]);
      await loadMemories(account.id);
    } catch (err) {
      setSaveNotice({ type: 'err', text: err.message || 'Simulation failed. Is the server running on port 4000?' });
    } finally {
      setSimulating(false);
    }
  }

  async function handleLoadReplay() {
    setReplayLoading(true);
    setReplayError('');
    try {
      const payload = { accountId: account.id, objection: objection.trim() || account.objections?.[0] || '' };
      const [cold, hot] = await Promise.all([
        api.prep({ ...payload, useMemory: false }),
        api.prep({ ...payload, useMemory: true }),
      ]);
      setReplayData({ generic: cold.reply || '', full: hot.reply || cold.reply || '', key: `${payload.accountId}|${payload.objection}` });
      setReplayLevel(0);
    } catch (err) {
      setReplayError(err.message || 'Could not load the replay. Is the server running on port 4000?');
    } finally {
      setReplayLoading(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await api.resetDemo();
      setPrep(null);
      setEditedReply('');
      setReflection('');
      setSessionEvents([]);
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
  const bothLive = Boolean(health) && hindsightLive && llmLive;
  const anyLive = Boolean(health) && (hindsightLive || llmLive);
  const modeBadge = !health
    ? { text: 'Connecting…', cls: '', tip: 'Checking whether the backend is reachable…' }
    : bothLive
      ? {
          text: '🟢 LIVE MODE — Hindsight + AI connected',
          cls: 'live',
          tip: `Live: memory via Hindsight Cloud · replies via ${health.models?.llm || 'LLM'}. Real APIs, real learning.`,
        }
      : anyLive
        ? {
            text: '🟠 PARTIAL LIVE — some keys connected',
            cls: 'demo',
            tip: 'Some services are live. To connect everything: check HINDSIGHT_API_KEY + OPENAI_API_KEY in server/.env, then restart the backend.',
          }
        : {
            text: '🟡 DEMO MOCK MODE',
            cls: 'demo',
            tip: 'Demo mode uses built-in mock memory & replies (no keys needed). To go live: add HINDSIGHT_API_KEY + OPENAI_API_KEY to server/.env and restart the backend.',
          };
  const detectedType = classifyObjection(objection);
  const replayKeyNow = `${account?.id}|${objection.trim()}`;
  const replayStale = Boolean(replayData.key) && replayData.key !== replayKeyNow;
  const replayLoaded = Boolean(replayData.generic);
  const replayText =
    replayLoaded && !replayStale
      ? buildStagedReply({ level: replayLevel, genericReply: replayData.generic, fullReply: replayData.full, account })
      : '';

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
          <span className={`pill mode-badge ${modeBadge.cls}`} title={modeBadge.tip} aria-label={modeBadge.tip}>
            {modeBadge.text}
          </span>
          <span className={`pill ${health ? (hindsightLive ? 'live' : 'demo') : ''}`} title="Hindsight memory (retain · recall · reflect)">
            {health ? (hindsightLive ? '🧠 Memory: Live (Hindsight)' : '🧠 Memory: Demo') : ''}
          </span>
          <span className={`pill ${health ? (llmLive ? 'live' : 'demo') : ''}`} title="AI replies (Groq / OpenAI-compatible)">
            {health ? (llmLive ? '✨ Replies: Live AI' : '✨ Replies: Built-in demo') : ''}
          </span>
          <button type="button" className="btn-ghost" onClick={handleReset} disabled={resetting}>
            {resetting ? 'Resetting…' : '↺ Reset Demo'}
          </button>
          {health && !bothLive && (
            <p className="mode-note">
              🔑 To go live: add <code>HINDSIGHT_API_KEY</code> + <code>OPENAI_API_KEY</code> in <code>server/.env</code>, then restart the backend.
            </p>
          )}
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
            {detectedType && (
              <p className="type-hint">
                🎯 Detected: <strong>{detectedType.icon} {detectedType.label}</strong> — your playbook is waiting in Step 2
              </p>
            )}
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

            {detectedType && (
              <div className="playbook" aria-label="Objection playbook">
                <strong>{detectedType.icon} {detectedType.label} — coach&apos;s playbook</strong>
                <ul>
                  {detectedType.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {prep ? (
              <>
                <div className="notice info" style={{ marginBottom: 14 }}>
                  <strong>Why this reply?</strong>{' '}
                  {prep.useMemory
                    ? `🧠 Written with memory: Hindsight recalled ${prep.memoryUsed ?? 0} saved thing(s) about ${account.name} (recall + reflect):`
                    : '🧊 Cold start: no saved history was used for this reply (Before Memory). Flip to 🧠 After Memory to see recall in action.'}
                  {prep.mode === 'demo' && ' (Built-in demo replies — add OPENAI_API_KEY in server/.env for live AI.)'}
                  {prep.mode === 'demo-fallback' && ' (Live model unavailable — showing built-in demo reply.)'}
                  {prep.useMemory && prep.memories?.length > 0 && (
                    <ul className="evidence">
                      {prep.memories.slice(0, 3).map((m, i) => (
                        <li key={m.id || i}>{(m.text || '').length > 150 ? `${m.text.slice(0, 150)}…` : m.text}</li>
                      ))}
                    </ul>
                  )}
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

          {/* TIME-TRAVEL REPLAY */}
          <section className="card" aria-labelledby="replay-title">
            <div className="step-head">
              <div className="step-num" aria-hidden="true">🎬</div>
              <div>
                <h3 id="replay-title">Time-Travel Replay — watch it learn</h3>
                <p>Load the replay, then drag the slider from call 0 to call 5. The same reply gets smarter as each remembered lesson layers in.</p>
              </div>
            </div>
            <button type="button" className="btn-primary" style={{ marginTop: 0 }} onClick={handleLoadReplay} disabled={replayLoading}>
              {replayLoading ? 'Loading cold-start + full-memory replies…' : '🎬 Load Time-Travel Replay'}
            </button>
            {replayError && <div className="notice err">{replayError}</div>}
            {replayStale && <div className="notice info">Account or pushback changed — click Load again to refresh the replay.</div>}
            {replayLoaded && !replayStale && (
              <>
                <label className="field-label" htmlFor="replay-slider">
                  Memory level: call {replayLevel} of 5 — {REPLAY_STAGES[replayLevel].title}
                </label>
                <input
                  id="replay-slider"
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value={replayLevel}
                  onChange={(e) => setReplayLevel(Number(e.target.value))}
                  className="replay-slider"
                />
                <div className="replay-scale"><span>0 · Cold start</span><span>5 · Full memory</span></div>
                <div className="prep-box" style={{ marginTop: 12 }}>
                  <h4>💬 The reply at call {replayLevel}</h4>
                  <p>{replayText}</p>
                </div>
                <div className="replay-stages">
                  {REPLAY_STAGES.map((s, i) => (
                    <div key={s.title} className={i < replayLevel ? 'done' : i === replayLevel ? 'active' : ''}>
                      {i < replayLevel ? '✓' : i === replayLevel ? '▶' : '○'} <strong>{s.title}</strong> — {s.desc}
                    </div>
                  ))}
                </div>
                <p style={{ color: 'var(--muted)', fontSize: 13, margin: '12px 0 0' }}>
                  Levels 0 and 5 are real generated replies (Before vs After Memory). Middle levels layer in each lesson
                  so you can feel the learning curve — try <strong>Simulate 5 Past Calls</strong> in Step 3 first for richer memory.
                </p>
              </>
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

            <div className="simulate-box">
              <p>
                <strong>⏩ In a hurry?</strong> Fast-forward this account's learning curve — DealPulse instantly relives
                5 past calls (wins, a partial, even a loss) so you can feel the difference in seconds.
              </p>
              <button type="button" className="btn-simulate" onClick={handleSimulate} disabled={simulating}>
                {simulating ? 'Simulating 5 past calls — teaching DealPulse…' : '▶ Simulate 5 Past Calls'}
              </button>
            </div>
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
            <LearningCurve memories={memories} sessionEvents={sessionEvents} />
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
