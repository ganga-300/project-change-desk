import type { CSSProperties } from 'react';

/**
 * The page's one illustration: Cedar Heights in elevation. It stays on screen while the story scrolls
 * and acts it out. `step` drives everything through CSS (see .site-drawing in index.css):
 *   0 version 1 as built   1 version 2 laid over it as tracing paper   2 the three changes clouded
 *   3 camera on the entrance, limestone becomes terracotta   4 all updated, windows light up
 */

const GROUND = 680;
const TOWER = { x: 240, w: 200, top: 78, base: 560 };
const FLOORS = 14;
const BAYS = 8;
const FLOOR_H = (TOWER.base - TOWER.top) / FLOORS;

/** Fixed pseudo-random pattern, so the same windows are lit on every visit. */
const scatter = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** 0 for a dark window, otherwise how brightly it glows. */
export const glow = (a: number, b: number) => (scatter(a, b) < 0.36 ? 0.35 + scatter(b + 9, a) * 0.6 : 0);

/** Scalloped "revision cloud" around a rectangle, walked clockwise so every arc bulges outward. */
function cloudPath(x: number, y: number, w: number, h: number, step = 15) {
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

const CHANGES = [
  { n: 1, cloud: cloudPath(206, 548, 268, 144, 18), x: 494, y: 540 },
  { n: 2, cloud: cloudPath(480, 582, 172, 108, 18), x: 668, y: 576 },
  { n: 3, cloud: cloudPath(42, 584, 152, 106, 18), x: 30, y: 576 },
];

/** Horizontal courses with staggered joints. */
const ashlar = Array.from({ length: 6 }, (_, r) => {
  const y = TOWER.base + r * 20;
  const joints = Array.from({ length: 9 }, (_, c) => 220 + (r % 2 ? 15 : 0) + c * 30).filter((x) => x > 220 && x < 460);
  return `M220 ${y}H460 ${joints.map((x) => `M${x} ${y}V${y + 20}`).join(' ')}`;
}).join(' ');
/** Slim vertical fins. */
const fins = Array.from({ length: 47 }, (_, i) => `M${225 + i * 5} 564V${GROUND}`).join(' ');

export function SiteDrawing({ step }: { step: number }) {
  return (
    <svg viewBox="0 14 680 706" data-step={step} className="site-drawing" role="img" aria-label="Elevation drawing of Cedar Heights: a tower with its entrance, a clubhouse and a sales gallery.">
      <g className="cam" fill="none" stroke="var(--bp-ink)" strokeLinecap="round" strokeLinejoin="round">
        <g className="ink">
          <path pathLength={1} d={`M-160 ${GROUND}H840`} strokeWidth="1.6" />

          {/* Trees and people give the scale */}
          <g stroke="var(--bp-muted)" strokeOpacity="0.6" strokeWidth="0.9">
            {[[-20, 636, 24], [22, 650, 15], [208, 648, 14], [668, 642, 22], [704, 654, 13]].map(([x, y, r]) => (
              <g key={x}>
                <circle pathLength={1} cx={x} cy={y} r={r} />
                <path pathLength={1} d={`M${x} ${y - r / 2}V${GROUND}`} />
              </g>
            ))}
            {[[288, 0], [296, 2], [404, 1], [474, 0]].map(([x, d]) => (
              <g key={x}>
                <circle pathLength={1} cx={x} cy={662 + d} r="2.4" />
                <path pathLength={1} d={`M${x} ${666 + d}V${GROUND}`} strokeWidth="2.6" />
              </g>
            ))}
          </g>

          {/* Tower: floors are drawn from the ground up */}
          <path pathLength={1} d={`M${TOWER.x} ${TOWER.base}V${TOWER.top}H${TOWER.x + TOWER.w}V${TOWER.base}`} strokeWidth="1.5" />
          <path pathLength={1} d="M232 78H448 M268 78V48H412V78 M324 48V30H356V48" strokeWidth="1.3" />
          {Array.from({ length: FLOORS }, (_, i) => {
            const f = FLOORS - 1 - i;
            const y = TOWER.top + f * FLOOR_H;
            return (
              <g key={f} strokeWidth="0.7" style={{ '--d': `${0.5 + i * 0.07}s` } as CSSProperties}>
                <path pathLength={1} d={`M${TOWER.x} ${y}H${TOWER.x + TOWER.w}`} strokeOpacity="0.4" />
                {Array.from({ length: BAYS }, (_, b) => (
                  <rect
                    key={b}
                    pathLength={1}
                    x={TOWER.x + 5 + b * 24.1}
                    y={y + 7}
                    width="20"
                    height={FLOOR_H - 13}
                    strokeOpacity="0.75"
                    className={glow(f, b) ? 'pane' : undefined}
                    style={{ '--lit': `${scatter(f + 3, b) * 1.6}s`, '--glow': glow(f, b) } as CSSProperties}
                  />
                ))}
              </g>
            );
          })}

          {/* Sales gallery */}
          <g style={{ '--d': '1s' } as CSSProperties}>
            <path pathLength={1} d={`M62 ${GROUND}V622L176 600V${GROUND} M52 624L186 598`} strokeWidth="1.3" />
            <path pathLength={1} d={`M74 ${GROUND}V632H100V${GROUND} M106 ${GROUND}V627H132V${GROUND} M138 ${GROUND}V621H164V${GROUND}`} strokeWidth="0.8" className="pane" />
          </g>

          {/* Clubhouse */}
          <g style={{ '--d': '1.1s' } as CSSProperties}>
            <path pathLength={1} d={`M496 ${GROUND}V606H618V${GROUND} M488 606H626 M496 630H618`} strokeWidth="1.3" />
            {[504, 532, 560, 588].map((x) => (
              <rect key={x} pathLength={1} x={x} y="638" width="22" height="34" strokeWidth="0.8" className="pane" />
            ))}
          </g>
        </g>

        {/* The clubhouse grows from 1,200 to 1,350 sqm */}
        <path className="extension" d={`M626 606H644 M636 606V${GROUND} M618 630H636`} strokeWidth="1.3" />

        {/* Entrance level: limestone, then terracotta */}
        <rect x="220" y={TOWER.base} width="240" height="120" fill="var(--bp-bg)" stroke="none" />
        <path className="limestone" d={ashlar} strokeWidth="0.6" strokeOpacity="0.55" />
        <path className="terracotta" d={fins} stroke="var(--bp-mark)" strokeWidth="1.7" />
        <g className="ink" style={{ '--d': '0.3s' } as CSSProperties}>
          <rect pathLength={1} x="220" y={TOWER.base} width="240" height="120" strokeWidth="1.5" />
          <rect pathLength={1} x="306" y="616" width="68" height="64" fill="var(--bp-bg)" strokeWidth="1.1" />
          <path pathLength={1} d={`M340 616V${GROUND} M335 648V656 M345 648V656`} strokeWidth="0.9" />
          <path pathLength={1} d="M284 606H396" strokeWidth="3" />
        </g>

        {/* Version 2 arrives as a sheet of tracing paper */}
        <g className="tracing" stroke="none">
          <path d="M-14 96H640L694 150V716H-14Z" fill="rgba(214,230,243,0.09)" stroke="var(--bp-line-strong)" strokeWidth="1" />
          <path d="M640 96V150H694" stroke="var(--bp-line-strong)" strokeWidth="1" fill="rgba(214,230,243,0.12)" />
          <text x="12" y="134" fontSize="22" fill="var(--bp-ink)" className="tracing-label">
            Version 2
          </text>
        </g>

        {CHANGES.map((c) => (
          <g key={c.n} className={`change change-${c.n}`} style={{ '--n': c.n } as CSSProperties}>
            <path pathLength={1} d={c.cloud} stroke="var(--bp-mark)" strokeWidth="2" className="cloud" />
            <g className="tag">
              <path d={`M${c.x - 18} ${c.y + 14}L${c.x} ${c.y - 17}L${c.x + 18} ${c.y + 14}Z`} fill="var(--bp-bg)" stroke="var(--bp-mark)" strokeWidth="1.6" />
              <text x={c.x} y={c.y + 9} textAnchor="middle" fontSize="16" fontWeight="500" fill="var(--bp-mark)" stroke="none">
                {c.n}
              </text>
            </g>
          </g>
        ))}

        {/* Reviewer's tick on the corner of the entrance */}
        <g className="approved-tick">
          <circle cx="460" cy="560" r="17" fill="var(--bp-mark)" stroke="none" />
          <path pathLength={1} d="M452 561L458 567L469 554.500" stroke="var(--bp-bg)" strokeWidth="3.4" />
        </g>
      </g>
    </svg>
  );
}
