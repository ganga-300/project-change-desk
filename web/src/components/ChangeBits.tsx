import type { Certainty } from '../lib/types';
import { Badge } from './ui';

export function CertaintyBadge({ certainty, rationale }: { certainty: Certainty; rationale: string | null }) {
  return certainty === 'INFERRED' ? (
    <Badge tone="inferred" title={rationale ?? undefined}>
      Inferred impact
    </Badge>
  ) : (
    <Badge tone="neutral">Stated in brief</Badge>
  );
}
