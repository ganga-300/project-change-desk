/** Outdated-materials tracker, through the real API: approval -> flagged material -> marked as updated. */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { prisma } from '../lib/prisma';
import { createTestOrg, deleteTestOrgs, FakeAiProvider, sampleChanges, V1, V2, type TestOrg } from './helpers';

const app = createApp({ aiProvider: new FakeAiProvider(sampleChanges) });
let A: TestOrg;
let B: TestOrg;

const call = (method: 'get' | 'post' | 'delete', path: string, token: string) =>
  request(app)[method](`/api/materials${path}`).set({ Authorization: `Bearer ${token}` });
const brochure = (projectId: string, over: object = {}) => ({
  projectId, name: 'Launch brochure', type: 'BROCHURE', department: 'MARKETING', facts: ['Entrance facade'], ...over,
});
const byName = async (name: string) => (await call('get', '', A.tokens.marketing)).body.find((m: { name: string }) => m.name === name);

beforeAll(async () => {
  [A, B] = await Promise.all([createTestOrg('standard'), createTestOrg('standard')]);
});
afterAll(async () => {
  await deleteTestOrgs([A?.orgId, B?.orgId].filter(Boolean));
  await prisma.$disconnect();
});

describe('outdated-materials tracker', () => {
  let brochureId: string;
  let changeIds: Record<string, string>;
  const decide = (field: string, body: object) =>
    request(app).post(`/api/changes/${changeIds[field]}/decision`).set({ Authorization: `Bearer ${A.tokens.reviewer}` }).send(body);

  it('lets only marketing add materials, and only to its own projects', async () => {
    expect((await call('post', '', A.tokens.designer).send(brochure(A.projectId))).status).toBe(403);
    expect((await call('post', '', A.tokens.reviewer).send(brochure(A.projectId))).status).toBe(403);
    expect((await call('post', '', B.tokens.marketing).send(brochure(A.projectId))).status).toBe(404);
    const res = await call('post', '', A.tokens.marketing).send(brochure(A.projectId));
    expect(res.status).toBe(201);
    brochureId = res.body.id;
    await call('post', '', A.tokens.marketing).send(brochure(A.projectId, { name: 'Amenity sheet', facts: ['Clubhouse area'] })).expect(201);
    await call('post', '', A.tokens.marketing).send(brochure(A.projectId, { name: 'Both facts', facts: ['Entrance facade', 'Clubhouse area'] })).expect(201);
  });

  it('rejects invalid input, including unsafe links', async () => {
    const post = (over: object) => call('post', '', A.tokens.marketing).send(brochure(A.projectId, over));
    expect((await post({ url: 'javascript:alert(1)' })).status).toBe(400);
    expect((await post({ facts: [] })).status).toBe(400);
    expect((await post({ facts: ['...'] })).status).toBe(400);
    expect((await post({ name: ' ' })).status).toBe(400);
  });

  it('suggests facts from the current brief, within the organisation', async () => {
    const up = (text: string) =>
      request(app).post(`/api/projects/${A.projectId}/versions`).set({ Authorization: `Bearer ${A.tokens.designer}` }).attach('file', Buffer.from(text), 'b.txt');
    await up(V1);
    const v2 = await up(V2);
    changeIds = Object.fromEntries(v2.body.comparison.changes.map((c: { field: string; id: string }) => [c.field, c.id]));
    const facts = await call('get', `/facts?projectId=${A.projectId}`, A.tokens.marketing);
    expect(facts.body).toEqual(['Entrance facade', 'Clubhouse area', 'Sales gallery opening', 'Apartment mix']);
    expect((await call('get', `/facts?projectId=${A.projectId}`, B.tokens.marketing)).status).toBe(404);
  });

  it('flags only materials that state the approved fact, with a due date', async () => {
    expect((await byName('Launch brochure')).openFlags).toEqual([]);
    expect((await decide('Entrance facade', { decision: 'APPROVED' })).status).toBe(200);
    const [flag] = (await byName('Launch brochure')).openFlags;
    expect(flag.change).toMatchObject({ field: 'Entrance facade', oldValue: 'limestone', newValue: 'terracotta' });
    const days = (new Date(flag.dueAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(2.9);
    expect(days).toBeLessThanOrEqual(3);
    expect((await byName('Amenity sheet')).openFlags).toEqual([]);
  });

  it('resolves only the changes the user saw, once, and only for marketing in that organisation', async () => {
    const seen = (await byName('Both facts')).openFlags.map((f: { id: string }) => f.id);
    const { id } = await byName('Both facts');
    // A second change is approved after the user loaded the page.
    expect((await decide('Clubhouse area', { decision: 'APPROVED' })).status).toBe(200);
    expect((await call('post', `/${id}/updated`, A.tokens.reviewer).send({ flagIds: seen })).status).toBe(403);
    expect((await call('post', `/${id}/updated`, B.tokens.marketing).send({ flagIds: seen })).status).toBe(404);
    expect((await call('post', `/${id}/updated`, A.tokens.marketing).send({ flagIds: seen })).body).toEqual({ resolved: 1 });
    expect((await call('post', `/${id}/updated`, A.tokens.marketing).send({ flagIds: seen })).status).toBe(409);
    const after = await byName('Both facts');
    expect(after.openFlags.map((f: { change: { field: string } }) => f.change.field)).toEqual(['Clubhouse area']);
    expect(after.lastUpdate.by.name).toMatch(/^marketing/);
  });

  it('keeps organisations apart and removes materials', async () => {
    expect((await call('get', '', B.tokens.marketing)).body).toEqual([]);
    expect((await call('delete', `/${brochureId}`, B.tokens.marketing)).status).toBe(404);
    expect((await call('delete', `/${brochureId}`, A.tokens.designer)).status).toBe(403);
    expect((await call('delete', `/${brochureId}`, A.tokens.marketing)).status).toBe(204);
    expect(await byName('Launch brochure')).toBeUndefined();
  });
});

describe('a rejected change', () => {
  it('does not flag anything', async () => {
    await call('post', '', B.tokens.marketing).send(brochure(B.projectId)).expect(201);
    const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
    let last;
    for (const text of [V1, V2]) {
      last = await request(app).post(`/api/projects/${B.projectId}/versions`).set(auth(B.tokens.designer)).attach('file', Buffer.from(text), 'b.txt');
    }
    const change = last!.body.comparison.changes.find((c: { field: string }) => c.field === 'Entrance facade');
    await request(app).post(`/api/changes/${change.id}/decision`).set(auth(B.tokens.reviewer)).send({ decision: 'REJECTED', comment: 'No' }).expect(200);
    expect((await call('get', '', B.tokens.marketing)).body[0].openFlags).toEqual([]);
  });
});
