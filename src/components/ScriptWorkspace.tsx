import type { DragEvent, ReactNode } from 'react';
import type { Block, BlockType } from '../types';

export type DropPayload =
  | { source: 'palette'; type: BlockType }
  | { source: 'workspace'; id: string };

interface ScriptWorkspaceProps {
  blocks: Block[];
  spriteName: string;
  running: boolean;
  onChange: (block: Block) => void;
  onDelete: (id: string) => void;
  onDrop: (payload: DropPayload, targetId?: string, repeatId?: string) => void;
  onClear: () => void;
}

const BLOCK_COLORS: Record<BlockType, string> = {
  move: 'motion',
  turn: 'motion',
  goto: 'motion',
  say: 'looks',
  think: 'looks',
  repeat: 'control',
};

function readPayload(event: DragEvent): DropPayload | null {
  const raw = event.dataTransfer.getData('application/x-block-playground') || event.dataTransfer.getData('text/plain');
  if (!raw) return null;
  try {
    const payload: unknown = JSON.parse(raw);
    if (typeof payload !== 'object' || payload === null || !('source' in payload)) return null;
    const candidate = payload as { source: unknown; type?: unknown; id?: unknown };
    if (candidate.source === 'palette' && typeof candidate.type === 'string' && isBlockType(candidate.type)) {
      return { source: 'palette', type: candidate.type };
    }
    if (candidate.source === 'workspace' && typeof candidate.id === 'string') {
      return { source: 'workspace', id: candidate.id };
    }
  } catch {
    return null;
  }
  return null;
}

function isBlockType(value: string): value is BlockType {
  return value === 'move' || value === 'turn' || value === 'goto' || value === 'say' || value === 'think' || value === 'repeat';
}

function dropHandler(
  event: DragEvent,
  onDrop: ScriptWorkspaceProps['onDrop'],
  targetId?: string,
  repeatId?: string,
): void {
  event.preventDefault();
  event.stopPropagation();
  const payload = readPayload(event);
  if (payload) onDrop(payload, targetId, repeatId);
}

function EditableNumber({
  value,
  onChange,
  ariaLabel,
  min,
  max,
}: {
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  min?: number;
  max?: number;
}) {
  return (
    <input
      className="block-input numeric-input"
      type="number"
      value={value}
      min={min}
      max={max}
      aria-label={ariaLabel}
      draggable={false}
      onDragStart={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

function BlockCard({
  block,
  onChange,
  onDelete,
  onDrop,
}: {
  block: Block;
  onChange: ScriptWorkspaceProps['onChange'];
  onDelete: ScriptWorkspaceProps['onDelete'];
  onDrop: ScriptWorkspaceProps['onDrop'];
}) {
  const color = BLOCK_COLORS[block.type];

  let contents: ReactNode;
  if (block.type === 'move') {
    contents = <>Move <EditableNumber value={block.steps} ariaLabel="Move steps" onChange={(steps) => onChange({ ...block, steps })} /> steps</>;
  } else if (block.type === 'turn') {
    contents = <>Turn <EditableNumber value={block.degrees} ariaLabel="Turn degrees" onChange={(degrees) => onChange({ ...block, degrees })} /> degrees</>;
  } else if (block.type === 'goto') {
    contents = <>Go to x: <EditableNumber value={block.x} ariaLabel="Go to x" min={-240} max={240} onChange={(x) => onChange({ ...block, x })} /> y: <EditableNumber value={block.y} ariaLabel="Go to y" min={-180} max={180} onChange={(y) => onChange({ ...block, y })} /></>;
  } else if (block.type === 'say' || block.type === 'think') {
    contents = (
      <>
        {block.type === 'say' ? 'Say' : 'Think'}
        <input
          className="block-input text-input"
          value={block.message}
          aria-label={`${block.type} message`}
          draggable={false}
          onDragStart={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          onChange={(event) => onChange({ ...block, message: event.target.value })}
        />
        for <EditableNumber value={block.seconds} ariaLabel={`${block.type} seconds`} min={0.1} onChange={(seconds) => onChange({ ...block, seconds })} /> sec
      </>
    );
  } else if (block.type === 'repeat') {
    contents = <>Repeat <EditableNumber value={block.count} ariaLabel="Repeat count" min={0} max={1000} onChange={(count) => onChange({ ...block, count })} /></>;
  }

  return (
    <div
      className={`script-block ${color} ${block.type === 'repeat' ? 'repeat-block' : ''}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        const payload = JSON.stringify({ source: 'workspace', id: block.id });
        event.dataTransfer.setData('application/x-block-playground', payload);
        event.dataTransfer.setData('text/plain', payload);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => dropHandler(event, onDrop, block.id)}
    >
      <div className="block-line">
        <span className="block-grip" aria-hidden="true">⠿</span>
        <span className="block-copy">{contents}</span>
        <button type="button" className="block-delete" aria-label="Delete block" onClick={() => onDelete(block.id)}>×</button>
      </div>
      {block.type === 'repeat' && (
        <div
          className={`repeat-contents ${block.children.length ? '' : 'is-empty'}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => dropHandler(event, onDrop, undefined, block.id)}
        >
          {block.children.length ? block.children.map((child) => (
            <BlockCard key={child.id} block={child} onChange={onChange} onDelete={onDelete} onDrop={onDrop} />
          )) : <span>Drop blocks here</span>}
        </div>
      )}
      {block.type === 'repeat' && <div className="repeat-cap" />}
    </div>
  );
}

export function ScriptWorkspace({ blocks, spriteName, running, onChange, onDelete, onDrop, onClear }: ScriptWorkspaceProps) {
  return (
    <section className="panel workspace-panel">
      <div className="panel-heading workspace-heading">
        <div>
          <p className="eyebrow">MY CODE</p>
          <h2>{spriteName}<span className="heading-muted">’s scripts</span></h2>
        </div>
        <div className="workspace-actions">
          {running && <span className="running-indicator"><i /> Running</span>}
          <button type="button" className="clear-button" onClick={onClear} disabled={blocks.length === 0}>Clear all</button>
        </div>
      </div>
      <div
        className={`script-canvas ${blocks.length ? 'has-blocks' : ''}`}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => dropHandler(event, onDrop)}
      >
        {blocks.length ? (
          <div className="script-stack">
            {blocks.map((block) => <BlockCard key={block.id} block={block} onChange={onChange} onDelete={onDelete} onDrop={onDrop} />)}
            <div className="stack-end">+ drop another block</div>
          </div>
        ) : (
          <div className="empty-workspace">
            <div className="empty-illustration"><span>↘</span><div className="empty-block blue" /><div className="empty-block purple" /></div>
            <h3>Let’s make something!</h3>
            <p>Drag blocks here from the palette<br />or click one to add it.</p>
          </div>
        )}
      </div>
      <div className="workspace-footer">
        <span>↳</span> Scripts run from top to bottom
        <span className="footer-shortcut">Drag blocks to reorder</span>
      </div>
    </section>
  );
}
