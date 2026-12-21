import { AppError } from '../../lib/errors';
import type { ProjectRepository } from './project.repository';

export class ProjectService {
  constructor(private readonly repo: ProjectRepository) {}

  async list(orgId: string) {
    const projects = await this.repo.listForOrg(orgId);
    return projects.map(({ changes, _count, ...p }) => ({
      ...p,
      versionCount: _count.versions,
      pendingChangeCount: changes.length,
    }));
  }

  /** Returns 404 (not 403) for other organisations' projects so ids cannot be probed. */
  async get(orgId: string, projectId: string) {
    const project = await this.repo.findForOrg(orgId, projectId);
    if (!project) throw AppError.notFound('Project not found');
    return project;
  }
}
