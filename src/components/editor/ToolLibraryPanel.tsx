import { useState } from 'react';
import {
  Armchair,
  Cursor,
  DoorOpen,
  FrameCorners,
  Hand,
  LineSegment,
  MagnifyingGlass,
  Ruler,
  Square,
  TextT,
} from '@phosphor-icons/react';
import type {
  DoorStyle,
  FurnitureCategory,
  ToolMode,
  WindowStyle,
} from '../../types/plan.ts';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  type FurnitureCatalogItem,
} from '../../utils/furnitureCatalog.ts';
import { renderFurnitureSymbol } from '../../utils/furnitureSvg.tsx';

interface ToolLibraryPanelProps {
  tool: ToolMode;
  onToolChange: (tool: ToolMode) => void;
  doorStyle: DoorStyle;
  onDoorStyleChange: (style: DoorStyle) => void;
  windowStyle: WindowStyle;
  onWindowStyleChange: (style: WindowStyle) => void;
  wallThickness: number;
  onWallThicknessChange: (val: number) => void;
  roomAutoWalls: boolean;
  onRoomAutoWallsChange: (val: boolean) => void;
  onInsertFurniture: (item: FurnitureCatalogItem) => void;
}

const TOOL_BUTTONS: { id: ToolMode; label: string; keyHint: string; icon: typeof Cursor }[] = [
  { id: 'select', label: 'Select', keyHint: 'V', icon: Cursor },
  { id: 'pan', label: 'Pan', keyHint: 'H', icon: Hand },
  { id: 'wall', label: 'Wall', keyHint: 'W', icon: LineSegment },
  { id: 'room', label: 'Room', keyHint: 'R', icon: FrameCorners },
  { id: 'door', label: 'Door', keyHint: 'D', icon: DoorOpen },
  { id: 'window', label: 'Window', keyHint: 'N', icon: Square },
  { id: 'dimension', label: 'Measure', keyHint: 'M', icon: Ruler },
  { id: 'label', label: 'Label', keyHint: 'T', icon: TextT },
];

