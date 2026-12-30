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

      {tab === 'layers' ? (
        <div className="flex-1 overflow-y-auto studio-scroll p-3 flex flex-col gap-2">
          <p className="caption-4 text-[#66625A] px-1 mb-1">Independent drawing layers</p>
          {[...layers]
            .sort((a, b) => b.order - a.order)
            .map((layer) => {
              const count = elements.filter((el) => el.layerId === layer.id).length;
              return (
                <div
                  key={layer.id}
                  className="p-2.5 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="body-4 text-[#282A29] truncate">{layer.name}</p>
                      <p className="caption-5 text-[#7A7264] tabular-nums">{count} elements</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { visible: !layer.visible })}
                        title={layer.visible ? 'Hide layer' : 'Show layer'}
                        aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                        className={`p-1.5 rounded-md ${
                          layer.visible ? 'text-[#282A29] hover:bg-[#EAE6DC]' : 'text-[#964933] bg-[#F4E6E0]'
                        }`}
                      >
                        {layer.visible ? <Eye size={15} /> : <EyeSlash size={15} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateLayer(layer.id, { locked: !layer.locked })}
                        title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                        aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
                        className={`p-1.5 rounded-md ${
                          layer.locked ? 'text-[#964933] bg-[#F4E6E0]' : 'text-[#282A29] hover:bg-[#EAE6DC]'
                        }`}
                      >
                        {layer.locked ? <Lock size={15} /> : <LockOpen size={15} />}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="caption-5 text-[#66625A]">Opacity</span>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={layer.opacity}
                      onChange={(e) => onUpdateLayer(layer.id, { opacity: Number(e.target.value) })}
                      className="flex-1 accent-[#9E4F38]"
                    />
                    <span className="caption-5 text-[#282A29] tabular-nums w-8 text-right">
                      {Math.round(layer.opacity * 100)}%
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto studio-scroll p-3 flex flex-col gap-4">
          {!single && selected.length === 0 && (
            <>
              <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2">
                <p className="caption-4 text-[#66625A]">Active floor sheet</p>
                <p className="title-3 text-[#282A29]">{pageName}</p>
                <div className="h-px bg-[#E2DCD0] my-1" />
                <div className="flex justify-between caption-2">
                  <span className="text-[#66625A]">Total floor area</span>
                  <span className="body-4 text-[#282A29] tabular-nums">{formatArea(totalRoomArea, unit)}</span>
                </div>
                <div className="flex justify-between caption-2">
                  <span className="text-[#66625A]">Scale</span>
                  <span className="body-4 text-[#282A29] tabular-nums">{scale}</span>
                </div>
                <div className="flex justify-between caption-2">
                  <span className="text-[#66625A]">Units</span>
                  <span className="body-4 text-[#282A29]">{unit === 'ft' ? 'Feet & inches' : 'Metric (m)'}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-2">
                <p className="caption-4 text-[#66625A] mb-1">Sheet inventory</p>
                {[
                  { label: 'Walls', count: elements.filter((e) => e.type === 'wall').length },
                  { label: 'Rooms', count: elements.filter((e) => e.type === 'room').length },
                  { label: 'Doors', count: elements.filter((e) => e.type === 'door').length },
                  { label: 'Windows', count: elements.filter((e) => e.type === 'window').length },
                  { label: 'Furniture', count: elements.filter((e) => e.type === 'furniture').length },
                  { label: 'Dimensions', count: elements.filter((e) => e.type === 'dimension').length },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between caption-2">
                    <span className="text-[#4D4B46]">{row.label}</span>
                    <span className="tabular-nums body-4 text-[#282A29]">{row.count}</span>
                  </div>
                ))}
              </div>
              <p className="caption-5 text-[#66625A] px-1">
