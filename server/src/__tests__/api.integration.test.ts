/**
 * End-to-end API tests through Express + Prisma against the configured PostgreSQL database.
 * Each run creates two throwaway organisations (A: standard policy, B: strict policy)
 * and deletes them afterwards. The AI provider is a fake, so no API key or cost is involved.
 */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { prisma } from '../lib/prisma';
import { AiProviderError } from '../modules/ai/changeDetection';
import { createTestOrg, deleteTestOrgs, FakeAiProvider, sampleChanges, TEST_PASSWORD, V1, V2, type TestOrg } from './helpers';

const ai = new FakeAiProvider(sampleChanges);
const app = createApp({ aiProvider: ai });
let A: TestOrg;
let B: TestOrg;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const upload = (org: TestOrg, token: string, text: string, name = 'brief.txt') =>
  request(app).post(`/api/projects/${org.projectId}/versions`).set(bearer(token)).attach('file', Buffer.from(text), name);

beforeAll(async () => {
  A = await createTestOrg('standard');
  B = await createTestOrg('strict');
});

afterAll(async () => {
  await deleteTestOrgs([A?.orgId, B?.orgId].filter(Boolean));
  await prisma.$disconnect();
});

describe('authentication', () => {
  it('logs in with valid credentials and rejects wrong ones', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: A.emails.designer, password: TEST_PASSWORD });
    expect(ok.status).toBe(200);
    expect(ok.body.session.user.role).toBe('DESIGNER');
    const bad = await request(app).post('/api/auth/login').send({ email: A.emails.designer, password: 'wrong' });
    expect(bad.status).toBe(401);
  });

  it('rejects requests without a valid token', async () => {
    expect((await request(app).get('/api/projects')).status).toBe(401);
    expect((await request(app).get('/api/projects').set(bearer('forged.token.value'))).status).toBe(401);
  });
});

describe('access control and tenant isolation', () => {
  it('lists only the caller organisation projects', async () => {
    const res = await request(app).get('/api/projects').set(bearer(B.tokens.reviewer));
    expect(res.status).toBe(200);
    expect(res.body.map((p: { id: string }) => p.id)).toEqual([B.projectId]);
  });

  it('returns 404 when another organisation project is requested by direct URL', async () => {
    const res = await request(app).get(`/api/projects/${A.projectId}`).set(bearer(B.tokens.reviewer));
    expect(res.status).toBe(404);
  });

  it('blocks uploads by non-designers', async () => {
    expect((await upload(A, A.tokens.marketing, V1)).status).toBe(403);
    expect((await upload(A, A.tokens.reviewer, V1)).status).toBe(403);
  });

  it('blocks uploads into another organisation project even for a designer', async () => {
    const res = await upload(A, B.tokens.designer, V1);
    expect(res.status).toBe(404);
  });
});