export function ToolLibraryPanel({
  tool,
  onToolChange,
  doorStyle,
  onDoorStyleChange,
  windowStyle,
  onWindowStyleChange,
  wallThickness,
  onWallThicknessChange,
  roomAutoWalls,
  onRoomAutoWallsChange,
  onInsertFurniture,
}: ToolLibraryPanelProps) {
  const [section, setSection] = useState<'tools' | 'furniture'>('tools');
  const [furnCat, setFurnCat] = useState<FurnitureCategory | 'all'>('all');
  const [furnSearch, setFurnSearch] = useState('');

  const filteredFurniture = FURNITURE_CATALOG.filter((item) => {
    const matchCat = furnCat === 'all' || item.category === furnCat;
    const matchText = item.name.toLowerCase().includes(furnSearch.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div className="h-full flex flex-col bg-[#F5F2EB] text-[#282A29]">
      {/* Mode Switcher */}
      <div className="p-2.5 border-b border-[#D4CEC0]">
        <div className="flex gap-1 p-1 rounded-lg bg-[#E4DFD3]">
          <button
            type="button"
            onClick={() => setSection('tools')}
            className={`flex-1 py-1.5 rounded-md button-xsm transition-colors flex items-center justify-center gap-1.5 ${
              section === 'tools' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B]'
            }`}
          >
            <FrameCorners size={14} />
            <span>Drafting</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('furniture')}
            className={`flex-1 py-1.5 rounded-md button-xsm transition-colors flex items-center justify-center gap-1.5 ${
              section === 'furniture' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B]'
            }`}
          >
            <Armchair size={14} />
            <span>Library</span>
          </button>
        </div>
      </div>

      {section === 'tools' ? (
        <div className="flex-1 overflow-y-auto studio-scroll p-3 flex flex-col gap-5">
          <div>
            <p className="caption-4 text-[#66625A] mb-2 px-1">Drawing tools</p>
            <div className="grid grid-cols-2 gap-1.5">
              {TOOL_BUTTONS.map((btn) => {
                const Icon = btn.icon;
                const active = tool === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => onToolChange(btn.id)}
                    aria-pressed={active}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg border text-left transition-colors duration-200 ${
                      active
                        ? 'bg-[#282A29] border-[#282A29] text-[#FBF9F5]'
                        : 'bg-[#FBF9F5] border-[#DDD7C9] text-[#282A29] hover:border-[#B9B1A0]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon size={16} weight="regular" className="shrink-0" />
                      <span className="caption-1 truncate">{btn.label}</span>
                    </span>
                    <span
                      className={`text-[10px] font-medium tabular-nums shrink-0 ${
                        active ? 'text-[#C8C0AE]' : 'text-[#8E8677]'
                      }`}
                    >
                      {btn.keyHint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contextual Tool Settings */}
          {tool === 'wall' && (
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2.5">
              <p className="caption-3 text-[#282A29]">Wall options</p>
              <label className="flex items-center justify-between caption-2 text-[#4D4B46]">
                <span>Thickness (px)</span>
                <span className="tabular-nums body-4 text-[#282A29]">{wallThickness}</span>
              </label>
              <input
                type="range"
                min={4}
                max={24}
                value={wallThickness}
                onChange={(e) => onWallThicknessChange(Number(e.target.value))}
                className="w-full accent-[#9E4F38]"
              />
              <p className="caption-5 text-[#66625A]">
                Click and drag to draw. Hold Shift for 90 degree orthogonal walls.
              </p>
            </div>
          )}

          {tool === 'room' && (
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2.5">
              <p className="caption-3 text-[#282A29]">Room options</p>
              <label className="flex items-center gap-2 caption-2 text-[#282A29] cursor-pointer">
                <input
                  type="checkbox"
                  checked={roomAutoWalls}
                  onChange={(e) => onRoomAutoWallsChange(e.target.checked)}
                  className="accent-[#9E4F38] w-4 h-4"
                />
                <span>Generate perimeter walls</span>
              </label>
              <p className="caption-5 text-[#66625A]">
                Drag a rectangle to create a labeled room zone with automatic floor area.
              </p>
            </div>
          )}

          {tool === 'door' && (
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2">
              <p className="caption-3 text-[#282A29]">Door style</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['single', 'double', 'sliding', 'pocket'] as DoorStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onDoorStyleChange(style)}
                    className={`py-1.5 px-2 rounded-md caption-4 capitalize border ${
                      doorStyle === style
                        ? 'bg-[#282A29] border-[#282A29] text-[#FBF9F5]'
                        : 'bg-[#F5F2EB] border-[#DDD7C9] text-[#282A29]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
              <p className="caption-5 text-[#66625A]">
                Click near any wall to snap and align automatically.
              </p>
            </div>
          )}

          {tool === 'window' && (
            <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2">
              <p className="caption-3 text-[#282A29]">Window style</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['casement', 'fixed', 'sliding', 'bay'] as WindowStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onWindowStyleChange(style)}
                    className={`py-1.5 px-2 rounded-md caption-4 capitalize border ${
                      windowStyle === style
                        ? 'bg-[#282A29] border-[#282A29] text-[#FBF9F5]'
                        : 'bg-[#F5F2EB] border-[#DDD7C9] text-[#282A29]'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
              <p className="caption-5 text-[#66625A]">
                Click on a wall segment to insert glazing aligned to the wall.
              </p>
            </div>
          )}

          {/* Quick Furniture Shortcut */}
          <div>
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="caption-4 text-[#66625A]">Quick fixtures</p>
              <button
                type="button"
                onClick={() => setSection('furniture')}
                className="caption-4 text-[#964933] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FURNITURE_CATALOG.filter((f) =>
                ['bed_queen', 'sofa_3', 'dining_table', 'kitchen_island', 'bathtub', 'desk'].includes(f.kind)
              ).map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => onInsertFurniture(item)}
                  className="p-2 rounded-lg bg-[#FBF9F5] border border-[#DDD7C9] hover:border-[#9E4F38] transition-colors flex flex-col items-center gap-1.5"
                >
                  <svg
                    viewBox={`-10 -10 ${item.width + 20} ${item.height + 20}`}
                    className="w-full h-10"
                    aria-hidden="true"
                  >
                    {renderFurnitureSymbol(item)}
                  </svg>
                  <span className="caption-5 text-[#282A29] truncate w-full text-center">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#EAE6DC] border border-[#D4CEC0]">
            <p className="caption-3 text-[#282A29] mb-1">Keyboard shortcuts</p>
            <div className="flex flex-col gap-1 caption-5 text-[#4D4B46] tabular-nums">
              <div className="flex justify-between"><span>Undo / Redo</span><span>Ctrl+Z / Y</span></div>
              <div className="flex justify-between"><span>Duplicate</span><span>Ctrl+D</span></div>
              <div className="flex justify-between"><span>Group / Ungroup</span><span>Ctrl+G</span></div>
              <div className="flex justify-between"><span>Delete selected</span><span>Del</span></div>
              <div className="flex justify-between"><span>Pan canvas</span><span>Space + drag</span></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-3 flex flex-col gap-2 border-b border-[#E2DCD0]">
            <div className="relative">
              <MagnifyingGlass size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#66625A]" />
              <input
                type="search"
                value={furnSearch}
                onChange={(e) => setFurnSearch(e.target.value)}
                placeholder="Search furniture..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] caption-2"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {FURNITURE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFurnCat(cat.id)}
                  className={`px-2 py-1 rounded-md caption-5 whitespace-nowrap shrink-0 transition-colors ${
                    furnCat === cat.id
                      ? 'bg-[#282A29] text-[#FBF9F5]'
                      : 'bg-[#E4DFD3] text-[#4D4B46] hover:text-[#282A29]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll p-3">
            {filteredFurniture.length === 0 ? (
              <p className="caption-2 text-[#66625A] text-center py-8">
                No matching items found.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {filteredFurniture.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/plancraft-furniture', item.kind);
                    }}
                    onClick={() => onInsertFurniture(item)}
                    className="p-2.5 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] hover:border-[#9E4F38] active:scale-[0.98] transition-all flex flex-col items-center gap-1.5"
                    title={`Click or drag to place ${item.name}`}
                  >
                    <svg
                      viewBox={`-12 -12 ${item.width + 24} ${item.height + 24}`}
                      className="w-full h-11"
                      aria-hidden="true"
                    >
                      {renderFurnitureSymbol(item)}
                    </svg>
                    <span className="caption-5 text-[#282A29] truncate w-full text-center">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
