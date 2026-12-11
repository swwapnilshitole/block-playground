import { describe, expect, it } from 'vitest';
import { distanceBetween, getCollisions, separatePair } from './collision';

describe('collision helpers', () => {
  it('detects all pairs at or inside the collision radius', () => {
    const sprites = [
      { id: 'cat', x: 0, y: 0 },
      { id: 'buddy', x: 62, y: 0 },
      { id: 'rocket', x: 200, y: 0 },
    ];

    expect(getCollisions(sprites)).toEqual([
      { firstId: 'cat', secondId: 'buddy', distance: 62 },
    ]);
  });

  it('separates colliding sprites to the requested distance without mutating inputs', () => {
    const first = { id: 'cat', x: 0, y: 0 };
    const second = { id: 'buddy', x: 20, y: 0 };

    const [separatedFirst, separatedSecond] = separatePair(first, second, 76);

    expect(distanceBetween(separatedFirst, separatedSecond)).toBeCloseTo(76);
    expect(first).toEqual({ id: 'cat', x: 0, y: 0 });
    expect(second).toEqual({ id: 'buddy', x: 20, y: 0 });
  });

  it('nudges sprites apart when they occupy the same position', () => {
    const [first, second] = separatePair({ x: 4, y: 7 }, { x: 4, y: 7 }, 76);

    expect(distanceBetween(first, second)).toBeCloseTo(76);
    expect(first.y).toBe(7);
    expect(second.y).toBe(7);
  });
});
