import { afterEach, describe, expect, it, vi } from 'vitest';
import { executeBlocks, type RunnerContext } from './scriptRunner';
import type { Block, Point, SpeechBubble } from '../types';

function createContext(signal = new AbortController().signal) {
  let position: Point = { x: 0, y: 0 };
  let direction = 0;
  let bubble: SpeechBubble | null = null;
  const context: RunnerContext = {
    signal,
    isCurrent: () => !signal.aborted,
    readPosition: () => position,
    readDirection: () => direction,
    updatePosition: (next) => { position = next; },
    updateDirection: (next) => { direction = next; },
    setBubble: (next) => { bubble = next; },
  };

  return {
    context,
    readPosition: () => position,
    readDirection: () => direction,
    readBubble: () => bubble,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('script execution', () => {
  it('executes nested repeat blocks and moves along the active direction', async () => {
    vi.useFakeTimers();
    const state = createContext();
    const script: Block[] = [
      { id: 'turn', type: 'turn', degrees: 90 },
      {
        id: 'repeat',
        type: 'repeat',
        count: 2,
        children: [{ id: 'move', type: 'move', steps: 10 }],
      },
    ];

    const execution = executeBlocks(script, state.context);
    await vi.runAllTimersAsync();
    await execution;

    expect(state.readPosition()).toEqual({ x: 0, y: 20 });
    expect(state.readDirection()).toBe(90);
  });

  it('clamps movement to the stage edge', async () => {
    vi.useFakeTimers();
    const state = createContext();
    const script: Block[] = [{ id: 'move', type: 'move', steps: 500 }];

    const execution = executeBlocks(script, state.context);
    await vi.runAllTimersAsync();
    await execution;

    expect(state.readPosition()).toEqual({ x: 240, y: 0 });
  });

  it('cancels a timed speech block and clears its pending timer', async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const state = createContext(controller.signal);
    const execution = executeBlocks([
      { id: 'say', type: 'say', message: 'Hello', seconds: 10 },
    ], state.context);

    expect(state.readBubble()).toEqual({ kind: 'say', message: 'Hello' });
    controller.abort();

    await expect(execution).rejects.toMatchObject({ name: 'AbortError' });
    expect(vi.getTimerCount()).toBe(0);
  });
});
