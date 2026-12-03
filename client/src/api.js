const go = async (p, m = 'GET', b) => {
  const r = await fetch('/api' + p, { method: m, headers: { 'Content-Type': 'application/json' }, body: b && JSON.stringify(b) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong. Check that the server is running.');
  return d;
};
export const api = { get: p => go(p), post: (p, b) => go(p, 'POST', b), put: (p, b) => go(p, 'PUT', b), patch: (p, b) => go(p, 'PATCH', b), del: p => go(p, 'DELETE') };
