import { AppError } from '../../lib/errors';
import type { DomainEvents } from '../../lib/eventBus';
import type { AuthContext } from '../../types/express';
import { OrgConfigFactory } from '../organizations/orgConfig';
import { factNamesIn, factsMatch, uniqueFacts } from './facts';
import type { MaterialRepository, NewMaterial } from './material.repository';

const DAY_MS = 24 * 60 * 60 * 1000;

export class MaterialService {
  constructor(private readonly repo: MaterialRepository) {}

  async list(orgId: string, projectId?: string) {
    const items = await this.repo.list(orgId, projectId);
    return items.map(({ flags, ...m }) => {
      const updates = flags.filter((f) => f.resolvedAt).sort((a, b) => b.resolvedAt!.getTime() - a.resolvedAt!.getTime());
      return {
        id: m.id,
        name: m.name,
        type: m.type,
        department: m.department,
        url: m.url,
        facts: m.facts,
        project: m.project,
        openFlags: flags
          .filter((f) => !f.resolvedAt)
          .map((f) => ({ id: f.id, dueAt: f.dueAt, createdAt: f.createdAt, change: f.changeItem })),
        lastUpdate: updates[0] ? { at: updates[0].resolvedAt, by: updates[0].resolvedBy } : null,
      };
    });
  }

  /** Names a user can pick from: facts in the current brief plus every approved change so far. */
  async suggestFacts(orgId: string, projectId: string) {
    const project = await this.repo.findProject(orgId, projectId);
    if (!project) throw AppError.notFound('Project not found');
    return uniqueFacts([...factNamesIn(project.currentVersion?.approvedContent ?? project.currentVersion?.content ?? ''), ...project.changes.map((c) => c.field)]);
  }

  async create(auth: AuthContext, input: NewMaterial) {
    if (!(await this.repo.findProject(auth.orgId, input.projectId))) throw AppError.notFound('Project not found');
    const facts = uniqueFacts(input.facts);
    if (facts.length === 0) throw AppError.badRequest('Choose at least one fact this material states');
    return this.repo.create(auth.orgId, auth.userId, { ...input, facts });
  }

  /** Resolves only the flags the user saw, so a change approved in the meantime stays open. */
  async markUpdated(auth: AuthContext, materialId: string, flagIds: string[]) {
    if (!(await this.repo.findActive(auth.orgId, materialId))) throw AppError.notFound('Material not found');
    const resolved = await this.repo.resolve(auth.orgId, materialId, flagIds, auth.userId);
    if (resolved === 0) throw AppError.conflict('These changes were already marked as handled');
    return { resolved };
  }

  async archive(auth: AuthContext, materialId: string) {
    if ((await this.repo.archive(auth.orgId, materialId)) === 0) throw AppError.notFound('Material not found');
  }

  /** Runs after an approval: flags every material of the project that states the changed fact. */
  async flagOutdated(e: DomainEvents['change.approved']) {
    const materials = await this.repo.listFacts(e.orgId, e.projectId);
    const affected = materials.filter((m) => m.facts.some((fact) => factsMatch(fact, e.field))).map((m) => m.id);
    if (affected.length === 0) return;
    const { materialUpdateDays } = OrgConfigFactory.create(await this.repo.findOrg(e.orgId));
    await this.repo.flag(e.orgId, e.changeItemId, affected, new Date(Date.now() + materialUpdateDays * DAY_MS));
  }
}
