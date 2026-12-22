import { describe, expect, it } from 'vitest';
import { approvedText, type DecidedChange } from './approvedText';

const V2 = 'Entrance facade: terracotta. Clubhouse area: 1,350 sqm. Sales gallery opening: 22 March 2027.';
const facade: DecidedChange = {
  field: 'Entrance facade',
  oldValue: 'limestone',
  newValue: 'terracotta',
  oldEvidence: 'Entrance facade: limestone.',
  newEvidence: 'Entrance facade: terracotta.',
};
const opening: DecidedChange = {
  field: 'Sales gallery opening',
  oldValue: '15 March 2027',
  newValue: '22 March 2027',
  oldEvidence: 'Sales gallery opening: 15 March 2027.',
  newEvidence: 'Sales gallery opening: 22 March 2027.',
};

describe('approvedText (only approved changes become current)', () => {
  it('puts a rejected change back and keeps the approved ones', () => {
    expect(approvedText(V2, [opening], [facade])).toBe('Entrance facade: terracotta. Clubhouse area: 1,350 sqm. Sales gallery opening: 15 March 2027.');
  });

  it('removes a rejected addition and restores a rejected removal', () => {
    const added = { field: 'Parking', oldValue: null, newValue: '200 bays', oldEvidence: null, newEvidence: 'Parking: 200 bays.' };
    expect(approvedText(`${V2} Parking: 200 bays.`, [added], [facade])).toBe(V2);
    const removed = { field: 'Apartment mix', oldValue: '2 and 3 BHK', newValue: null, oldEvidence: 'Apartment mix: 2 and 3 BHK.', newEvidence: null };
    expect(approvedText(V2, [removed], [facade])).toBe(`${V2}\nApartment mix: 2 and 3 BHK.`);
  });

  it('leaves an approved change alone when both share one quote', () => {
    const both = { oldEvidence: 'Facade: limestone, opening 15 March 2027.', newEvidence: 'Facade: terracotta, opening 22 March 2027.' };
    expect(approvedText('Facade: terracotta, opening 22 March 2027.', [{ ...opening, ...both }], [{ ...facade, ...both }])).toBe(
      'Facade: terracotta, opening 15 March 2027.',
    );
  });

  it('says so when a rejected value cannot be put back with certainty', () => {
    const text = `${V2} Launch party: 22 March 2027.`;
    const vague = { ...opening, newEvidence: 'a quote that is not in the brief' };
    expect(approvedText(text, [vague], [facade])).toBe(`${text}\nNot approved: Sales gallery opening, "22 March 2027". It stays "15 March 2027".`);
  });

  it('ignores a rejected change the AI invented', () => {
    const invented = { field: 'Pool', oldValue: 'small', newValue: 'large', oldEvidence: 'Pool: small.', newEvidence: 'Pool: large.' };
    expect(approvedText(V2, [invented], [facade])).toBe(V2);
  });
});
