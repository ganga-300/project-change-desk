import { describe, expect, it } from 'vitest';
import { factNamesIn, factsMatch, uniqueFacts } from './facts';

describe('fact matching', () => {
  it('matches the same fact when the label varies', () => {
    expect(factsMatch('Entrance facade', 'entrance  Facade')).toBe(true);
    expect(factsMatch('Clubhouse area', 'Clubhouse')).toBe(true);
    expect(factsMatch('Sales gallery opening', 'Opening of the sales gallery')).toBe(true);
  });

  it('does not match different facts, even with a shared word', () => {
    expect(factsMatch('Clubhouse area', 'Lobby area')).toBe(false);
    expect(factsMatch('Entrance facade', 'Apartment mix')).toBe(false);
    expect(factsMatch('Entrance facade', '...')).toBe(false);
  });

  it('reads fact names from a brief', () => {
    const text = 'Project: Cedar Heights (fictional). Entrance facade: limestone. Clubhouse area: 1,200 sqm. Apartment mix: 2 and 3 BHK.';
    expect(factNamesIn(text)).toEqual(['Entrance facade', 'Clubhouse area', 'Apartment mix']);
  });

  it('removes duplicate names', () => {
    expect(uniqueFacts(['Entrance facade', 'entrance facade', ' ', 'Clubhouse area'])).toEqual(['Entrance facade', 'Clubhouse area']);
  });
});
