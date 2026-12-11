import type { Point } from '../types';

export interface CollisionPair {
  firstId: string;
  secondId: string;
  distance: number;
}

export function distanceBetween(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function getCollisions<T extends Point & { id: string }>(sprites: T[], radius = 62): CollisionPair[] {
  const collisions: CollisionPair[] = [];
  for (let first = 0; first < sprites.length; first += 1) {
    for (let second = first + 1; second < sprites.length; second += 1) {
      const a = sprites[first];
      const b = sprites[second];
      const distance = distanceBetween(a, b);
      if (distance <= radius) collisions.push({ firstId: a.id, secondId: b.id, distance });
    }
  }
  return collisions;
}

export function separatePair<T extends Point>(first: T, second: T, distance = 76): [T, T] {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const length = Math.hypot(dx, dy);
  const halfDistance = distance / 2;
  const directionX = length === 0 ? 1 : dx / length;
  const directionY = length === 0 ? 0 : dy / length;
  const midpointX = (first.x + second.x) / 2;
  const midpointY = (first.y + second.y) / 2;
  return [
    { ...first, x: midpointX - directionX * halfDistance, y: midpointY - directionY * halfDistance },
    { ...second, x: midpointX + directionX * halfDistance, y: midpointY + directionY * halfDistance },
  ];
}
