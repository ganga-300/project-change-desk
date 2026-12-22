import { apiUrl, tokenStore } from './api';

/** Downloads a stored original file. Uses fetch so the Bearer token is sent (a plain link cannot). */
export async function downloadVersionFile(projectId: string, versionId: string, fileName: string) {
  const res = await fetch(apiUrl(`/projects/${projectId}/versions/${versionId}/file`), {
    headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  // Marketing gets the approved text instead of a PDF that still contains rejected changes.
  const name = blob.type.startsWith('text/plain') ? fileName.replace(/\.pdf$/i, '.txt') : fileName;
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
