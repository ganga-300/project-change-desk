import { describe, expect, it } from 'vitest';
import { AiProviderError, parseAiResponse, verifyEvidence } from './changeDetection';

const V1 = 'Project: Cedar Heights (fictional). Entrance facade: limestone. Clubhouse area: 1,200 sqm. Sales gallery opening: 15 March 2027. Apartment mix: 2 and 3 BHK.';
const V2 = 'Project: Cedar Heights (fictional). Entrance facade: terracotta. Clubhouse area: 1,350 sqm. Sales gallery opening: 22 March 2027. Apartment mix: 2 and 3 BHK.';

const facade = {
  field: 'Entrance facade',
  oldValue: 'limestone',
  newValue: 'terracotta',
  oldEvidence: 'Entrance facade: limestone.',
  newEvidence: 'Entrance facade: terracotta.',
  departments: ['design', 'Marketing'],
  suggestedAction: 'Update renders and brochure.',
  certainty: 'explicit',
  rationale: null,
};

describe('parseAiResponse', () => {
  it('accepts a valid response and normalises departments and certainty', () => {
    const [change] = parseAiResponse(JSON.stringify({ changes: [facade] }));
    expect(change.departments).toEqual(['DESIGN', 'MARKETING']);
    expect(change.certainty).toBe('EXPLICIT');
    expect(change.oldValue).toBe('limestone');
  });

  it('accepts JSON wrapped in markdown fences', () => {
    expect(parseAiResponse('```json\n' + JSON.stringify({ changes: [facade] }) + '\n```')).toHaveLength(1);
  });

  it('rejects malformed JSON with a retryable INVALID_RESPONSE error', () => {
    expect(() => parseAiResponse('{"changes": [')).toThrow(AiProviderError);
    try {
      parseAiResponse('not json');
    } catch (e) {
      expect((e as AiProviderError).kind).toBe('INVALID_RESPONSE');
    }
  });

  it('rejects responses missing required fields or with unknown departments', () => {
    expect(() => parseAiResponse(JSON.stringify({ changes: [{ ...facade, suggestedAction: undefined }] }))).toThrow(/suggestedAction/);
    expect(() => parseAiResponse(JSON.stringify({ changes: [{ ...facade, departments: ['FINANCE'] }] }))).toThrow(AiProviderError);
    expect(() => parseAiResponse(JSON.stringify({ items: [] }))).toThrow(AiProviderError);
  });

  it('drops items where nothing actually changed', () => {
    const unchanged = { ...facade, field: 'Apartment mix', oldValue: '2 and 3 BHK', newValue: '2 and 3 bhk' };
    expect(parseAiResponse(JSON.stringify({ changes: [facade, unchanged] }))).toHaveLength(1);
  });

  it('returns an empty list when the model reports no changes', () => {
    expect(parseAiResponse('{"changes":[]}')).toEqual([]);
  });
});

describe('verifyEvidence (guards against invented changes)', () => {
  const [change] = parseAiResponse(JSON.stringify({ changes: [facade] }));

  it('verifies quotes that appear in both documents', () => {
    expect(verifyEvidence(change, V1, V2)).toBe(true);
  });

  it('flags evidence that does not exist in the documents', () => {
    const invented = { ...change, field: 'Parking', oldEvidence: 'Parking: 200 bays.', newEvidence: 'Parking: 250 bays.' };
    expect(verifyEvidence(invented, V1, V2)).toBe(false);
  });

  it('flags evidence quoted from the wrong version', () => {
    const swapped = { ...change, oldEvidence: change.newEvidence, newEvidence: change.oldEvidence };
    expect(verifyEvidence(swapped, V1, V2)).toBe(false);
  });
});
