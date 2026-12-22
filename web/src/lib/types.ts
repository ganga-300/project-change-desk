export type Role = 'DESIGNER' | 'REVIEWER' | 'MARKETING';
export type Department = 'DESIGN' | 'MARKETING' | 'SALES';
export type VersionStatus = 'BASELINE' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
export type ComparisonStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
export type ChangeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type Certainty = 'EXPLICIT' | 'INFERRED';
export type Permission =
  | 'project:read'
  | 'document:upload'
  | 'comparison:run'
  | 'change:review'
  | 'review:read'
  | 'feed:read'
  | 'notification:read'
  | 'material:read'
  | 'material:manage';

export interface Session {
  user: { id: string; name: string; email: string; role: Role; department: Department | null; permissions: Permission[] };
  organization: {
    id: string;
    slug: string;
    name: string;
    branding: { displayName: string; shortName: string; primaryColor: string };
    approval: { strategy: string; description: string };
  };
}

export interface PersonRef {
  id: string;
  name: string;
}

export interface VersionSummary {
  id: string;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: VersionStatus;
  uploadedAt: string;
  uploadedBy: PersonRef | null;
}

export interface ProjectListItem {
  id: string;
  code: string;
  name: string;
  currentVersion: VersionSummary | null;
  versionCount: number;
  pendingChangeCount: number;
}

export interface ComparisonSummary {
  id: string;
  status: ComparisonStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  completedAt: string | null;
  baseVersion: { versionNumber: number };
  targetVersion: { versionNumber: number };
  _count: { changes: number };
}

export interface ProjectDetail {
  id: string;
  code: string;
  name: string;
  currentVersion: VersionSummary | null;
  versions: VersionSummary[];
  comparisons: ComparisonSummary[];
}

export interface ReviewDecision {
  id: string;
  decision: 'APPROVED' | 'REJECTED';
  comment: string | null;
  createdAt: string;
  reviewer: PersonRef;
}

export interface ChangeItem {
  id: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  oldEvidence: string | null;
  newEvidence: string | null;
  evidenceVerified: boolean;
  departments: Department[];
  suggestedAction: string;
  certainty: Certainty;
  rationale: string | null;
  status: ChangeStatus;
  decidedAt: string | null;
  decisions: ReviewDecision[];
}

export interface ComparisonVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  status: VersionStatus;
  uploadedAt: string;
  content: string;
  uploadedBy: PersonRef | null;
}

export interface ComparisonDetail {
  id: string;
  status: ComparisonStatus;
  attempts: number;
  lastError: string | null;
  model: string | null;
  promptTokens: number | null;
  completionTokens: number | null;
  createdAt: string;
  completedAt: string | null;
  project: { id: string; code: string; name: string };
  baseVersion: ComparisonVersion;
  targetVersion: ComparisonVersion;
  changes: ChangeItem[];
  /** Filled only when a revision without changes was decided as a whole. */
  decisions: ReviewDecision[];
}

export interface QueueItem {
  id: string;
  status: ComparisonStatus;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  project: { id: string; code: string; name: string };
  baseVersion: { versionNumber: number };
  targetVersion: { versionNumber: number; fileName: string; uploadedAt: string; uploadedBy: { name: string } | null };
  counts: { total: number; pending: number; approved: number; rejected: number; unverified: number; inferred: number };
}

export interface HistoryItem {
  id: string;
  decision: 'APPROVED' | 'REJECTED';
  comment: string | null;
  createdAt: string;
  reviewer: PersonRef;
  /** Null when a revision without changes was decided as a whole; then comparison is set. */
  changeItem: {
    id: string;
    field: string;
    oldValue: string | null;
    newValue: string | null;
    comparisonId: string;
    project: { id: string; code: string; name: string };
  } | null;
  comparison: { id: string; project: { id: string; code: string; name: string }; targetVersion: { versionNumber: number } } | null;
}

export interface FeedItem {
  id: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  oldEvidence: string | null;
  newEvidence: string | null;
  evidenceVerified: boolean;
  departments: Department[];
  suggestedAction: string;
  certainty: Certainty;
  rationale: string | null;
  decidedAt: string;
  project: { id: string; code: string; name: string };
  comparison: { id: string; baseVersion: { versionNumber: number }; targetVersion: { versionNumber: number } };
  decisions: { comment: string | null; createdAt: string; reviewer: { name: string } }[];
}

export interface NotificationItem {
  id: string;
  department: Department;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  changeItem: { id: string; project: { id: string; code: string; name: string } };
}

export type MaterialType = 'BROCHURE' | 'SALES_DECK' | 'WEB_PAGE' | 'RENDER' | 'OTHER';

export interface MaterialItem {
  id: string;
  name: string;
  type: MaterialType;
  department: Department;
  url: string | null;
  facts: string[];
  project: { id: string; code: string; name: string };
  openFlags: { id: string; dueAt: string; createdAt: string; change: { id: string; field: string; oldValue: string | null; newValue: string | null } }[];
  lastUpdate: { at: string; by: PersonRef | null } | null;
}
