import type { Block, Point, SpeechBubble } from '../types';

export interface RunnerContext {
  signal: AbortSignal;
  isCurrent: () => boolean;
  readPosition: () => Point;
  readDirection: () => number;
  updatePosition: (position: Point) => void;
  updateDirection: (direction: number) => void;
  setBubble: (bubble: SpeechBubble | null) => void;
}

const X_LIMIT = 240;
const Y_LIMIT = 180;

function assertRunning(context: RunnerContext): void {
  if (context.signal.aborted || !context.isCurrent()) throw new DOMException('Execution cancelled', 'AbortError');
}

function pause(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Execution cancelled', 'AbortError'));
      return;
    }
    const timer = globalThis.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, milliseconds);
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException('Execution cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function bounded(value: number, limit: number): number {
  const clamped = Math.min(limit, Math.max(-limit, value));
  return Number(clamped.toFixed(2));
}

async function executeBlock(block: Block, context: RunnerContext): Promise<void> {
  assertRunning(context);
  if (block.type === 'move') {
    const frames = Math.max(1, Math.min(20, Math.ceil(Math.abs(block.steps) / 3)));
    const start = readPosition(context);
    const direction = readDirection(context);
    const radians = (direction * Math.PI) / 180;
    const dx = block.steps * Math.cos(radians);
    const dy = block.steps * Math.sin(radians);
    for (let frame = 0; frame < frames; frame += 1) {
      assertRunning(context);
      const progress = (frame + 1) / frames;
      context.updatePosition({
        x: bounded(start.x + dx * progress, X_LIMIT),
        y: bounded(start.y + dy * progress, Y_LIMIT),
      });
      await pause(22, context.signal);
    }
  } else if (block.type === 'turn') {
    context.updateDirection(normalizeDirection(readDirection(context) + block.degrees));
  } else if (block.type === 'goto') {
    context.updatePosition({ x: bounded(block.x, X_LIMIT), y: bounded(block.y, Y_LIMIT) });
    await pause(24, context.signal);
  } else if (block.type === 'say' || block.type === 'think') {
    context.setBubble({ kind: block.type, message: block.message });
    await pause(Math.max(0.1, block.seconds) * 1000, context.signal);
    assertRunning(context);
    context.setBubble(null);
  } else if (block.type === 'repeat') {
    const count = Math.max(0, Math.min(1000, Math.floor(block.count)));
    for (let iteration = 0; iteration < count; iteration += 1) {
      for (const child of block.children) await executeBlock(child, context);
    }
  }
  assertRunning(context);
  await pause(60, context.signal);
}

export async function executeBlocks(blocks: Block[], context: RunnerContext): Promise<void> {
  for (const block of blocks) {
    assertRunning(context);
    await executeBlock(block, context);
  }
}

function readPosition(context: RunnerContext): Point {
  return context.readPosition();
}

function readDirection(context: RunnerContext): number {
  return context.readDirection();
}

function normalizeDirection(direction: number): number {
  return ((direction + 180) % 360 + 360) % 360 - 180;
}
