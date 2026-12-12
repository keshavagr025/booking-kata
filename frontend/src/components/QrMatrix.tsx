/** Deterministic 17x17 QR-style matrix generated from booking seed string. */
export function QrMatrix({ seed, size = 76 }: { seed: string; size?: number }) {
  const grid = 17;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  function isFinder(r: number, c: number, fr: number, fc: number): boolean | null {
    if (r < fr || r >= fr + 5 || c < fc || c >= fc + 5) return null;
    const dr = r - fr;
    const dc = c - fc;
    if (dr === 0 || dr === 4 || dc === 0 || dc === 4) return true;
    if (dr >= 1 && dr <= 3 && dc >= 1 && dc <= 3) {
      return dr === 2 && dc === 2;
    }
    return false;
  }

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const f1 = isFinder(r, c, 0, 0);
      const f2 = isFinder(r, c, 0, grid - 5);
      const f3 = isFinder(r, c, grid - 5, 0);
      const finder = f1 ?? f2 ?? f3;
      if (finder !== null) {
        if (finder) cells.push({ r, c });
        continue;
      }
      const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
      if (bit === 1) cells.push({ r, c });
    }
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${grid} ${grid}`} role="img" aria-label={`QR code for ${seed}`}>
      <rect width={grid} height={grid} fill="#ffffff" />
      {cells.map(({ r, c }) => (
        <rect key={`${r}-${c}`} x={c} y={r} width="0.92" height="0.92" rx="0.15" fill="#0f172a" />
      ))}
    </svg>
  );
}
