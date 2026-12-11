import type { Block, BlockType } from '../types';

let nextId = 0;

export function makeId(): string {
  nextId += 1;
  return `block-${Date.now().toString(36)}-${nextId.toString(36)}`;
}

export function createBlock(type: BlockType): Block {
  const id = makeId();
  switch (type) {
    case 'move':
      return { id, type, steps: 10 };
    case 'turn':
      return { id, type, degrees: 15 };
    case 'goto':
      return { id, type, x: 0, y: 0 };
    case 'say':
    case 'think':
      return { id, type, message: 'Hello!', seconds: 2 };
    case 'repeat':
      return { id, type, count: 10, children: [] };
  }
}

export function replaceBlock(blocks: Block[], id: string, update: (block: Block) => Block): Block[] {
  return blocks.map((block) => {
    if (block.id === id) return update(block);
    if (block.type === 'repeat') {
      return { ...block, children: replaceBlock(block.children, id, update) };
    }
    return block;
  });
}

export function removeBlock(blocks: Block[], id: string): Block[] {
  const result: Block[] = [];
  for (const block of blocks) {
    if (block.id === id) continue;
    result.push(block.type === 'repeat'
      ? { ...block, children: removeBlock(block.children, id) }
      : block);
  }
  return result;
}

export function insertBefore(blocks: Block[], targetId: string, inserted: Block): { blocks: Block[]; inserted: boolean } {
  const result: Block[] = [];
  let insertedHere = false;
  for (const block of blocks) {
    if (block.id === targetId && !insertedHere) {
      result.push(inserted);
      insertedHere = true;
    }
    if (block.type === 'repeat') {
      const nested = insertBefore(block.children, targetId, inserted);
      result.push(nested.inserted ? { ...block, children: nested.blocks } : block);
      insertedHere ||= nested.inserted;
    } else {
      result.push(block);
    }
  }
  return { blocks: result, inserted: insertedHere };
}

export function appendToRepeat(blocks: Block[], repeatId: string, inserted: Block): { blocks: Block[]; inserted: boolean } {
  let insertedHere = false;
  const result = blocks.map((block) => {
    if (block.id === repeatId && block.type === 'repeat') {
      insertedHere = true;
      return { ...block, children: [...block.children, inserted] };
    }
    if (block.type === 'repeat') {
      const nested = appendToRepeat(block.children, repeatId, inserted);
      insertedHere ||= nested.inserted;
      return nested.inserted ? { ...block, children: nested.blocks } : block;
    }
    return block;
  });
  return { blocks: result, inserted: insertedHere };
}

export function appendBlock(blocks: Block[], block: Block): Block[] {
  return [...blocks, block];
}
