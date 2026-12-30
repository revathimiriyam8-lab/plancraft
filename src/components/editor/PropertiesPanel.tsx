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
                Select any wall, room, door, window, or piece of furniture to inspect coordinates and properties.
              </p>
            </>
          )}

          {selected.length > 1 && (
            <div className="flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9]">
                <p className="title-4 text-[#282A29] mb-1 tabular-nums">
                  {selected.length} elements selected
                </p>
                <p className="caption-5 text-[#66625A]">Align, group, duplicate, or move layers</p>
              </div>

              <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9]">
                <p className="caption-4 text-[#66625A] mb-2">Align selection</p>
                <div className="grid grid-cols-6 gap-1">
                  {[
                    { mode: 'left' as const, icon: AlignLeft, label: 'Align left' },
                    { mode: 'centerX' as const, icon: AlignCenterHorizontal, label: 'Align center X' },
                    { mode: 'right' as const, icon: AlignRight, label: 'Align right' },
                    { mode: 'top' as const, icon: AlignTop, label: 'Align top' },
                    { mode: 'centerY' as const, icon: AlignCenterVertical, label: 'Align center Y' },
                    { mode: 'bottom' as const, icon: AlignBottom, label: 'Align bottom' },
                  ].map((a) => {
                    const Icon = a.icon;
                    return (
                      <button
                        key={a.mode}
                        type="button"
                        onClick={() => onAlign(a.mode)}
                        title={a.label}
                        aria-label={a.label}
                        className="p-2 rounded-md bg-[#F5F2EB] hover:bg-[#EAE6DC] flex items-center justify-center"
                      >
                        <Icon size={15} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onToggleGroup}
                  className="w-full py-2 px-3 rounded-lg bg-[#282A29] text-[#FBF9F5] button-xsm"
                >
                  {hasGroup ? 'Ungroup elements' : 'Group selection'}
                </button>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) onMoveSelectedToLayer(e.target.value);
                    e.target.value = '';
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] caption-2"
                >
                  <option value="">Move selection to layer...</option>
                  {layers.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    className="py-2 px-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] button-xsm flex items-center justify-center gap-1"
                  >
                    <Copy size={14} /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="py-2 px-2 rounded-lg bg-[#F8E5E3] border border-[#D7A39E] text-[#9B2F2F] button-xsm flex items-center justify-center gap-1"
                  >
                    <Trash size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          )}

          {single && (
            <div className="flex flex-col gap-3">
              {/* Element Header */}
              <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex items-center justify-between">
                <div>
                  <p className="caption-4 text-[#964933] capitalize">{single.type}</p>
                  <p className="title-4 text-[#282A29]">
                    {single.type === 'room'
                      ? single.label
                      : single.type === 'furniture'
                      ? single.label
                      : single.type === 'label'
                      ? 'Annotation note'
                      : single.type === 'wall'
                      ? `Length ${formatLength(dist(single.x1, single.y1, single.x2, single.y2), unit)}`
                      : single.type === 'dimension'
                      ? `Span ${formatLength(dist(single.x1, single.y1, single.x2, single.y2), unit)}`
                      : `${single.style} ${single.type}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateElement(single.id, { locked: !single.locked })}
                  title={single.locked ? 'Unlock element' : 'Lock element'}
                  className={`p-1.5 rounded-md ${single.locked ? 'bg-[#F4E6E0] text-[#964933]' : 'hover:bg-[#EAE6DC]'}`}
                >
                  {single.locked ? <Lock size={15} /> : <LockOpen size={15} />}
                </button>
              </div>

              {/* Wall Controls */}
              {single.type === 'wall' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="X1" value={Math.round(single.x1)} onChange={(v) => onUpdateElement(single.id, { x1: v })} />
                    <NumField label="Y1" value={Math.round(single.y1)} onChange={(v) => onUpdateElement(single.id, { y1: v })} />
                    <NumField label="X2" value={Math.round(single.x2)} onChange={(v) => onUpdateElement(single.id, { x2: v })} />
                    <NumField label="Y2" value={Math.round(single.y2)} onChange={(v) => onUpdateElement(single.id, { y2: v })} />
                  </div>
                  <NumField
                    label="Thickness (px)"
                    value={single.thickness}
                    min={4}
                    max={30}
                    onChange={(v) => onUpdateElement(single.id, { thickness: Math.max(4, Math.min(30, v)) })}
                  />
                  <div>
                    <p className="caption-5 text-[#66625A] mb-1.5">Wall tone</p>
                    <div className="flex gap-1.5">
                      {WALL_SWATCHES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          title={s.name}
                          onClick={() => onUpdateElement(single.id, { color: s.value })}
                          className={`w-7 h-7 rounded-md border ${
                            single.color === s.value ? 'border-[#282A29] ring-2 ring-[#9E4F38]/40' : 'border-[#D4CEC0]'
                          }`}
                          style={{ backgroundColor: s.value }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Room Controls */}
              {single.type === 'room' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Room name</label>
                    <input
                      type="text"
                      value={single.label}
                      onChange={(e) => onUpdateElement(single.id, { label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1"
                    />
                  </div>
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Floor finish</label>
                    <input
                      type="text"
                      value={single.finish}
                      onChange={(e) => onUpdateElement(single.id, { finish: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="Width (px)" value={Math.round(single.width)} min={40} onChange={(v) => onUpdateElement(single.id, { width: Math.max(40, v) })} />
                    <NumField label="Depth (px)" value={Math.round(single.height)} min={40} onChange={(v) => onUpdateElement(single.id, { height: Math.max(40, v) })} />
                    <NumField label="X" value={Math.round(single.x)} onChange={(v) => onUpdateElement(single.id, { x: v })} />
                    <NumField label="Y" value={Math.round(single.y)} onChange={(v) => onUpdateElement(single.id, { y: v })} />
                  </div>
                  <div className="p-2 rounded-lg bg-[#EAE6DC] flex justify-between caption-2">
                    <span>Floor area</span>
                    <span className="body-4 tabular-nums">{formatArea(single.width * single.height, unit)}</span>
                  </div>
                  <div>
                    <p className="caption-5 text-[#66625A] mb-1.5">Zone fill</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ROOM_SWATCHES.map((s) => (
                        <button
                          key={s.value}
                          type="button"
                          title={s.name}
                          onClick={() => onUpdateElement(single.id, { fill: s.value })}
                          className={`w-7 h-7 rounded-md border ${
                            single.fill === s.value ? 'border-[#282A29] ring-2 ring-[#9E4F38]/40' : 'border-[#D4CEC0]'
                          }`}
                          style={{ backgroundColor: s.value }}
                        />
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 caption-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={single.showArea}
                      onChange={(e) => onUpdateElement(single.id, { showArea: e.target.checked })}
                      className="accent-[#9E4F38]"
                    />
                    <span>Show area label</span>
                  </label>
                </div>
              )}

              {/* Door Controls */}
              {single.type === 'door' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Door style</label>
                    <select
                      value={single.style}
                      onChange={(e) => onUpdateElement(single.id, { style: e.target.value as DoorStyle })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1 capitalize"
                    >
                      {['single', 'double', 'sliding', 'pocket'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="Width (px)" value={Math.round(single.width)} min={30} max={160} onChange={(v) => onUpdateElement(single.id, { width: Math.max(30, Math.min(160, v)) })} />
                    <NumField label="Angle (°)" value={Math.round(single.rotation)} onChange={(v) => onUpdateElement(single.id, { rotation: v })} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateElement(single.id, { flipX: !single.flipX })}
                      className="py-1.5 px-2 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-4 flex items-center justify-center gap-1"
                    >
                      <FlipHorizontal size={14} /> Flip H
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateElement(single.id, { flipY: !single.flipY })}
                      className="py-1.5 px-2 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-4 flex items-center justify-center gap-1"
                    >
                      <FlipVertical size={14} /> Flip V
                    </button>
                  </div>
                </div>
              )}

              {/* Window Controls */}
              {single.type === 'window' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Window style</label>
                    <select
                      value={single.style}
                      onChange={(e) => onUpdateElement(single.id, { style: e.target.value as WindowStyle })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1 capitalize"
                    >
                      {['casement', 'fixed', 'sliding', 'bay'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="Width (px)" value={Math.round(single.width)} min={30} max={320} onChange={(v) => onUpdateElement(single.id, { width: Math.max(30, Math.min(320, v)) })} />
                    <NumField label="Angle (°)" value={Math.round(single.rotation)} onChange={(v) => onUpdateElement(single.id, { rotation: v })} />
                  </div>
                </div>
              )}

              {/* Furniture Controls */}
              {single.type === 'furniture' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Label</label>
                    <input
                      type="text"
                      value={single.label}
                      onChange={(e) => onUpdateElement(single.id, { label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="X" value={Math.round(single.x)} onChange={(v) => onUpdateElement(single.id, { x: v })} />
                    <NumField label="Y" value={Math.round(single.y)} onChange={(v) => onUpdateElement(single.id, { y: v })} />
                    <NumField label="Width (px)" value={Math.round(single.width)} min={16} onChange={(v) => onUpdateElement(single.id, { width: Math.max(16, v) })} />
                    <NumField label="Depth (px)" value={Math.round(single.height)} min={16} onChange={(v) => onUpdateElement(single.id, { height: Math.max(16, v) })} />
                  </div>
                  <NumField label="Rotation (°)" value={Math.round(single.rotation)} onChange={(v) => onUpdateElement(single.id, { rotation: v })} />
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 90, 180, 270].map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => onUpdateElement(single.id, { rotation: deg })}
                        className="py-1 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-5 tabular-nums hover:bg-[#EAE6DC]"
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dimension Controls */}
              {single.type === 'dimension' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <NumField label="Offset (px)" value={Math.round(single.offset)} onChange={(v) => onUpdateElement(single.id, { offset: v })} />
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Custom label (optional)</label>
                    <input
                      type="text"
                      value={single.label ?? ''}
                      placeholder="Auto calculated"
                      onChange={(e) => onUpdateElement(single.id, { label: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1"
                    />
                  </div>
                </div>
              )}

              {/* Label Controls */}
              {single.type === 'label' && (
                <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#DDD7C9] flex flex-col gap-3">
                  <div>
                    <label className="block caption-5 text-[#66625A] mb-1">Text</label>
                    <textarea
                      rows={2}
                      value={single.text}
                      onChange={(e) => onUpdateElement(single.id, { text: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <NumField label="Font size" value={single.fontSize} min={10} max={36} onChange={(v) => onUpdateElement(single.id, { fontSize: Math.max(10, Math.min(36, v)) })} />
                    <NumField label="Angle (°)" value={Math.round(single.rotation)} onChange={(v) => onUpdateElement(single.id, { rotation: v })} />
                  </div>
                </div>
              )}

              {/* Layer Assignment & Actions */}
              <div className="flex flex-col gap-2">
                <label className="block caption-5 text-[#66625A]">Assigned layer</label>
                <select
                  value={single.layerId}
                  onChange={(e) => onUpdateElement(single.id, { layerId: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] caption-1"
                >
                  {layers.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onDuplicateSelected}
                    className="py-2 px-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] hover:bg-[#EAE6DC] button-xsm flex items-center justify-center gap-1"
                  >
                    <Copy size={14} /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="py-2 px-2 rounded-lg bg-[#F8E5E3] border border-[#D7A39E] text-[#9B2F2F] hover:bg-[#F3D5D2] button-xsm flex items-center justify-center gap-1"
                  >
                    <Trash size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NumField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <label className="block caption-5 text-[#66625A] mb-1">{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full px-2.5 py-1.5 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1 tabular-nums"
      />
    </div>
  );
}
