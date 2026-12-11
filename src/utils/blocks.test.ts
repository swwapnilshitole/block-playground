import { describe, expect, it } from 'vitest';
import { appendToRepeat, insertBefore, removeBlock } from './blocks';
import type { Block } from '../types';

const nestedScript: Block[] = [
  {
    id: 'repeat-1',
    type: 'repeat',
    count: 2,
    children: [{ id: 'move-1', type: 'move', steps: 10 }],
  },
  { id: 'say-1', type: 'say', message: 'Hi', seconds: 1 },
];

describe('block tree updates', () => {
  it('inserts before a nested target without mutating the original tree', () => {
    const inserted: Block = { id: 'turn-1', type: 'turn', degrees: 90 };

    const result = insertBefore(nestedScript, 'move-1', inserted);

    expect(result.inserted).toBe(true);
    expect(result.blocks[0]).toMatchObject({
      type: 'repeat',
      children: [
        { id: 'turn-1', type: 'turn' },
        { id: 'move-1', type: 'move' },
      ],
    });
    expect(nestedScript[0]).toMatchObject({
      type: 'repeat',
      children: [{ id: 'move-1', type: 'move' }],
    });
  });

  it('appends a block to a nested repeat container', () => {
    const inserted: Block = { id: 'think-1', type: 'think', message: 'Hmm', seconds: 2 };

    const result = appendToRepeat(nestedScript, 'repeat-1', inserted);

    expect(result.inserted).toBe(true);
    expect(result.blocks[0]).toMatchObject({
      type: 'repeat',
      children: [{ id: 'move-1' }, { id: 'think-1' }],
    });
    expect(nestedScript[0]).toMatchObject({ type: 'repeat', children: [{ id: 'move-1' }] });
  });

  it('removes nested blocks while retaining unrelated siblings', () => {
    expect(removeBlock(nestedScript, 'move-1')).toEqual([
      { id: 'repeat-1', type: 'repeat', count: 2, children: [] },
      { id: 'say-1', type: 'say', message: 'Hi', seconds: 1 },
    ]);
  });
});
