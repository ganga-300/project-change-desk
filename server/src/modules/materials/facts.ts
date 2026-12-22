/** Words of a fact name, ignoring case, punctuation and filler. "The Clubhouse-Area" -> ["clubhouse", "area"] */
function words(name: string): string[] {
  const filler = new Set(['the', 'a', 'an', 'of', 'for']);
  return (name.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !filler.has(w));
}

/**
 * Does an AI-labelled change concern a fact a material states? The label can vary between runs
 * ("Clubhouse area" / "Clubhouse"), so it matches when one name contains every word of the other.
 * This prefers an extra check by the team over a brochure that silently stays wrong.
 */
export function factsMatch(a: string, b: string): boolean {
  const [x, y] = [words(a), words(b)];
  if (x.length === 0 || y.length === 0) return false;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.every((w) => long.includes(w));
}

/** Fact names stated as "Label: value" in a brief, offered as suggestions. "Project" names the brief itself. */
export function factNamesIn(text: string): string[] {
  const names = [...text.matchAll(/(?:^|[.\n]\s*)(\p{Lu}[\p{L}\p{N} /-]{1,59}):\s/gu)].map((m) => m[1].trim());
  return uniqueFacts(names.filter((n) => n.toLowerCase() !== 'project'));
}

/** Removes duplicates that differ only in case, punctuation or filler words; keeps the first spelling. */
export function uniqueFacts(names: string[]): string[] {
  const seen = new Map<string, string>();
  for (const n of names) {
    const key = words(n).join(' ');
    if (key && !seen.has(key)) seen.set(key, n.trim());
  }
  return [...seen.values()];
}