describe('document upload, AI comparison and review workflow', () => {
  let comparisonId: string;
  let changeIds: Record<string, string>;

  it('rejects invalid files', async () => {
    expect((await upload(A, A.tokens.designer, 'hello', 'brief.docx')).status).toBe(400);
    expect((await upload(A, A.tokens.designer, '', 'empty.txt')).status).toBe(400);
    expect((await upload(A, A.tokens.designer, 'not really a pdf', 'fake.pdf')).status).toBe(400);
  });

  it('stores version 1 as the baseline without running AI', async () => {
    const res = await upload(A, A.tokens.designer, V1, 'v1.txt');
    expect(res.status).toBe(201);
    expect(res.body.version).toMatchObject({ versionNumber: 1, status: 'BASELINE' });
    expect(res.body.comparison).toBeNull();
    expect(ai.calls).toBe(0);
  });

  it('keeps version 2 pending and records a FAILED comparison when the AI times out', async () => {
    ai.failWith = new AiProviderError('TIMEOUT', 'AI request timed out after 30s');
    const res = await upload(A, A.tokens.designer, V2, 'v2.txt');
    ai.failWith = null;
    expect(res.status).toBe(201);
    expect(res.body.version).toMatchObject({ versionNumber: 2, status: 'PENDING_REVIEW' });
    expect(res.body.comparison).toMatchObject({ status: 'FAILED', lastError: 'AI request timed out after 30s', attempts: 1 });
    comparisonId = res.body.comparison.id;
  });

  it('blocks a further upload while a revision is pending', async () => {
    expect((await upload(A, A.tokens.designer, V2, 'v3.txt')).status).toBe(409);
  });

  it('retries the failed comparison and stores validated changes with evidence checks', async () => {
    expect((await request(app).post(`/api/comparisons/${comparisonId}/retry`).set(bearer(A.tokens.marketing))).status).toBe(403);
    const res = await request(app).post(`/api/comparisons/${comparisonId}/retry`).set(bearer(A.tokens.designer));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('COMPLETED');
    expect(res.body.attempts).toBe(2);
    expect(res.body.changes).toHaveLength(2);
    expect(res.body.changes.every((c: { evidenceVerified: boolean }) => c.evidenceVerified)).toBe(true);
    changeIds = Object.fromEntries(res.body.changes.map((c: { field: string; id: string }) => [c.field, c.id]));
  });

  it('prevents non-reviewers and other organisations from approving', async () => {
    const id = changeIds['Entrance facade'];
    const body = { decision: 'APPROVED', comment: 'ok' };
    expect((await request(app).post(`/api/changes/${id}/decision`).set(bearer(A.tokens.designer)).send(body)).status).toBe(403);
    expect((await request(app).post(`/api/changes/${id}/decision`).set(bearer(A.tokens.marketing)).send(body)).status).toBe(403);
    expect((await request(app).post(`/api/changes/${id}/decision`).set(bearer(B.tokens.reviewer)).send(body)).status).toBe(404);
  });

  it('keeps the text and file of a version in review from Marketing', async () => {
    const project = await request(app).get(`/api/projects/${A.projectId}`).set(bearer(A.tokens.marketing));
    const [v2, v1] = project.body.versions as { id: string }[];
    const read = (id: string, token: string, path = '') => request(app).get(`/api/projects/${A.projectId}/versions/${id}${path}`).set(bearer(token));
    expect((await read(v2.id, A.tokens.marketing)).status).toBe(403);
    expect((await read(v2.id, A.tokens.marketing, '/file')).status).toBe(403);
    expect((await read(v2.id, A.tokens.reviewer)).body.content).toBe(V2);
    expect((await read(v1.id, A.tokens.marketing)).body.content).toBe(V1);
  });

  it('enforces the org approval policy (standard: comment required to reject)', async () => {
    const res = await request(app)
      .post(`/api/changes/${changeIds['Clubhouse area']}/decision`)
      .set(bearer(A.tokens.reviewer))
      .send({ decision: 'REJECTED' });
    expect(res.status).toBe(400);
  });

  it('only makes the version current after review, and only approved changes reach the feed', async () => {
    const approve = await request(app)
      .post(`/api/changes/${changeIds['Entrance facade']}/decision`)
      .set(bearer(A.tokens.reviewer))
      .send({ decision: 'APPROVED' });
    expect(approve.body).toMatchObject({ versionStatus: 'PENDING_REVIEW', remaining: 1 });

    let project = await request(app).get(`/api/projects/${A.projectId}`).set(bearer(A.tokens.reviewer));
    expect(project.body.currentVersion.versionNumber).toBe(1);

    const reject = await request(app)
      .post(`/api/changes/${changeIds['Clubhouse area']}/decision`)
      .set(bearer(A.tokens.reviewer))
      .send({ decision: 'REJECTED', comment: 'Area not signed off' });
    expect(reject.body).toMatchObject({ versionStatus: 'APPROVED', remaining: 0 });

    project = await request(app).get(`/api/projects/${A.projectId}`).set(bearer(A.tokens.reviewer));
    expect(project.body.currentVersion.versionNumber).toBe(2);

    // The rejected area stays out of the brief in force; the uploaded file is unchanged for the review team.
    const version = `/api/projects/${A.projectId}/versions/${project.body.currentVersion.id}`;
    const inForce = V2.replace('1,350 sqm', '1,200 sqm');
    expect((await request(app).get(version).set(bearer(A.tokens.marketing))).body.content).toBe(inForce);
    expect((await request(app).get(`${version}/file`).set(bearer(A.tokens.marketing))).text).toBe(inForce);
    expect((await request(app).get(version).set(bearer(A.tokens.designer))).body).toMatchObject({ content: V2, approvedContent: inForce });
    expect((await request(app).get(`${version}/file`).set(bearer(A.tokens.designer))).text).toBe(V2);

    const again = await request(app)
      .post(`/api/changes/${changeIds['Entrance facade']}/decision`)
      .set(bearer(A.tokens.reviewer))
      .send({ decision: 'REJECTED', comment: 'changed my mind' });
    expect(again.status).toBe(409);

    const feed = await request(app).get('/api/feed').set(bearer(A.tokens.marketing));
    expect(feed.body.map((c: { field: string }) => c.field)).toEqual(['Entrance facade']);
    const otherFeed = await request(app).get('/api/feed').set(bearer(B.tokens.reviewer));
    expect(otherFeed.body).toEqual([]);
  });

  it('alerts affected departments after approval, scoped to the organisation', async () => {
    const marketing = await request(app).get('/api/notifications').set(bearer(A.tokens.marketing));
    expect(marketing.body.unreadCount).toBe(1);
    expect(marketing.body.items[0]).toMatchObject({ department: 'MARKETING', read: false });

    const otherOrg = await request(app).get('/api/notifications').set(bearer(B.tokens.marketing));
    expect(otherOrg.body.items).toEqual([]);

    const history = await request(app).get('/api/reviews/history').set(bearer(A.tokens.reviewer));
    expect(history.body).toHaveLength(2);
  });

  it('compares the next version with the approved text and finalises when two reviewers decide at once', async () => {
    const next = (await upload(A, A.tokens.designer, V2, 'v3.txt')).body.comparison;
    expect(next.baseVersion.content).toContain('Clubhouse area: 1,200 sqm.');
    const results = await Promise.all(
      next.changes.map((c: { id: string }) =>
        request(app).post(`/api/changes/${c.id}/decision`).set(bearer(A.tokens.reviewer)).send({ decision: 'APPROVED' }),
      ),
    );
    expect(results.map((r) => r.body.versionStatus).sort()).toEqual(['APPROVED', 'PENDING_REVIEW']);
  });

  it('records who closed a revision without changes, and why', async () => {
    ai.changes = [];
    const { comparison } = (await upload(A, A.tokens.designer, `${V2} `, 'v4.txt')).body;
    ai.changes = sampleChanges;
    const close = () =>
      request(app).post(`/api/comparisons/${comparison.id}/close`).set(bearer(A.tokens.reviewer)).send({ decision: 'APPROVED', comment: 'Layout only' });
    expect((await close()).body.versionStatus).toBe('APPROVED');
    expect((await close()).status).toBe(409);

    const history = await request(app).get('/api/reviews/history').set(bearer(A.tokens.reviewer));
    const closures = history.body.filter((h: { comparisonId: string | null }) => h.comparisonId === comparison.id);
    expect(closures).toHaveLength(1);
    expect(closures[0]).toMatchObject({ decision: 'APPROVED', comment: 'Layout only', changeItem: null, comparison: { targetVersion: { versionNumber: 4 } } });
    expect(closures[0].reviewer.name).toContain('reviewer');
    expect((await request(app).get('/api/reviews/history').set(bearer(B.tokens.reviewer))).body).toEqual([]);
  });
});

describe('strict approval policy (organisation B)', () => {
  it('requires a comment even when approving', async () => {
    await upload(B, B.tokens.designer, V1, 'v1.txt');
    const v2 = await upload(B, B.tokens.designer, V2, 'v2.txt');
    const changeId = v2.body.comparison.changes[0].id;
    const noComment = await request(app).post(`/api/changes/${changeId}/decision`).set(bearer(B.tokens.reviewer)).send({ decision: 'APPROVED' });
    expect(noComment.status).toBe(400);
    const withComment = await request(app)
      .post(`/api/changes/${changeId}/decision`)
      .set(bearer(B.tokens.reviewer))
      .send({ decision: 'APPROVED', comment: 'Confirmed with client' });
    expect(withComment.status).toBe(200);
  });
});
