import { useEffect, useRef, useState } from 'react';
import { BlockPalette } from './components/BlockPalette';
import { ScriptWorkspace, type DropPayload } from './components/ScriptWorkspace';
import { Stage } from './components/Stage';
import { useScriptExecution } from './hooks/useScriptExecution';
import type { Block, BlockType, SpriteKind, SpriteModel } from './types';
import { appendBlock, appendToRepeat, createBlock, insertBefore, removeBlock, replaceBlock } from './utils/blocks';

let spriteSequence = 0;

function makeSprite(kind: SpriteKind, name: string, x: number, y: number, direction = 0, script: Block[] = []): SpriteModel {
  spriteSequence += 1;
  return {
    id: `sprite-${Date.now().toString(36)}-${spriteSequence}`,
    name,
    kind,
    x,
    y,
    direction,
    startX: x,
    startY: y,
    startDirection: direction,
    script,
  };
}

function makeCollisionDemo(): SpriteModel[] {
  const catRepeat = createBlock('repeat');
  if (catRepeat.type === 'repeat') {
    catRepeat.count = 30;
    catRepeat.children = [createBlock('move')];
    if (catRepeat.children[0].type === 'move') catRepeat.children[0].steps = 10;
  }
  const buddyRepeat = createBlock('repeat');
  if (buddyRepeat.type === 'repeat') {
    buddyRepeat.count = 30;
    buddyRepeat.children = [createBlock('move')];
    if (buddyRepeat.children[0].type === 'move') buddyRepeat.children[0].steps = -10;
  }
  return [
    makeSprite('cat', 'Cat', -100, 0, 0, [catRepeat]),
    makeSprite('beetle', 'Buddy', 100, 0, 0, [buddyRepeat]),
  ];
}

