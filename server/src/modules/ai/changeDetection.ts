import { z } from 'zod';

/**
 * Provider-neutral contract for AI change detection (the "target" interface of the Adapter pattern).
 * Services depend on this, never on a vendor SDK, so OpenAI / Groq / Gemini / a test fake
 * are interchangeable.
 */
export interface ChangeDetectionInput {
  projectName: string;
  previousText: string;
  currentText: string;
}

export interface ChangeDetectionResult {
  changes: DetectedChange[];
  model: string;
  usage?: { promptTokens: number; completionTokens: number };
}

export interface ChangeDetectionProvider {
  readonly name: string;
  detectChanges(input: ChangeDetectionInput): Promise<ChangeDetectionResult>;
}

/** Errors the workflow knows how to handle: the comparison is marked FAILED and can be retried. */
export class AiProviderError extends Error {
  constructor(
    public readonly kind: 'NOT_CONFIGURED' | 'TIMEOUT' | 'RATE_LIMITED' | 'PROVIDER_ERROR' | 'INVALID_RESPONSE',
    message: string,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

const DEPARTMENTS = ['DESIGN', 'MARKETING', 'SALES'] as const;

const nullableText = z
  .union([z.string(), z.null()])
  .optional()
  .transform((v) => (typeof v === 'string' && v.trim() ? v.trim() : null));

/** Schema every AI response must satisfy before anything is stored. */
export const detectedChangeSchema = z.object({
  field: z.string().trim().min(1).max(120),
  oldValue: nullableText,
  newValue: nullableText,
  oldEvidence: nullableText,
  newEvidence: nullableText,
  departments: z
    .array(z.string().transform((d) => d.trim().toUpperCase()).pipe(z.enum(DEPARTMENTS)))
    .min(1)
    .transform((d) => [...new Set(d)]),
  suggestedAction: z.string().trim().min(1).max(400),
  certainty: z.string().transform((c) => c.trim().toUpperCase()).pipe(z.enum(['EXPLICIT', 'INFERRED'])),
  rationale: nullableText,
});

export const aiResponseSchema = z.object({ changes: z.array(detectedChangeSchema).max(50) });

export type DetectedChange = z.infer<typeof detectedChangeSchema>;

/**
 * Parses raw model output. Throws AiProviderError('INVALID_RESPONSE') on malformed JSON or schema
 * mismatch, so a bad response is never partially saved.
 */
export function parseAiResponse(raw: string): DetectedChange[] {
  let json: unknown;
  try {
    // Some models wrap JSON in markdown fences despite instructions.
    json = JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ''));
  } catch {
    throw new AiProviderError('INVALID_RESPONSE', 'AI returned malformed JSON');
  }
  const result = aiResponseSchema.safeParse(json);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new AiProviderError(
      'INVALID_RESPONSE',
      `AI response failed validation at "${first.path.join('.')}": ${first.message}`,
    );
  }
  // Drop non-changes: identical old/new values, or nothing on either side.
  return result.data.changes.filter((c) => {
    if (c.oldValue === null && c.newValue === null) return false;
    return c.oldValue === null || c.newValue === null || normalize(c.oldValue) !== normalize(c.newValue);
  });
}

export function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();
}

/**
 * Guards against invented changes: an item is "verified" only if its evidence quotes
 * actually occur in the stored documents. Unverified items are still shown, clearly flagged,
 * so the reviewer decides; they are never silently trusted.
 */
export function verifyEvidence(change: DetectedChange, previousText: string, currentText: string): boolean {
  const prev = normalize(previousText);
  const curr = normalize(currentText);
  const oldOk = change.oldEvidence ? prev.includes(normalize(change.oldEvidence)) : change.oldValue === null;
  const newOk = change.newEvidence ? curr.includes(normalize(change.newEvidence)) : change.newValue === null;
  return oldOk && newOk;
}
