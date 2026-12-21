import { departmentLabel } from '../lib/format';
import type { Certainty, Department } from '../lib/types';
import { Badge } from './ui';

/** Old value struck through, new value underlined: the revision-mark convention used on drawings. */
export function ChangeValue({ oldValue, newValue }: { oldValue: string | null; newValue: string | null }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {oldValue ? (
        <del className="text-rejected decoration-rejected/70" aria-label={`Previous: ${oldValue}`}>
          {oldValue}
        </del>
      ) : (
        <span className="text-faint">Not stated</span>
      )}
      <span aria-hidden className="text-faint">→</span>
      {newValue ? (
        <ins className="font-medium text-approved no-underline underline-offset-2 [text-decoration:underline_2px]" aria-label={`New: ${newValue}`}>
          {newValue}
        </ins>
      ) : (
        <span className="text-faint">Removed</span>
      )}
    </span>
  );
}

export function DepartmentList({ departments }: { departments: Department[] }) {
  return <span className="text-[13px]">{departments.map((d) => departmentLabel[d]).join(', ')}</span>;
}

export function CertaintyBadge({ certainty, rationale }: { certainty: Certainty; rationale: string | null }) {
  return certainty === 'INFERRED' ? (
    <Badge tone="inferred" title={rationale ?? undefined}>
      Inferred impact
    </Badge>
  ) : (
    <Badge tone="neutral">Stated in brief</Badge>
  );
}

export function EvidenceBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge tone="approved">Evidence found in both versions</Badge>
  ) : (
    <Badge tone="rejected" title="The quoted text could not be found in the stored documents. Check the documents before approving.">
      Evidence not found, check manually
    </Badge>
  );
}
