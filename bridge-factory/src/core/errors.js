export const err = (code, path, message, hint) => ({ code, path, message, ...(hint ? { hint } : {}) });
export const fmt = (e) => `${e.code} ${e.path || '/'}: ${e.message}${e.hint ? '  → ' + e.hint : ''}`;
function lev(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
export function nearest(name, list) {
  let best = null, bd = 3;
  for (const c of list) { const d = lev(String(name), c); if (d < bd) { bd = d; best = c; } }
  return best;
}
