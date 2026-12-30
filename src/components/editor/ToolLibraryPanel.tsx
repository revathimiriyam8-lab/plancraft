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
