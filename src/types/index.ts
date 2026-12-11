export type BlockType = 'move' | 'turn' | 'goto' | 'say' | 'think' | 'repeat';

export type MotionBlock =
  | { id: string; type: 'move'; steps: number }
  | { id: string; type: 'turn'; degrees: number }
  | { id: string; type: 'goto'; x: number; y: number };

export type LooksBlock =
  | { id: string; type: 'say' | 'think'; message: string; seconds: number };

export type RepeatBlock = { id: string; type: 'repeat'; count: number; children: Block[] };

export type Block = MotionBlock | LooksBlock | RepeatBlock;

export type SpriteKind = 'cat' | 'beetle' | 'rocket' | 'ball';

export interface SpriteModel {
  id: string;
  name: string;
  kind: SpriteKind;
  x: number;
  y: number;
  direction: number;
  startX: number;
  startY: number;
  startDirection: number;
  script: Block[];
}

export interface SpeechBubble {
  kind: 'say' | 'think';
  message: string;
}

export interface Point {
  x: number;
  y: number;
}
