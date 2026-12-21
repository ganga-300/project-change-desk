import { useState } from 'react';
import { ChangeValue } from '../../components/ChangeBits';
import { cx } from '../../components/ui';

type Key = 'facade' | 'club' | 'gallery';

const CHANGES: { key: Key; field: string; old: string; next: string; teams: string }[] = [
  { key: 'facade', field: 'Entrance facade', old: 'limestone', next: 'terracotta', teams: 'Design, Marketing, Sales' },
  { key: 'club', field: 'Clubhouse area', old: '1,200 sqm', next: '1,350 sqm', teams: 'Marketing, Sales' },
  { key: 'gallery', field: 'Sales gallery opening', old: '15 March 2027', next: '22 March 2027', teams: 'Marketing, Sales' },
];

// The two sample briefs from the assignment, split so each quoted sentence can be highlighted.
const DOCS: { label: string; file: string; kind: 'old' | 'new'; parts: (string | { key: Key; text: string })[] }[] = [
  {
    label: 'Version 1, approved',
    file: 'alpha-project-a-v1.txt',
    kind: 'old',
    parts: [
      'Project: Cedar Heights (fictional). ',
      { key: 'facade', text: 'Entrance facade: limestone.' },
      ' ',
      { key: 'club', text: 'Clubhouse area: 1,200 sqm.' },
      ' ',
      { key: 'gallery', text: 'Sales gallery opening: 15 March 2027.' },
      ' Apartment mix: 2 and 3 BHK.',
    ],
  },
  {
    label: 'Version 2, in review',
    file: 'alpha-project-a-v2.txt',
    kind: 'new',
    parts: [
      'Project: Cedar Heights (fictional). ',
      { key: 'facade', text: 'Entrance facade: terracotta.' },
      ' ',
      { key: 'club', text: 'Clubhouse area: 1,350 sqm.' },
      ' ',
      { key: 'gallery', text: 'Sales gallery opening: 22 March 2027.' },
      ' Apartment mix: 2 and 3 BHK.',
    ],
  },
];

/** Pick a change and its quotes light up in both documents, as on the real review screen. */
export function EvidenceDemo() {
  const [active, setActive] = useState<Key>('facade');
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
      <div role="radiogroup" aria-label="Choose a change to see its evidence" className="flex flex-col gap-2">
        {CHANGES.map((c) => {
          const on = c.key === active;
          return (
            <button
              key={c.key}
              role="radio"
              aria-checked={on}
              onClick={() => setActive(c.key)}
              className={cx(
                'rounded-[8px] border px-4 py-3.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-300',
                on ? 'border-brand/50 bg-surface shadow-[0_0_0_3px_rgba(31,78,121,0.10)]' : 'border-line bg-surface/60 hover:-translate-y-px hover:border-faint/50 hover:bg-surface',
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-semibold">{c.field}</span>
                <span className={cx('h-2 w-2 rounded-full transition-colors', on ? 'bg-brand' : 'bg-line')} />
              </span>
              <span className="mt-1 block text-[14px]">
                <ChangeValue oldValue={c.old} newValue={c.next} />
              </span>
              <span className="mt-1 block text-[12.5px] text-muted">Affects {c.teams}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {DOCS.map((d) => (
          <figure key={d.file} className="flex flex-col overflow-hidden rounded-[8px] border border-line bg-surface shadow-[0_18px_40px_-30px_rgba(13,34,54,0.5)]">
            <figcaption className="flex items-center justify-between gap-2 border-b border-line bg-paper px-4 py-2.5 text-[13px]">
              <span className="font-medium">{d.label}</span>
              <span className="truncate text-[12px] text-muted">{d.file}</span>
            </figcaption>
            <p className="flex-1 px-4 py-4 text-[15px] leading-8">
              {d.parts.map((p, i) =>
                typeof p === 'string' ? (
                  <span key={i} className="text-muted">
                    {p}
                  </span>
                ) : (
                  <mark key={i} className={cx('evidence-mark', p.key === active && (d.kind === 'old' ? 'is-old' : 'is-new'))}>
                    {p.text}
                  </mark>
                ),
              )}
            </p>
            <p className="border-t border-line-soft px-4 py-2.5 text-[12px] text-approved">Quote found word for word in the stored file</p>
          </figure>
        ))}
      </div>
    </div>
  );
}
