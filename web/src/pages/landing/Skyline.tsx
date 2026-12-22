import type { CSSProperties } from 'react';
import { glow } from './SiteDrawing';
import { useInView } from './motion';

/** The camera pulls back: Cedar Heights is one tower among many. The ground line becomes the page's end. */

const BASE = 520;
// x, width, height, roof
const FRONT: [number, number, number, 'flat' | 'step' | 'slope'][] = [
  [30, 92, 190, 'flat'], [146, 74, 300, 'step'], [250, 120, 150, 'slope'], [398, 86, 250, 'flat'], [518, 92, 180, 'flat'],
  [640, 130, 400, 'step'], [806, 96, 210, 'slope'], [930, 78, 320, 'flat'], [1036, 128, 170, 'flat'],
  [1192, 84, 280, 'step'], [1302, 104, 200, 'slope'],
];
const BACK: [number, number, number][] = [
  [-20, 80, 250], [96, 60, 360], [204, 70, 240], [330, 90, 330], [470, 70, 290], [556, 66, 220],
  [764, 60, 320], [880, 70, 280], [1000, 60, 380], [1130, 80, 260], [1270, 60, 350], [1390, 90, 230],
];

function roof([x, w, h, kind]: (typeof FRONT)[number]) {
  const top = BASE - h;
  const body = `M${x} ${BASE}V${top}`;
  if (kind === 'slope') return `${body}L${x + w} ${top - 26}V${BASE}`;
  if (kind === 'step') return `${body}H${x + w * 0.2}V${top - 22}H${x + w * 0.8}V${top}H${x + w}V${BASE}`;
  return `${body}H${x + w}V${BASE}`;
}

export function Skyline() {
  const { ref, inView } = useInView<SVGSVGElement>(0.25);
  return (
    <svg ref={ref} viewBox="0 0 1440 522" preserveAspectRatio="xMidYMax slice" aria-hidden className={`skyline ${inView ? 'is-visible' : ''}`}>
      <g fill="none" stroke="var(--bp-muted)" strokeOpacity="0.28" strokeWidth="1">
        {BACK.map(([x, w, h]) => (
          <path key={x} className="tower-line" pathLength={1} d={`M${x} ${BASE}V${BASE - h}H${x + w}V${BASE}`} />
        ))}
      </g>
      {FRONT.map((b, i) => {
        const [x, w, h] = b;
        const cols = Math.floor((w - 12) / 16);
        const rows = Math.floor((h - 24) / 22);
        const gap = (w - cols * 16) / 2;
        const light = (r: number, c: number) => glow(r + i * 31, c + i * 17);
        return (
          <g key={x} style={{ '--d': `${i * 0.08}s` } as CSSProperties}>
            <path className="tower-line" pathLength={1} d={roof(b)} fill="var(--sky)" stroke="var(--bp-ink)" strokeWidth="1.3" strokeLinejoin="round" />
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={x + gap + c * 16 + 3}
                  y={BASE - h + 14 + r * 22}
                  width="10"
                  height="12"
                  className={light(r, c) ? 'win lit' : 'win'}
                  style={{ '--lit': `${1.2 + ((r * 7 + c * 3 + i * 5) % 17) * 0.09}s`, '--glow': light(r, c) } as CSSProperties}
                />
              )),
            )}
          </g>
        );
      })}
      <path d={`M-10 ${BASE}H1450`} stroke="var(--bp-ink)" strokeWidth="2" />
    </svg>
  );
}
