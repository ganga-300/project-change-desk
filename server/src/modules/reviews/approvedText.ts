export interface DecidedChange {
  field: string;
  oldValue: string | null;
  newValue: string | null;
  oldEvidence: string | null;
  newEvidence: string | null;
}

interface Span {
  start: number;
  end: number;
}

/**
 * The brief in force after a mixed review: the new text with every rejected change put back to its
 * previous wording. A change that cannot be put back safely is never dropped silently; the text
 * then ends with a line saying it was not approved.
 */
export function approvedText(text: string, rejected: DecidedChange[], approved: DecidedChange[]): string {
  const keep = approved.map((c) => valueSpan(text, c) ?? only(find(text, c.newEvidence))).filter((s) => s !== null);
  const edits: (Span & { replacement: string })[] = [];
  const endings: string[] = [];

  for (const c of rejected) {
    // A fact the new version left out: restore its sentence.
    if (c.newValue === null) {
      endings.push(c.oldEvidence ?? notInForce(c));
      continue;
    }
    // Not in the text at all (the AI invented it), so there is nothing to put back.
    if (find(text, c.newEvidence).length === 0 && find(text, c.newValue).length === 0) continue;

    const value = valueSpan(text, c);
    const quote = only(find(text, c.newEvidence));
    const edit =
      c.oldValue !== null && value ? { ...value, replacement: c.oldValue } : quote ? { ...quote, replacement: c.oldEvidence ?? '' } : null;
    if (edit && ![...keep, ...edits].some((s) => s.start < edit.end && edit.start < s.end)) edits.push(edit);
    else endings.push(notInForce(c));
  }

  let result = text;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    const rest = result.slice(e.end);
    result = result.slice(0, e.start) + e.replacement + (e.replacement ? rest : rest.replace(/^ +/, ''));
  }
  return [result.trim(), ...endings].join('\n');
}

function notInForce(c: DecidedChange) {
  const rejected = c.newValue === null ? 'its removal' : `"${c.newValue}"`;
  return `Not approved: ${c.field}, ${rejected}. ${c.oldValue === null ? 'It is not part of the brief.' : `It stays "${c.oldValue}".`}`;
}

/** Where the new value sits inside its own quote, or null when that is not certain. */
function valueSpan(text: string, c: DecidedChange): Span | null {
  const quote = only(find(text, c.newEvidence));
  if (!quote) return null;
  const value = only(find(text.slice(quote.start, quote.end), c.newValue));
  return value && { start: quote.start + value.start, end: quote.start + value.end };
}

const only = (spans: Span[]) => (spans.length === 1 ? spans[0] : null);

/** Whole-word matches, ignoring case, line breaks and quote style (the same tolerance as evidence checks). */
function find(text: string, phrase: string | null): Span[] {
  const words = phrase?.trim();
  if (!words) return [];
  const pattern = words
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/["“”]/g, '["“”]')
    .replace(/['‘’]/g, "['‘’]")
    .replace(/\s+/g, '\\s+');
  return [...text.matchAll(new RegExp(`(?<!\\w)${pattern}(?!\\w)`, 'gi'))].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}
