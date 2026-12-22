import type { ReactNode } from 'react';

export interface Highlight {
  id: string;
  text: string | null;
  active: boolean;
}

/**
 * Renders document text with each evidence quote wrapped in <mark>. Matching is case-insensitive;
 * quotes that cannot be found are simply not highlighted (the change is already flagged as unverified).
 */
export function HighlightedDocument({ content, highlights }: { content: string; highlights: Highlight[] }) {
  const lower = content.toLowerCase();
  const ranges = highlights
    .filter((h) => h.text)
    .map((h) => {
      const start = lower.indexOf(h.text!.toLowerCase());
      return start < 0 ? null : { start, end: start + h.text!.length, h };
    })
    .filter((r): r is { start: number; end: number; h: Highlight } => r !== null)
    .sort((a, b) => a.start - b.start);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue; // skip overlaps
    nodes.push(content.slice(cursor, r.start));
    nodes.push(
      <mark
        key={r.h.id}
        data-active={r.h.active || undefined}
        className={r.h.active ? 'rounded-[2px] bg-brand px-0.5 text-white' : 'rounded-[2px] bg-pending-bg px-0.5 text-ink'}
      >
        {content.slice(r.start, r.end)}
      </mark>,
    );
    cursor = r.end;
  }
  nodes.push(content.slice(cursor));
  return <p className="whitespace-pre-wrap text-[13px] leading-6">{nodes}</p>;
}
