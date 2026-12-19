const BASE = import.meta.env.VITE_API_BASE || '';

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  health: () => req('/api/health'),
  accounts: () => req('/api/accounts'),
  memories: (accountId) => req(`/api/accounts/${accountId}/memories`),
  prep: (body) => req('/api/prep', { method: 'POST', body: JSON.stringify(body) }),
  outcome: (body) => req('/api/outcome', { method: 'POST', body: JSON.stringify(body) }),
  saveReply: (body) => req('/api/save-reply', { method: 'POST', body: JSON.stringify(body) }),
  simulate: (accountId) => req('/api/simulate', { method: 'POST', body: JSON.stringify({ accountId }) }),
  resetDemo: () => req('/api/reset-demo', { method: 'POST' }),
};
