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

function MiniCopy({ text }) {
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
      {done ? '✓ Copied!' : 'Copy reply'}
    </button>
  );
}

function firstOf(a) {
  return a?.stakeholders?.[0]?.name?.split(' ')[0] || 'the buyer';
}

function starsText(n) {
  const v = Math.max(1, Math.min(5, Math.round(Number(n) || 0)));
  return '★'.repeat(v) + '☆'.repeat(5 - v);
}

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
  const [compareResults, setCompareResults] = useState({});
  const [compareObjection, setCompareObjection] = useState('');
  const [comparing, setComparing] = useState(false);
  const [rp, setRp] = useState({ started: false, account: null, persona: '', messages: [], input: '', busy: false, finished: false, saved: false, error: '' });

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

  const [activeSection, setActiveSection] = useState('step2-card');
  useEffect(() => {
    const ids = ['step2-card', 'replay-card', 'compare-card', 'roleplay-card', 'memory-card'];
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActiveSection(e.target.id); }),
      { rootMargin: '-35% 0px -55% 0px' },
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) observer.observe(el); });
    return () => observer.disconnect();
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

  async function handleCompare() {
    const objectionText = objection.trim() || account.objections?.[0] || '';
    setComparing(true);
    setCompareObjection(objectionText);
    setCompareResults(Object.fromEntries(accounts.map((a) => [a.id, { status: 'loading' }])));
    const settled = await Promise.allSettled(
      accounts.map((a) => api.prep({ accountId: a.id, objection: objectionText, useMemory: true })),
    );
    setCompareResults(
      Object.fromEntries(
        accounts.map((a, i) => {
          const r = settled[i];
          return r.status === 'fulfilled'
            ? [a.id, { status: 'done', data: r.value }]
            : [a.id, { status: 'error', error: r.reason?.message || 'Failed to generate' }];
        }),
      ),
    );
    setComparing(false);
  }

  async function handleRpStart() {
    setRp((p) => ({ ...p, busy: true, error: '' }));
    try {
      const start = await api.roleplayStart(account.id);
      setRp({
        started: true,
        account: { id: account.id, name: account.name, first: firstOf(account) },
        persona: start.persona || '',
        messages: [{ role: 'buyer', text: start.opener }],
        input: '',
        busy: false,
        finished: false,
        saved: false,
        error: '',
      });
    } catch (err) {
      setRp((p) => ({ ...p, busy: false, error: err.message || 'Could not start role-play.' }));
    }
  }

  async function handleRpSend(e) {
    e.preventDefault();
    const text = rp.input.trim();
    if (!text || rp.busy || rp.finished || !rp.account) return;
    const next = [...rp.messages, { role: 'rep', text }];
    setRp((p) => ({ ...p, messages: next, input: '', busy: true, error: '' }));
    try {
      const history = next.map((m) => ({ role: m.role === 'buyer' ? 'assistant' : 'user', content: m.text }));
      const turn = await api.roleplayTurn({ accountId: rp.account.id, persona: rp.persona, history });
      const score = { stars: turn.stars, good: turn.good, improve: turn.improve };
      const withScore = next.map((m, i) => (i === next.length - 1 ? { ...m, score } : m));
      const scores = [...withScore.filter((m) => m.score).map((m) => m.score.stars)];
      const finished = scores.length >= 3;
      setRp((p) => ({
        ...p,
        messages: [...withScore, { role: 'buyer', text: turn.buyerReply }],
        busy: false,
        finished,
      }));
      if (finished && !rp.saved) {
        const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
        try {
          const savedRes = await api.roleplaySaveLesson({
            accountId: rp.account.id,
            lesson: `Practice vs ${rp.account.name} buyer: average ${avg}/5. Keep improving: ${turn.improve}`,
            stars: avg,
          });
          setRp((p) => ({ ...p, saved: true }));
          if (savedRes.reflection) setReflection(savedRes.reflection);
          setSaveNotice({ type: 'ok', text: `🎭 Role-play complete — coaching lesson saved to memory for ${rp.account.name} (avg ${avg}/5). Future preps will coach with this.` });
          loadMemories(rp.account.id);
        } catch {
          setRp((p) => ({ ...p, error: 'Practice finished, but the lesson could not be saved (server offline?).' }));
        }
      }
    } catch (err) {
      setRp((p) => ({ ...p, busy: false, error: err.message || 'Role-play turn failed.' }));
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
  const rpScores = rp.messages.filter((m) => m.score).map((m) => m.score.stars);
  const rpAvg = rpScores.length ? Math.round(rpScores.reduce((a, b) => a + b, 0) / rpScores.length) : null;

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
        <nav className="topnav" aria-label="Sections">
          {[['step2-card', 'Prepare'], ['replay-card', '🎬 Replay'], ['compare-card', '🥊 Compare'], ['roleplay-card', '🎭 Role-Play'], ['memory-card', '🧠 Memory']].map(([id, label]) => (
            <a key={id} href={`#${id}`} className={activeSection === id ? 'active' : ''}>{label}</a>
          ))}
        </nav>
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
          <span className="hero-eyebrow">⚡ Hindsight Memory Hackathon · Deal Intelligence Agent</span>
          <h2>Walk into every call ready — and get smarter after every call.</h2>
          <p>
            Pick a deal, see the buyer&apos;s pushback, and get a call brief, a reply, and a follow-up email in seconds.
            Save what happened and DealPulse remembers — next time, it&apos;s personal.
          </p>
          <div className="stepper" aria-label="How it works">
            <span className="stepper-item"><b>1</b> Pick a deal &amp; pushback</span>
            <span className="stepper-arrow" aria-hidden="true">→</span>
            <span className="stepper-item"><b>2</b> Get prep, reply &amp; follow-up</span>
            <span className="stepper-arrow" aria-hidden="true">→</span>
            <span className="stepper-item"><b>3</b> Learn from every call</span>
          </div>
          <div className="hero-stats">
            <span>🏢 4 live B2B accounts</span>
            <span>🧠 Per-account Hindsight memory banks</span>
            <span>⚡ Groq-powered replies</span>
          </div>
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
          <section className="card" id="step2-card" aria-labelledby="step2">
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
          <section className="card" id="replay-card" aria-labelledby="replay-title">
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

          {/* SAME OBJECTION × 4 BUYERS COMPARE */}
          <section className="card" id="compare-card" aria-labelledby="compare-title">
            <div className="step-head">
              <div className="step-num" aria-hidden="true">🥊</div>
              <div>
                <h3 id="compare-title">Same objection × 4 buyers</h3>
                <p>One pushback, four separate memories, four different replies — proof personalization is per-account, not a template.</p>
              </div>
            </div>
            <button type="button" className="btn-primary" style={{ marginTop: 0 }} onClick={handleCompare} disabled={comparing}>
              {comparing ? 'Asking all 4 buyers… (about 15 seconds)' : '🥊 Compare Across 4 Buyers'}
            </button>
            {compareObjection && (
              <p className="compare-note">Objection compared: “{compareObjection}” — press Compare again after changing Step 1.</p>
            )}
            {Object.keys(compareResults).length > 0 && (
              <div className="compare-grid">
                {accounts.map((a) => {
                  const r = compareResults[a.id];
                  return (
                    <div key={a.id} className="prep-box">
                      <h4>🏢 {a.name}</h4>
                      {!r && <p className="empty">Waiting — press Compare above.</p>}
                      {r?.status === 'loading' && <p>🤔 Thinking like {firstOf(a)}… recalling {a.name} memories.</p>}
                      {r?.status === 'error' && <p style={{ color: '#991b1b' }}>Couldn&apos;t generate: {r.error}</p>}
                      {r?.status === 'done' && (
                        <>
                          <small className="compare-meta">{a.industry} · 🧠 used {r.data.memoryUsed ?? 0} memor{r.data.memoryUsed === 1 ? 'y' : 'ies'}</small>
                          <p style={{ marginTop: 8 }}>{r.data.reply}</p>
                          <div className="prep-actions"><MiniCopy text={r.data.reply} /></div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ROLE-PLAY SIMULATOR */}
          <section className="card" id="roleplay-card" aria-labelledby="roleplay-title">
            <div className="step-head">
              <div className="step-num" aria-hidden="true">🎭</div>
              <div>
                <h3 id="roleplay-title">Practice with the buyer — role-play</h3>
                <p>Hindsight builds a buyer persona from memory, the AI plays them live, and your coach scores every reply. 3 rounds, then the lesson is saved to memory.</p>
              </div>
            </div>
            {!rp.started && (
              <button type="button" className="btn-primary" style={{ marginTop: 0 }} onClick={handleRpStart} disabled={rp.busy}>
                {rp.busy ? 'Waking the buyer…' : `🎭 Start practice with ${firstOf(account)} (${account.name})`}
              </button>
            )}
            {rp.error && <div className="notice err">{rp.error}</div>}
            {rp.started && rp.account && (
              <>
                <p className="rp-head">
                  Practicing with <strong>{rp.account.first}</strong> · {rp.account.name}
                  {rp.finished ? ' · ✅ Finished' : ''}
                  <button type="button" className="btn-ghost rp-restart" onClick={handleRpStart} disabled={rp.busy}>
                    ↺ Restart with {firstOf(account)}
                  </button>
                </p>
                <div className="chat-box" aria-live="polite">
                  {rp.messages.map((m, i) => (
                    <div key={i} className={`chatmsg-wrap ${m.role}`}>
                      <div className={`chatmsg ${m.role}`}>{m.text}</div>
                      {m.score && (
                        <div className="chat-score">
                          Coach {starsText(m.score.stars)} — ✓ {m.score.good} · → {m.score.improve}
                        </div>
                      )}
                    </div>
                  ))}
                  {rp.busy && <div className="chatmsg buyer">…</div>}
                </div>
                {!rp.finished ? (
                  <form className="rp-form" onSubmit={handleRpSend}>
                    <input
                      type="text"
                      value={rp.input}
                      onChange={(e) => setRp((p) => ({ ...p, input: e.target.value }))}
                      placeholder={`Reply to ${rp.account.first}… e.g. Maya, let's pilot at Columbus for 90 days with an exit clause.`}
                      disabled={rp.busy}
                      aria-label="Your reply to the buyer"
                    />
                    <button type="submit" className="btn-win" disabled={rp.busy || !rp.input.trim()}>Send</button>
                  </form>
                ) : (
                  <div className="notice ok">
                    <strong>🏁 Debrief:</strong> average coach score {rpAvg}/5 across {rpScores.length} repl{rpScores.length === 1 ? 'y' : 'ies'}.
                    {rp.saved ? ' Your coaching lesson is saved to memory 🧠 — future preps will use it.' : ' Saving lesson to memory…'}
                  </div>
                )}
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
          <section className="card memory-panel" id="memory-card" aria-labelledby="memory-title">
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

            <details className="tech">
              <summary>🏛️ System Design — how DealPulse fits together (for the technical judges)</summary>
              <div className="arch-wrap">
                <svg className="arch-svg" viewBox="0 0 720 248" role="img" aria-label="Architecture: browser to Render static frontend to Express API, backed by Hindsight Cloud memory and the Groq LLM, with mock fallback">
                  <defs>
                    <marker id="archArrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                      <path d="M0,0 L7,3 L0,6 Z" fill="#64748b" />
                    </marker>
                  </defs>
                  <rect x="344" y="10" width="362" height="222" rx="16" fill="none" stroke="#94a3b8" strokeDasharray="5 4" />
                  <text x="358" y="27" fontSize="10" fontWeight="700" fill="#64748b" letterSpacing="1.5">LIVE SERVICES — MOCK FALLBACK IF KEYS MISSING</text>
                  <rect x="16" y="36" width="150" height="64" rx="12" fill="#ffffff" stroke="#c7cdf5" />
                  <text x="91" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141b33">Rep browser</text>
                  <text x="91" y="82" textAnchor="middle" fontSize="10.5" fill="#5b657d">React + Vite UI (this page)</text>
                  <rect x="196" y="36" width="140" height="64" rx="12" fill="#ffffff" stroke="#c7cdf5" />
                  <text x="266" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141b33">Render Static</text>
                  <text x="266" y="82" textAnchor="middle" fontSize="10.5" fill="#5b657d">dealpulse-web…onrender.com</text>
                  <rect x="356" y="36" width="150" height="64" rx="12" fill="#ffffff" stroke="#4f46e5" />
                  <text x="431" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141b33">Express API</text>
                  <text x="431" y="82" textAnchor="middle" fontSize="10.5" fill="#5b657d">/api/prep · roleplay · simulate</text>
                  <rect x="536" y="36" width="168" height="64" rx="12" fill="#ffffff" stroke="#f59e0b" />
                  <text x="620" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141b33">Groq LLM</text>
                  <text x="620" y="82" textAnchor="middle" fontSize="10.5" fill="#5b657d">gpt-oss-120b · JSON out</text>
                  <rect x="410" y="150" width="220" height="64" rx="12" fill="#eef2ff" stroke="#4f46e5" />
                  <text x="520" y="174" textAnchor="middle" fontSize="13" fontWeight="700" fill="#141b33">Hindsight Cloud</text>
                  <text x="520" y="192" textAnchor="middle" fontSize="10.5" fill="#5b657d">retain · recall · reflect</text>
                  <text x="520" y="206" textAnchor="middle" fontSize="10.5" fill="#5b657d">bank_id scoped per account</text>
                  <line x1="166" y1="68" x2="194" y2="68" stroke="#64748b" strokeWidth="1.8" markerEnd="url(#archArrow)" />
                  <line x1="336" y1="68" x2="354" y2="68" stroke="#64748b" strokeWidth="1.8" markerEnd="url(#archArrow)" />
                  <text x="346" y="58" textAnchor="middle" fontSize="9.5" fill="#64748b">/api</text>
                  <line x1="506" y1="68" x2="534" y2="68" stroke="#64748b" strokeWidth="1.8" markerEnd="url(#archArrow)" />
                  <text x="521" y="58" textAnchor="middle" fontSize="9.5" fill="#64748b">chat</text>
                  <line x1="431" y1="100" x2="431" y2="148" stroke="#4f46e5" strokeWidth="1.8" markerEnd="url(#archArrow)" />
                  <text x="439" y="128" fontSize="10.5" fontWeight="700" fill="#4f46e5">retain · recall · reflect</text>
                </svg>
                <ul className="arch-list">
                  <li><strong>Stateless API tier.</strong> Express holds no durable state — account memory lives in Hindsight Cloud banks (<code>bank_id</code> per account), so restarts and free-tier sleep never lose learning.</li>
                  <li><strong>Graceful degradation.</strong> Every live call (Hindsight retain/recall/reflect, Groq chat) has timeouts, retries, response validation, and a same-shape mock fallback; the header badge ({modeBadge.text}) shows the truth.</li>
                  <li><strong>Static frontend, env-wired.</strong> Vite SPA on a CDN calls the API via build-time <code>VITE_API_BASE</code>; CORS-open API, all keys server-side only.</li>
                  <li><strong>Scales horizontally.</strong> Add stateless API replicas behind Render; Hindsight banks isolate tenants, so new accounts onboard by minting a new <code>bank_id</code>.</li>
                </ul>
              </div>
            </details>
          </section>
        </div>

        <footer className="app-footer">
          <div className="footer-grid">
            <div>
              <div className="brand">
                <div className="logo" aria-hidden="true">⚡</div>
                <div>
                  <strong className="footer-name">DealPulse</strong>
                  <p className="footer-tag">Deal Intelligence &amp; Objection Coach — powered by Hindsight memory (retain → recall → reflect).</p>
                </div>
              </div>
            </div>
            <div>
              <h4>Workspace</h4>
              <ul>
                <li><a href="#step2-card">Call prep &amp; replies</a></li>
                <li><a href="#replay-card">🎬 Time-Travel Replay</a></li>
                <li><a href="#compare-card">🥊 4-Buyer Compare</a></li>
                <li><a href="#roleplay-card">🎭 Role-Play Simulator</a></li>
                <li><a href="#memory-card">🧠 Memory &amp; learning curve</a></li>
              </ul>
            </div>
            <div>
              <h4>Resources</h4>
              <ul>
                <li><a href="https://github.com/Harshav2107/dealpulse" target="_blank" rel="noreferrer">GitHub repository</a></li>
                <li><a href="https://hindsight.vectorize.io/" target="_blank" rel="noreferrer">Hindsight memory</a></li>
                <li><a href="https://groq.com" target="_blank" rel="noreferrer">Groq LLM</a></li>
                <li><a href="https://dealpulse-server.onrender.com/api/health" target="_blank" rel="noreferrer">Backend health ↗</a></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 DealPulse — built for the Hindsight Memory Hackathon.</span>
            <span>Demo-safe: add keys in <code>server/.env</code> — the app runs either way.</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
