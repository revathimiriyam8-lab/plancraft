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
