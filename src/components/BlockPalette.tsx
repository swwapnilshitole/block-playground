import type { BlockType } from '../types';

interface BlockPaletteProps {
  onAdd: (type: BlockType) => void;
}

const categories: { title: string; color: string; blocks: { type: BlockType; label: string; icon: string }[] }[] = [
  {
    title: 'Motion',
    color: 'motion',
    blocks: [
      { type: 'move', label: 'Move 10 steps', icon: '↗' },
      { type: 'turn', label: 'Turn 15°', icon: '↻' },
      { type: 'goto', label: 'Go to x: 0 y: 0', icon: '⌖' },
    ],
  },
  {
    title: 'Looks',
    color: 'looks',
    blocks: [
      { type: 'say', label: 'Say “Hello!” for 2 sec', icon: '☁' },
      { type: 'think', label: 'Think “Hmm…” for 2 sec', icon: '●' },
    ],
  },
  {
    title: 'Control',
    color: 'control',
    blocks: [{ type: 'repeat', label: 'Repeat 10', icon: '↻' }],
  },
];

export function BlockPalette({ onAdd }: BlockPaletteProps) {
  return (
    <aside className="panel palette-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">BUILD</p>
          <h2>Block palette</h2>
        </div>
        <span className="sparkle">✦</span>
      </div>
      <p className="panel-hint">Drag a block into the script area to get started.</p>
      <div className="category-list">
        {categories.map((category) => (
          <section className="palette-category" key={category.title}>
            <h3 className={`category-title ${category.color}`}>
              <span className="category-dot" />
              {category.title}
            </h3>
            <div className="palette-blocks">
              {category.blocks.map((block) => (
                <button
                  type="button"
                  className={`palette-block ${category.color}`}
                  key={block.type}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = 'copy';
                    const payload = JSON.stringify({ source: 'palette', type: block.type });
                    event.dataTransfer.setData('application/x-block-playground', payload);
                    event.dataTransfer.setData('text/plain', payload);
                  }}
                  onClick={() => onAdd(block.type)}
                  title={`Add ${block.label}`}
                >
                  <span className="palette-icon">{block.icon}</span>
                  {block.label}
                  <span className="add-sign">+</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="palette-tip">
        <span>✦</span>
        <p><strong>Pro tip</strong><br />Drop blocks inside Repeat to loop them.</p>
      </div>
      <div className="palette-footer"><span className="online-dot" /> All blocks ready to use</div>
    </aside>
  );
}
