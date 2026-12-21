import type { ChangeDetectionInput } from './changeDetection';

export const SYSTEM_PROMPT = `You compare two versions of a real-estate project brief and report what changed.
Return ONLY a JSON object with this exact shape:
{"changes":[{"field":string,"oldValue":string|null,"newValue":string|null,"oldEvidence":string|null,"newEvidence":string|null,"departments":["DESIGN"|"MARKETING"|"SALES"],"suggestedAction":string,"certainty":"EXPLICIT"|"INFERRED","rationale":string|null}]}

Rules:
- Report only facts that differ between PREVIOUS and CURRENT. Do not report unchanged facts. Never invent values.
- oldEvidence must be an exact, verbatim quote copied from PREVIOUS; newEvidence an exact, verbatim quote from CURRENT. Use null only when the fact is absent from that version (added or removed).
- departments: who is affected. DESIGN = architecture/materials/areas; MARKETING = brochures, visuals, campaigns, launch messaging; SALES = pricing, inventory, sales events, customer commitments.
- suggestedAction: one short, concrete next step for the affected teams (max 25 words).
- certainty: "EXPLICIT" when the change and its impact follow directly from the text; "INFERRED" when you are inferring the impact or interpreting ambiguous wording. Explain inferences in rationale, otherwise rationale is null.
- If nothing changed, return {"changes":[]}.`;

export function buildUserPrompt(input: ChangeDetectionInput): string {
  return `Project: ${input.projectName}

PREVIOUS VERSION:
"""
${input.previousText}
"""

CURRENT VERSION:
"""
${input.currentText}
"""`;
}
