import { useState } from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  AlignTop,
  Copy,
  Eye,
  EyeSlash,
  FlipHorizontal,
  FlipVertical,
  Lock,
  LockOpen,
  Sliders,
  Stack,
  Trash,
} from '@phosphor-icons/react';
import type {
  DoorStyle,
  FloorPlanElement,
  Layer,
  UnitSystem,
  WindowStyle,
} from '../../types/plan.ts';
import {
  dist,
  formatArea,
  formatLength,
  ROOM_SWATCHES,
  WALL_SWATCHES,
} from '../../utils/geometry.ts';

interface PropertiesPanelProps {
  elements: FloorPlanElement[];
  selectedIds: Set<string>;
  layers: Layer[];
  unit: UnitSystem;
  scale: string;
  pageName: string;
  onUpdateElement: (id: string, patch: Partial<FloorPlanElement>) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onToggleGroup: () => void;
  onAlign: (mode: 'left' | 'right' | 'centerX' | 'top' | 'bottom' | 'centerY') => void;
  onUpdateLayer: (layerId: string, patch: Partial<Layer>) => void;
  onMoveSelectedToLayer: (layerId: string) => void;
}

export function PropertiesPanel({
  elements,
  selectedIds,
  layers,
  unit,
  scale,
  pageName,
  onUpdateElement,
  onDeleteSelected,
  onDuplicateSelected,
  onToggleGroup,
  onAlign,
  onUpdateLayer,
  onMoveSelectedToLayer,
}: PropertiesPanelProps) {
  const [tab, setTab] = useState<'inspector' | 'layers'>('inspector');

  const selected = elements.filter((el) => selectedIds.has(el.id));
  const single = selected.length === 1 ? selected[0] : null;
  const totalRoomArea = elements
    .filter((el) => el.type === 'room')
    .reduce((sum, el) => sum + (el.type === 'room' ? Math.abs(el.width * el.height) : 0), 0);

  const hasGroup = selected.some((el) => Boolean(el.groupId));

  return (
    <div className="h-full flex flex-col bg-[#F5F2EB] text-[#282A29]">
      {/* Tab switcher */}
      <div className="p-2.5 border-b border-[#D4CEC0]">
        <div className="flex gap-1 p-1 rounded-lg bg-[#E4DFD3]">
          <button
            type="button"
            onClick={() => setTab('inspector')}
            className={`flex-1 py-1.5 rounded-md button-xsm flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'inspector' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B]'
            }`}
          >
            <Sliders size={14} />
            <span>Properties</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('layers')}
            className={`flex-1 py-1.5 rounded-md button-xsm flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'layers' ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B]'
            }`}
          >
            <Stack size={14} />
            <span>Layers</span>
          </button>
        </div>
      </div>
