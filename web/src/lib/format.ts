import type { ChangeStatus, ComparisonStatus, Department, MaterialType, Role, VersionStatus } from './types';

const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const dateOnly = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));

export function formatBytes(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

export const roleLabel: Record<Role, string> = { DESIGNER: 'Designer', REVIEWER: 'Reviewer', MARKETING: 'Marketing' };
export const departmentLabel: Record<Department, string> = { DESIGN: 'Design', MARKETING: 'Marketing', SALES: 'Sales' };

export const versionStatusLabel: Record<VersionStatus, string> = {
  BASELINE: 'Baseline',
  PENDING_REVIEW: 'In review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};
export const comparisonStatusLabel: Record<ComparisonStatus, string> = {
  PENDING: 'Queued',
  PROCESSING: 'Analysing',
  COMPLETED: 'Analysed',
  FAILED: 'Analysis failed',
};
export const changeStatusLabel: Record<ChangeStatus, string> = { PENDING: 'Awaiting decision', APPROVED: 'Approved', REJECTED: 'Rejected' };
export const materialTypeLabel: Record<MaterialType, string> = {
  BROCHURE: 'Brochure',
  SALES_DECK: 'Sales deck',
  WEB_PAGE: 'Web page',
  RENDER: 'Render',
  OTHER: 'Other',
};