function App() {
  const {
    sprites,
    running,
    bubbles,
    collidingIds,
    swapCount,
    runtimeError,
    updateSprites,
    updatePosition,
    startExecution,
    resetExecution,
    replaceSprites,
    deleteSprite,
    dismissRuntimeError,
  } = useScriptExecution(() => [makeSprite('cat', 'Cat', -65, 0)]);
  const [selectedId, setSelectedId] = useState('');
  const [projectName, setProjectName] = useState('Untitled project');
  const [projectNameDraft, setProjectNameDraft] = useState('Untitled project');
  const [editingProjectName, setEditingProjectName] = useState(false);
  const cancelProjectNameBlurRef = useRef(false);

  const beginProjectNameEdit = () => {
    cancelProjectNameBlurRef.current = false;
    setProjectNameDraft(projectName);
    setEditingProjectName(true);
  };

  const finishProjectNameEdit = () => {
    if (cancelProjectNameBlurRef.current) {
      cancelProjectNameBlurRef.current = false;
      return;
    }
    const nextName = projectNameDraft.trim();
    if (nextName) setProjectName(nextName);
    setEditingProjectName(false);
  };

  useEffect(() => {
    if (!selectedId && sprites.length) setSelectedId(sprites[0].id);
    if (selectedId && !sprites.some((sprite) => sprite.id === selectedId) && sprites.length) setSelectedId(sprites[0].id);
  }, [selectedId, sprites]);

  const addPaletteBlock = (type: BlockType) => {
    const block = createBlock(type);
    updateSprites((current) => current.map((sprite) => sprite.id === selectedId
      ? { ...sprite, script: appendBlock(sprite.script, block) }
      : sprite));
  };

  const updateBlock = (spriteId: string, block: Block) => {
    updateSprites((current) => current.map((sprite) => sprite.id === spriteId
      ? { ...sprite, script: replaceBlock(sprite.script, block.id, () => block) }
      : sprite));
  };

  const deleteBlock = (spriteId: string, id: string) => {
    updateSprites((current) => current.map((sprite) => sprite.id === spriteId
      ? { ...sprite, script: removeBlock(sprite.script, id) }
      : sprite));
  };

  const handleDrop = (payload: DropPayload, targetId?: string, repeatId?: string) => {
    const target = sprites.find((sprite) => sprite.id === selectedId);
    if (!target) return;
    const moving = payload.source === 'palette' ? createBlock(payload.type) : findBlock(target.script, payload.id);
    if (!moving) return;
    let remaining = target.script;
    if (payload.source === 'workspace') {
      if (payload.id === targetId || payload.id === repeatId) return;
      remaining = removeBlock(remaining, payload.id);
    }
    let result: Block[];
    if (repeatId) {
      const nested = appendToRepeat(remaining, repeatId, moving);
      result = nested.inserted ? nested.blocks : [...remaining, moving];
    } else if (targetId) {
      const before = insertBefore(remaining, targetId, moving);
      result = before.inserted ? before.blocks : [...remaining, moving];
    } else {
      result = appendBlock(remaining, moving);
    }
    updateSprites((current) => current.map((sprite) => sprite.id === selectedId ? { ...sprite, script: result } : sprite));
  };

  const addSprite = (kind: SpriteKind) => {
    const defaults: Record<SpriteKind, { name: string; x: number; y: number; direction: number }> = {
      cat: { name: 'Cat', x: -65, y: 0, direction: 0 },
      beetle: { name: 'Buddy', x: 70, y: 0, direction: 180 },
      rocket: { name: 'Rocket', x: 0, y: 65, direction: 0 },
      ball: { name: 'Ball', x: 0, y: -65, direction: 0 },
    };
    const numberOfKind = sprites.filter((sprite) => sprite.kind === kind).length;
    const initial = defaults[kind];
    const sprite = makeSprite(kind, numberOfKind ? `${initial.name} ${numberOfKind + 1}` : initial.name, initial.x + numberOfKind * 16, initial.y + numberOfKind * 12, initial.direction);
    updateSprites((current) => [...current, sprite]);
    setSelectedId(sprite.id);
  };

  const loadDemo = () => {
    const demo = makeCollisionDemo();
    replaceSprites(demo);
    setSelectedId(demo[0].id);
  };

  const selected = sprites.find((sprite) => sprite.id === selectedId) ?? sprites[0];

  return (
    <main className="app-shell min-h-screen flex flex-col bg-slate-50 text-ink">
      <header className="topbar flex items-center justify-between bg-white">
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /></div>
          <div><span className="brand-wordmark">block<span>playground</span></span><small>PLAY. CREATE. LEARN.</small></div>
          <span className="version-pill">BETA</span>
        </div>
        <div className="project-title">
          <span className="project-dot" />
          {editingProjectName ? (
            <input
              className="project-name-input"
              aria-label="Project name"
              autoFocus
              value={projectNameDraft}
              onChange={(event) => setProjectNameDraft(event.target.value)}
              onBlur={finishProjectNameEdit}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
                if (event.key === 'Escape') {
                  cancelProjectNameBlurRef.current = true;
                  setProjectNameDraft(projectName);
                  setEditingProjectName(false);
                }
              }}
            />
          ) : (
            <>
              <span>{projectName}</span>
              <button type="button" className="edit-pencil" aria-label="Rename project" title="Rename project" onClick={beginProjectNameEdit}>✎</button>
            </>
          )}
        </div>
        <div className="topbar-actions">
          <button type="button" className="demo-button" onClick={loadDemo}><span>✦</span> Load Collision Demo</button>
          <div className="topbar-divider" />
          <button type="button" className={`play-button ${running ? 'is-running' : ''}`} onClick={startExecution} disabled={running}>
            <span>▶</span>{running ? 'Running' : 'Play'}
          </button>
          <button type="button" className="reset-button" onClick={resetExecution} title="Stop and reset" aria-label="Stop and reset"><span>■</span> Reset</button>
        </div>
      </header>

      <div className="subbar">
        <div className="breadcrumb"><span>My projects</span><b>/</b><strong>{projectName}</strong></div>
        <div className="save-status"><i /> Workspace ready</div>
      </div>

      {runtimeError && <div className="runtime-error" role="alert"><span>⚠</span> Script stopped: {runtimeError}<button type="button" onClick={dismissRuntimeError}>Dismiss</button></div>}

      <div className="ide-layout grid gap-4">
        <BlockPalette onAdd={addPaletteBlock} />
        <ScriptWorkspace
          blocks={selected?.script ?? []}
          spriteName={selected?.name ?? 'Sprite'}
          running={running}
          onChange={(block) => selected && updateBlock(selected.id, block)}
          onDelete={(id) => selected && deleteBlock(selected.id, id)}
          onDrop={handleDrop}
          onClear={() => selected && updateSprites((current) => current.map((sprite) => sprite.id === selected.id ? { ...sprite, script: [] } : sprite))}
        />
        <Stage
          sprites={sprites}
          selectedId={selected?.id ?? ''}
          bubbles={bubbles}
          collidingIds={collidingIds}
          running={running}
          onSelect={setSelectedId}
          onMove={updatePosition}
          onAdd={addSprite}
          onDelete={deleteSprite}
          onRename={(id, name) => updateSprites((current) => current.map((sprite) => sprite.id === id ? { ...sprite, name } : sprite))}
          onDirection={(id, direction) => updateSprites((current) => current.map((sprite) => sprite.id === id ? { ...sprite, direction } : sprite))}
        />
      </div>
      <footer className="app-footer">
        <span><i className="footer-online" /> All systems ready</span>
        <span className="collision-counter">✦ {swapCount} {swapCount === 1 ? 'collision' : 'collisions'} detected</span>
        <span className="footer-right">Block Playground <b>·</b> Visual coding made playful</span>
      </footer>
    </main>
  );
}

function findBlock(blocks: Block[], id: string): Block | undefined {
  for (const block of blocks) {
    if (block.id === id) return block;
    if (block.type === 'repeat') {
      const nested = findBlock(block.children, id);
      if (nested) return nested;
    }
  }
  return undefined;
}

export default App;
