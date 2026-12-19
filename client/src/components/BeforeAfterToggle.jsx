export default function BeforeAfterToggle({ useMemory, onChange }) {
  return (
    <div className="toggle-row">
      <div className="switch" role="tablist" aria-label="Before versus After memory">
        <button
          type="button"
          role="tab"
          aria-selected={!useMemory}
          className={!useMemory ? 'on' : ''}
          onClick={() => onChange(false)}
        >
          🧊 Before Memory
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={useMemory}
          className={useMemory ? 'on' : ''}
          onClick={() => onChange(true)}
        >
          🧠 After Memory
        </button>
      </div>
      <p>
        {useMemory
          ? 'After Memory: DealPulse recalls this account’s saved history and reasons over it (Hindsight recall + reflect) before writing your prep.'
          : 'Before Memory (cold start): no saved history is used — a good generic reply. Flip to After Memory to see the difference saved outcomes make.'}
      </p>
    </div>
  );
}
