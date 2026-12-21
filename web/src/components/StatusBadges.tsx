import { changeStatusLabel, comparisonStatusLabel, versionStatusLabel } from '../lib/format';
import type { ChangeStatus, ComparisonStatus, VersionStatus } from '../lib/types';
import { Badge, type Tone } from './ui';

const versionTone: Record<VersionStatus, Tone> = { BASELINE: 'neutral', PENDING_REVIEW: 'pending', APPROVED: 'approved', REJECTED: 'rejected' };
const comparisonTone: Record<ComparisonStatus, Tone> = { PENDING: 'neutral', PROCESSING: 'pending', COMPLETED: 'approved', FAILED: 'rejected' };
const changeTone: Record<ChangeStatus, Tone> = { PENDING: 'pending', APPROVED: 'approved', REJECTED: 'rejected' };

export const VersionStatusBadge = ({ status }: { status: VersionStatus }) => <Badge tone={versionTone[status]}>{versionStatusLabel[status]}</Badge>;
export const ComparisonStatusBadge = ({ status }: { status: ComparisonStatus }) => (
  <Badge tone={comparisonTone[status]}>{comparisonStatusLabel[status]}</Badge>
);
export const ChangeStatusBadge = ({ status }: { status: ChangeStatus }) => <Badge tone={changeTone[status]}>{changeStatusLabel[status]}</Badge>;
