import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Point, SpeechBubble, SpriteKind, SpriteModel } from '../types';
import { Character } from './Character';

interface StageProps {
  sprites: SpriteModel[];
  selectedId: string;
  bubbles: Record<string, SpeechBubble | undefined>;
  collidingIds: string[];
  running: boolean;
  onSelect: (id: string) => void;
  onMove: (id: string, point: Point) => void;
  onAdd: (kind: SpriteKind) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDirection: (id: string, direction: number) => void;
}

const spriteOptions: { kind: SpriteKind; label: string; emoji: string }[] = [
  { kind: 'cat', label: 'Cat', emoji: '🐱' },
  { kind: 'beetle', label: 'Buddy', emoji: '🪲' },
  { kind: 'rocket', label: 'Rocket', emoji: '🚀' },
  { kind: 'ball', label: 'Ball', emoji: '🏀' },
];

export function Stage({
  sprites,
  selectedId,
  bubbles,
  collidingIds,
  running,
  onSelect,
  onMove,
  onAdd,
  onDelete,
  onRename,
  onDirection,
}: StageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; offset: Point } | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const selected = sprites.find((sprite) => sprite.id === selectedId) ?? sprites[0];
  const collisionSet = new Set(collidingIds);

  const stagePoint = (event: PointerEvent<HTMLDivElement>): Point => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.round(((event.clientX - rect.left) / rect.width) * 480 - 240),
      y: Math.round(180 - ((event.clientY - rect.top) / rect.height) * 360),
    };
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>, sprite: SpriteModel) => {
    event.stopPropagation();
    onSelect(sprite.id);
    const point = stagePoint(event);
    setDrag({ id: sprite.id, offset: { x: sprite.x - point.x, y: sprite.y - point.y } });
    stageRef.current?.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const point = stagePoint(event);
    onMove(drag.id, { x: point.x + drag.offset.x, y: point.y + drag.offset.y });
  };

  return (
    <aside className="stage-column">
      <section className="panel stage-panel">
        <div className="panel-heading stage-heading">
          <div>
            <p className="eyebrow">LIVE PREVIEW</p>
            <h2>Stage <span className={`stage-live ${running ? 'active' : ''}`}><i />{running ? 'Live' : 'Ready'}</span></h2>
          </div>
          <div className="stage-size">480 <span>×</span> 360</div>
        </div>
        <div
          ref={stageRef}
          className="stage-canvas"
          onPointerMove={moveDrag}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onPointerLeave={() => setDrag(null)}
        >
          <div className="stage-sun" />
          {sprites.map((sprite) => {
            const bubble = bubbles[sprite.id];
            const colliding = collisionSet.has(sprite.id);
            return (
              <div
                className={`stage-sprite ${selectedId === sprite.id ? 'selected' : ''} ${colliding ? 'colliding' : ''}`}
                key={sprite.id}
                style={{ left: `${((sprite.x + 240) / 480) * 100}%`, top: `${((180 - sprite.y) / 360) * 100}%` }}
                onPointerDown={(event) => startDrag(event, sprite)}
                title={`${sprite.name} — x: ${sprite.x}, y: ${sprite.y}`}
              >
                {bubble && (
                  <div className={`speech-bubble ${bubble.kind}`}>
                    {bubble.kind === 'think' && <span className="thought-dots"><i /><i /><i /></span>}
                    {bubble.message || '…'}
                  </div>
                )}
                <Character kind={sprite.kind} className="character-art" rotation={sprite.direction} />
                <span className="sprite-stage-label">{sprite.name}</span>
                {colliding && <span className="collision-flash">✦ SWAP!</span>}
              </div>
            );
          })}
          <span className="stage-coordinate origin">0, 0</span>
          {sprites.length > 1 && <span className="stage-coordinate corner">−240, 180</span>}
        </div>
        <div className="stage-status"><span>⤢</span> Drag sprites to move them <span className="status-dot" /> {sprites.length} {sprites.length === 1 ? 'sprite' : 'sprites'}</div>
      </section>

      <section className="panel sprite-panel">
        <div className="sprite-header">
          <div><p className="eyebrow">YOUR CAST</p><h2>Sprites <span className="count-pill">{sprites.length}</span></h2></div>
          <div className="add-sprite-wrap">
            <button type="button" className="add-sprite-button" onClick={() => setShowAddMenu((shown) => !shown)} aria-expanded={showAddMenu}>
              <span>＋</span> Add sprite
            </button>
            {showAddMenu && (
              <div className="add-sprite-menu">
                {spriteOptions.map((option) => (
                  <button type="button" key={option.kind} onClick={() => { onAdd(option.kind); setShowAddMenu(false); }}>
                    <span>{option.emoji}</span>{option.label}<b>+</b>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="sprite-list">
          {sprites.map((sprite) => {
            const option = spriteOptions.find((item) => item.kind === sprite.kind);
            return (
              <div
                key={sprite.id}
                className={`sprite-chip ${selectedId === sprite.id ? 'active' : ''}`}
              >
                <button type="button" className="sprite-select" onClick={() => onSelect(sprite.id)}>
                  <span className={`sprite-thumb ${sprite.kind}`}><Character kind={sprite.kind} className="thumb-art" /></span>
                  <span className="sprite-chip-name">{sprite.name}</span>
                  <span className="sprite-chip-kind">{option?.label}</span>
                </button>
                {sprites.length > 1 && (
                  <button
                    type="button"
                    className="sprite-remove"
                    aria-label={`Delete ${sprite.name}`}
                    onClick={() => onDelete(sprite.id)}
                  >×</button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {selected && (
        <section className="panel inspector-panel">
          <div className="inspector-heading">
            <div><p className="eyebrow">SPRITE DETAILS</p><h2>Inspector</h2></div>
            <span className={`inspector-icon ${selected.kind}`}><Character kind={selected.kind} className="inspector-art" /></span>
          </div>
          <label className="inspector-name-label">Name
            <input value={selected.name} onChange={(event) => onRename(selected.id, event.target.value)} aria-label="Sprite name" />
          </label>
          <div className="position-fields">
            <label><span className="coord-label x-label">X</span><input type="number" min={-240} max={240} value={selected.x} aria-label="Sprite X position" onChange={(event) => onMove(selected.id, { x: Number(event.target.value), y: selected.y })} /></label>
            <label><span className="coord-label y-label">Y</span><input type="number" min={-180} max={180} value={selected.y} aria-label="Sprite Y position" onChange={(event) => onMove(selected.id, { x: selected.x, y: Number(event.target.value) })} /></label>
          </div>
          <label className="direction-field"><span>Direction</span>
            <div className="direction-input-wrap"><input type="number" value={selected.direction} aria-label="Sprite direction" onChange={(event) => onDirection(selected.id, Number(event.target.value))} /><span>°</span><i>↻</i></div>
          </label>
          <p className="coordinate-note">Stage coordinates: X −240 to 240 · Y −180 to 180</p>
        </section>
      )}
    </aside>
  );
}
