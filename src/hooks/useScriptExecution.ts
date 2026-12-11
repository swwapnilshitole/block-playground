import { useCallback, useEffect, useRef, useState } from 'react';
import { executeBlocks } from '../engine/scriptRunner';
import type { Point, SpeechBubble, SpriteModel } from '../types';
import { distanceBetween, getCollisions, separatePair } from '../utils/collision';

const COLLISION_RELEASE_DISTANCE = 92;
const COLLISION_POLL_INTERVAL = 45;
const COLLISION_HIGHLIGHT_DURATION = 2600;

function clamp(value: number, min: number, max: number): number {
  return Number(Math.min(max, Math.max(min, value)).toFixed(2));
}

function clampPoint(point: Point): Point {
  return { x: clamp(point.x, -240, 240), y: clamp(point.y, -180, 180) };
}

function pairKey(firstId: string, secondId: string): string {
  return [firstId, secondId].sort().join(':');
}

export function useScriptExecution(createInitialSprites: () => SpriteModel[]) {
  const [sprites, setSprites] = useState(createInitialSprites);
  const [running, setRunning] = useState(false);
  const [bubbles, setBubbles] = useState<Record<string, SpeechBubble | undefined>>({});
  const [collidingIds, setCollidingIds] = useState<string[]>([]);
  const [swapCount, setSwapCount] = useState(0);
  const [runtimeError, setRuntimeError] = useState('');
  const spritesRef = useRef(sprites);
  const runningRef = useRef(false);
  const runnersRef = useRef(new Map<string, AbortController>());
  const runEpochRef = useRef(new Map<string, number>());
  const cooldownRef = useRef(new Set<string>());
  const baselineRef = useRef<SpriteModel[] | null>(null);
  const highlightTimersRef = useRef(new Map<string, number>());

  const updateSprites = useCallback((update: (current: SpriteModel[]) => SpriteModel[]) => {
    const next = update(spritesRef.current);
    spritesRef.current = next;
    setSprites(next);
  }, []);

  const cancelActiveRunners = useCallback(() => {
    runningRef.current = false;
    for (const controller of runnersRef.current.values()) controller.abort();
    runnersRef.current.clear();
    for (const timer of highlightTimersRef.current.values()) window.clearTimeout(timer);
    highlightTimersRef.current.clear();
    runEpochRef.current.clear();
    cooldownRef.current.clear();
  }, []);

  const stopExecution = useCallback(() => {
    cancelActiveRunners();
    setRunning(false);
    setBubbles({});
    setCollidingIds([]);
  }, [cancelActiveRunners]);

  const updatePosition = useCallback((id: string, point: Point) => {
    const bounded = clampPoint(point);
    updateSprites((current) => current.map((sprite) => sprite.id === id
      ? { ...sprite, x: bounded.x, y: bounded.y }
      : sprite));
  }, [updateSprites]);

  const launchSprite = useCallback((id: string) => {
    const sprite = spritesRef.current.find((item) => item.id === id);
    if (!sprite || !runningRef.current) return;

    runnersRef.current.get(id)?.abort();
    const controller = new AbortController();
    const epoch = (runEpochRef.current.get(id) ?? 0) + 1;
    runEpochRef.current.set(id, epoch);
    runnersRef.current.set(id, controller);

    const context = {
      signal: controller.signal,
      isCurrent: () => runningRef.current && runEpochRef.current.get(id) === epoch,
      readPosition: () => {
        const current = spritesRef.current.find((item) => item.id === id);
        return current ? { x: current.x, y: current.y } : { x: 0, y: 0 };
      },
      readDirection: () => spritesRef.current.find((item) => item.id === id)?.direction ?? 0,
      updatePosition: (point: Point) => updatePosition(id, point),
      updateDirection: (direction: number) => {
        updateSprites((current) => current.map((item) => item.id === id ? { ...item, direction } : item));
      },
      setBubble: (bubble: SpeechBubble | null) => {
        setBubbles((current) => {
          const next = { ...current };
          if (bubble) next[id] = bubble;
          else delete next[id];
          return next;
        });
      },
    };

    void executeBlocks(sprite.script, context).catch((error: unknown) => {
      if (controller.signal.aborted || runEpochRef.current.get(id) !== epoch) return;
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setRuntimeError(error instanceof Error ? error.message : 'An unexpected script execution error occurred.');
      stopExecution();
    }).finally(() => {
      if (runnersRef.current.get(id) !== controller) return;
      runnersRef.current.delete(id);
      if (runningRef.current && runnersRef.current.size === 0) {
        runningRef.current = false;
        setRunning(false);
      }
    });
  }, [stopExecution, updatePosition, updateSprites]);

  const startExecution = useCallback(() => {
    if (runningRef.current) return;
    setRuntimeError('');
    baselineRef.current = spritesRef.current.map((sprite) => ({ ...sprite }));
    cooldownRef.current.clear();
    setSwapCount(0);
    setBubbles({});
    runningRef.current = true;
    setRunning(true);
    for (const sprite of spritesRef.current) launchSprite(sprite.id);
  }, [launchSprite]);

  useEffect(() => {
    if (!running) return undefined;
    const interval = window.setInterval(() => {
      for (const key of [...cooldownRef.current]) {
        const [firstId, secondId] = key.split(':');
        const current = spritesRef.current;
        const first = current.find((sprite) => sprite.id === firstId);
        const second = current.find((sprite) => sprite.id === secondId);
        if (!first || !second || distanceBetween(first, second) > COLLISION_RELEASE_DISTANCE) {
          cooldownRef.current.delete(key);
        }
      }

      for (const pair of getCollisions(spritesRef.current)) {
        const key = pairKey(pair.firstId, pair.secondId);
        if (cooldownRef.current.has(key)) continue;
        const current = spritesRef.current;
        const first = current.find((sprite) => sprite.id === pair.firstId);
        const second = current.find((sprite) => sprite.id === pair.secondId);
        if (!first || !second) continue;

        cooldownRef.current.add(key);
        const [nudgedFirst, nudgedSecond] = separatePair(first, second);
        updateSprites((latest) => latest.map((sprite) => {
          if (sprite.id === first.id) return { ...sprite, ...clampPoint(nudgedFirst), script: second.script };
          if (sprite.id === second.id) return { ...sprite, ...clampPoint(nudgedSecond), script: first.script };
          return sprite;
        }));
        setBubbles((currentBubbles) => {
          const next = { ...currentBubbles };
          delete next[first.id];
          delete next[second.id];
          return next;
        });
        setSwapCount((count) => count + 1);
        setCollidingIds((ids) => [...new Set([...ids, first.id, second.id])]);

        const previousTimer = highlightTimersRef.current.get(key);
        if (previousTimer) window.clearTimeout(previousTimer);
        const timer = window.setTimeout(() => {
          setCollidingIds((ids) => ids.filter((id) => id !== first.id && id !== second.id));
          highlightTimersRef.current.delete(key);
        }, COLLISION_HIGHLIGHT_DURATION);
        highlightTimersRef.current.set(key, timer);
        launchSprite(first.id);
        launchSprite(second.id);
      }
    }, COLLISION_POLL_INTERVAL);

    return () => window.clearInterval(interval);
  }, [launchSprite, running, updateSprites]);

  useEffect(() => cancelActiveRunners, [cancelActiveRunners]);

  const resetExecution = useCallback(() => {
    stopExecution();
    const baseline = baselineRef.current;
    if (baseline) updateSprites(() => baseline.map((sprite) => ({ ...sprite })));
    baselineRef.current = null;
    setRuntimeError('');
  }, [stopExecution, updateSprites]);

  const replaceSprites = useCallback((next: SpriteModel[]) => {
    stopExecution();
    updateSprites(() => next);
    baselineRef.current = null;
    setSwapCount(0);
    setRuntimeError('');
  }, [stopExecution, updateSprites]);

  const deleteSprite = useCallback((id: string) => {
    if (spritesRef.current.length <= 1) return;
    runnersRef.current.get(id)?.abort();
    runnersRef.current.delete(id);
    runEpochRef.current.delete(id);
    for (const [key, timer] of highlightTimersRef.current) {
      if (key.split(':').includes(id)) {
        window.clearTimeout(timer);
        highlightTimersRef.current.delete(key);
        cooldownRef.current.delete(key);
      }
    }
    setBubbles((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setCollidingIds((current) => current.filter((spriteId) => spriteId !== id));
    updateSprites((current) => current.filter((sprite) => sprite.id !== id));
    if (runningRef.current && runnersRef.current.size === 0) {
      runningRef.current = false;
      setRunning(false);
    }
  }, [updateSprites]);

  return {
    sprites,
    running,
    bubbles,
    collidingIds,
    swapCount,
    runtimeError,
    updateSprites,
    updatePosition,
    startExecution,
    stopExecution,
    resetExecution,
    replaceSprites,
    deleteSprite,
    dismissRuntimeError: () => setRuntimeError(''),
  };
}
