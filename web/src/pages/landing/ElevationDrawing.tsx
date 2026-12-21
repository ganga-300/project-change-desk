/**
 * Hero illustration: a south elevation of the fictional Cedar Heights tower, drawn the way an
 * architect marks a revision on a drawing set: a revision cloud around the changed area and a
 * numbered delta tag. Hand-built SVG in blueprint colours; every line has pathLength=1 so the
 * whole drawing can "draw itself" with one CSS animation.
 */

/** Scalloped "revision cloud" around a rectangle, walked clockwise so every arc bulges outward. */
export function cloudPath(x: number, y: number, w: number, h: number, step = 15) {
  const corners: [number, number][] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x, y],
  ];
  let d = `M ${x} ${y}`;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = corners[i];
    const [x2, y2] = corners[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(len / step));
    for (let s = 1; s <= n; s++) {
      const px = x1 + ((x2 - x1) * s) / n;
      const py = y1 + ((y2 - y1) * s) / n;
      const r = (len / n) * 0.62;
      d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
  }
  return d;
}

const FLOORS = 11;
const T = { x: 190, y: 40, w: 220, top: 54, base: 340, ground: 400 };

export function ElevationDrawing({ className }: { className?: string }) {
  const floorH = (T.base - T.top) / FLOORS;
  const floors = Array.from({ length: FLOORS }, (_, i) => T.top + i * floorH);
  const bays = [204, 246, 288, 330, 372];

  return (
    <svg viewBox="0 0 600 430" className={className} role="img" aria-labelledby="elevation-title">
      <title id="elevation-title">
        South elevation of Cedar Heights. Revision 2 is marked with a revision cloud: the entrance facade changes from limestone to terracotta.
      </title>
      <defs>
        <pattern id="terracotta-hatch" width="12" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 6.5 H12 M6 0 V6.5" stroke="var(--bp-line-strong)" strokeWidth="0.7" fill="none" />
        </pattern>
      </defs>

      <g fill="none" stroke="var(--bp-ink)" strokeLinecap="round" strokeLinejoin="round" className="bp-draw">
        {/* Ground */}
        <line pathLength={1} x1="20" y1={T.ground} x2="580" y2={T.ground} strokeWidth="1.6" />
        <g strokeWidth="0.6" stroke="var(--bp-line-strong)">
          {Array.from({ length: 28 }, (_, i) => (
            <line pathLength={1} key={i} x1={28 + i * 20} y1={T.ground + 1} x2={20 + i * 20} y2={T.ground + 9} />
          ))}
        </g>

        {/* Tower */}
        <rect pathLength={1} x={T.x} y={T.y} width={T.w} height={T.ground - T.y} strokeWidth="1.4" />
        <line pathLength={1} x1={T.x - 8} y1={T.top} x2={T.x + T.w + 8} y2={T.top} strokeWidth="1.2" />
        <g strokeWidth="0.75">
          {floors.map((fy, i) => (
            <g key={i}>
              {i > 0 && <line pathLength={1} x1={T.x} y1={fy} x2={T.x + T.w} y2={fy} stroke="var(--bp-line-strong)" />}
              {bays.map((wx) => (
                <rect pathLength={1} key={wx} x={wx} y={fy + 5} width="26" height={floorH - 10} />
              ))}
            </g>
          ))}
        </g>

        {/* Entrance level, hatched as terracotta */}
        <rect pathLength={1} x={T.x} y={T.base} width={T.w} height={T.ground - T.base} fill="url(#terracotta-hatch)" strokeWidth="1.2" />
        <rect pathLength={1} x="272" y="358" width="56" height="42" strokeWidth="1.1" />
        <line pathLength={1} x1="300" y1="358" x2="300" y2="400" strokeWidth="0.8" />
        <line pathLength={1} x1="256" y1="352" x2="344" y2="352" strokeWidth="2" />

        {/* Clubhouse */}
        <rect pathLength={1} x="410" y="346" width="150" height="54" strokeWidth="1.2" />
        <line pathLength={1} x1="404" y1="346" x2="566" y2="346" strokeWidth="1.2" />
        <g strokeWidth="0.75">
          {[424, 456, 488, 520].map((cx) => (
            <rect pathLength={1} key={cx} x={cx} y="358" width="24" height="30" />
          ))}
        </g>

        {/* Trees, as drawn on elevations */}
        <g stroke="var(--bp-line-strong)" strokeWidth="0.9">
          <circle pathLength={1} cx="96" cy="350" r="26" />
          <line pathLength={1} x1="96" y1="376" x2="96" y2={T.ground} />
          <circle pathLength={1} cx="146" cy="364" r="17" />
          <line pathLength={1} x1="146" y1="381" x2="146" y2={T.ground} />
        </g>

        {/* Dimension line */}
        <g stroke="var(--bp-line-strong)" strokeWidth="0.7">
          <line pathLength={1} x1={T.x - 30} y1={T.y} x2={T.x - 30} y2={T.ground} />
          <line pathLength={1} x1={T.x - 36} y1={T.y} x2={T.x - 24} y2={T.y} />
          <line pathLength={1} x1={T.x - 36} y1={T.ground} x2={T.x - 24} y2={T.ground} />
        </g>
      </g>

      {/* Revision cloud, delta tag and callout, in markup amber */}
      <path d={cloudPath(178, 330, 244, 82)} fill="none" stroke="var(--bp-mark)" strokeWidth="2" pathLength={1} className="bp-cloud" />
      <g className="bp-tag">
        <path d="M 426 304 L 441 279 L 456 304 Z" fill="var(--bp-bg)" stroke="var(--bp-mark)" strokeWidth="1.6" strokeLinejoin="round" />
        <text x="441" y="300" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--bp-mark)" fontFamily="var(--font-sans)">
          2
        </text>
      </g>
    </svg>
  );
}
