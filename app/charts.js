// Hearth charts: small hand-rolled SVG builders. No libraries, no network.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Donut chart of spending by category. `slices` is [{name, color, value}].
// Returns an SVG string with a hole in the middle for the total.
export function donut(slices, totalLabel, totalValue) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const r = 82;
  const inner = 58;
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  let angle = -Math.PI / 2;
  const paths = [];
  for (const s of slices) {
    const frac = s.value / total;
    const a0 = angle;
    const a1 = angle + frac * Math.PI * 2;
    angle = a1;
    if (frac <= 0) continue;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const x2 = cx + inner * Math.cos(a1);
    const y2 = cy + inner * Math.sin(a1);
    const x3 = cx + inner * Math.cos(a0);
    const y3 = cy + inner * Math.sin(a0);
    // A hairline gap between slices so they read as separate pieces.
    const gap = 0.012;
    const g0 = a0 + gap;
    const g1 = a1 - gap;
    const gx0 = cx + r * Math.cos(g0);
    const gy0 = cy + r * Math.sin(g0);
    const gx1 = cx + r * Math.cos(g1);
    const gy1 = cy + r * Math.sin(g1);
    const gx2 = cx + inner * Math.cos(g1);
    const gy2 = cy + inner * Math.sin(g1);
    const gx3 = cx + inner * Math.cos(g0);
    const gy3 = cy + inner * Math.sin(g0);
    paths.push(
      `<path d="M ${gx0.toFixed(1)} ${gy0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${gx1.toFixed(1)} ${gy1.toFixed(1)} ` +
      `L ${gx2.toFixed(1)} ${gy2.toFixed(1)} A ${inner} ${inner} 0 ${large} 0 ${gx3.toFixed(1)} ${gy3.toFixed(1)} Z" fill="${s.color}">` +
      `<title>${esc(s.name)}: $${s.value.toLocaleString('en-US', { maximumFractionDigits: 0 })}</title></path>`,
    );
    void x0; void y0; void x1; void y1; void x2; void y2; void x3; void y3;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">` +
    paths.join('') +
    `<text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="12" fill="#8a8175">${esc(totalLabel)}</text>` +
    `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="19" font-weight="700" fill="#123d29" font-family="Georgia, serif">${esc(totalValue)}</text>` +
    `</svg>`;
}

// Simple horizontal bar for a single figure against a max, used inside tables.
export function hbar(frac, color) {
  const pct = Math.max(0, Math.min(1, frac)) * 100;
  return `<span class="bar" style="display:inline-block;width:90px;vertical-align:middle"><i style="width:${pct.toFixed(1)}%;background:${color}"></i></span>`;
}
