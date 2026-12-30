import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import type {
  DoorElement,
  DoorStyle,
  EditorPreferences,
  FloorPlanElement,
  FloorPlanPage,
  FurnitureKind,
  Layer,
  RoomElement,
  ToolMode,
  WallElement,
  WindowElement,
  WindowStyle,
} from '../../types/plan.ts';
import { FURNITURE_CATALOG } from '../../utils/furnitureCatalog.ts';
import { renderDoorSymbol, renderFurnitureSymbol, renderWindowSymbol } from '../../utils/furnitureSvg.tsx';
import {
  bboxesIntersect,
  dist,
  findNearestWallAttachment,
  formatArea,
  formatLength,
  formatShortUnit,
  getElementBBox,
  orthogonalize,
  PX_PER_FT,
  PX_PER_M,
  snapPoint,
  translateElement,
  uid,
  type SnapGuide,
} from '../../utils/geometry.ts';

interface EditorCanvasProps {
  projectId: string;
  page: FloorPlanPage;
  layers: Layer[];
  elements: FloorPlanElement[];
  selectedIds: Set<string>;
  tool: ToolMode;
  doorStyle: DoorStyle;
  windowStyle: WindowStyle;
  wallThickness: number;
  roomAutoWalls: boolean;
  preferences: EditorPreferences;
  zoom: number;
  pan: { x: number; y: number };
  svgRef: React.RefObject<SVGSVGElement | null>;
  onZoomChange: (zoom: number) => void;
  onPanChange: (pan: { x: number; y: number }) => void;
  onSelectionChange: (ids: Set<string>) => void;
  onCommitElements: (next: FloorPlanElement[], pushHistory?: boolean) => void;
  onCursorMove: (coords: { x: number; y: number }) => void;
  onToolReset?: () => void;
}

type InteractionState =
  | { kind: 'none' }
  | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
  | { kind: 'marquee'; x1: number; y1: number; x2: number; y2: number; additive: boolean }
  | {
      kind: 'move';
      startX: number;
      startY: number;
      initialMap: Map<string, FloorPlanElement>;
      moved: boolean;
    }
  | { kind: 'drawWall'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'drawRoom'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'drawDimension'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'wallEnd'; id: string; end: '1' | '2'; orig: WallElement }
  | { kind: 'dimEnd'; id: string; end: '1' | '2'; orig: FloorPlanElement }
  | { kind: 'resizeBox'; id: string; corner: 'se' | 'ne' | 'sw' | 'nw'; orig: RoomElement | Extract<FloorPlanElement, { type: 'furniture' }> }
  | { kind: 'rotate'; id: string; cx: number; cy: number; orig: FloorPlanElement };

export function EditorCanvas({
  projectId,
  page,
  layers,
  elements,
  selectedIds,
  tool,
  doorStyle,
  windowStyle,
  wallThickness,
  roomAutoWalls,
  preferences,
  zoom,
  pan,
  svgRef,
  onZoomChange,
  onPanChange,
  onSelectionChange,
  onCommitElements,
  onCursorMove,
  onToolReset,
}: EditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ w: 960, h: 640 });
  const [interaction, setInteraction] = useState<InteractionState>({ kind: 'none' });
  const [snapGuide, setSnapGuide] = useState<SnapGuide | null>(null);
  const [spaceDown, setSpaceDown] = useState(false);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const [editingText, setEditingText] = useState<{ id: string; value: string; x: number; y: number; field: 'label' | 'text' } | null>(null);
  const [draftElements, setDraftElements] = useState<FloorPlanElement[] | null>(null);

  const visibleElements = draftElements ?? elements;

  const layerMap = useMemo(() => new Map(layers.map((l) => [l.id, l])), [layers]);

  const getLayerIdByKind = (kind: Layer['kind']) =>
    layers.find((l) => l.kind === kind)?.id ?? layers[0]?.id ?? 'layer-walls';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        setSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const toWorld = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - pan.x) / zoom,
      y: (sy - pan.y) / zoom,
    };
  };

  const isLayerEditable = (layerId: string) => {
    const layer = layerMap.get(layerId);
    return !layer || (layer.visible && !layer.locked);
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = Math.max(0.25, Math.min(3.5, zoom * factor));
    const ratio = nextZoom / zoom;
    onPanChange({
      x: mx - (mx - pan.x) * ratio,
      y: my - (my - pan.y) * ratio,
    });
    onZoomChange(nextZoom);
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (editingText) {
      commitInlineEdit();
    }

    const isMiddle = e.button === 1;
    if (isMiddle || spaceDown || tool === 'pan') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setInteraction({
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
      return;
    }

    if (e.button !== 0) return;

    const raw = toWorld(e.clientX, e.clientY);
    const snapped = snapPoint(raw.x, raw.y, elements, {
      gridSpacing: preferences.gridSpacing,
      snapToGrid: preferences.snapToGrid,
      snapToWalls: preferences.snapToWalls,
    });

    if (tool === 'wall') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setInteraction({ kind: 'drawWall', x1: snapped.x, y1: snapped.y, x2: snapped.x, y2: snapped.y });
      return;
    }

    if (tool === 'room') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setInteraction({ kind: 'drawRoom', x1: snapped.x, y1: snapped.y, x2: snapped.x, y2: snapped.y });
      return;
    }

    if (tool === 'dimension') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setInteraction({ kind: 'drawDimension', x1: snapped.x, y1: snapped.y, x2: snapped.x, y2: snapped.y });
      return;
    }

    if (tool === 'door') {
      const attach = findNearestWallAttachment(raw.x, raw.y, elements, 44);
      const newDoor: DoorElement = {
        id: uid('door'),
        projectId,
        pageId: page.id,
        layerId: getLayerIdByKind('doors'),
        type: 'door',
        x: attach ? attach.x : snapped.x,
        y: attach ? attach.y : snapped.y,
        width: doorStyle === 'double' ? 86 : 58,
        rotation: attach ? attach.rotation : 0,
        style: doorStyle,
        flipX: false,
        flipY: false,
        swingAngle: 90,
      };
      onCommitElements([...elements, newDoor], true);
      onSelectionChange(new Set([newDoor.id]));
      return;
    }

    if (tool === 'window') {
      const attach = findNearestWallAttachment(raw.x, raw.y, elements, 44);
      const newWin: WindowElement = {
        id: uid('win'),
        projectId,
        pageId: page.id,
        layerId: getLayerIdByKind('windows'),
        type: 'window',
        x: attach ? attach.x : snapped.x,
        y: attach ? attach.y : snapped.y,
        width: windowStyle === 'bay' ? 120 : 100,
        thickness: attach ? attach.wall.thickness : wallThickness,
        rotation: attach ? attach.rotation : 0,
        style: windowStyle,
      };
      onCommitElements([...elements, newWin], true);
      onSelectionChange(new Set([newWin.id]));
      return;
    }

    if (tool === 'label') {
      const newLabel: FloorPlanElement = {
        id: uid('lbl'),
        projectId,
        pageId: page.id,
        layerId: getLayerIdByKind('annotations'),
        type: 'label',
        x: snapped.x,
        y: snapped.y,
        text: 'Note',
        fontSize: 14,
        rotation: 0,
        color: '#282A29',
      };
      onCommitElements([...elements, newLabel], true);
      onSelectionChange(new Set([newLabel.id]));
      setEditingText({ id: newLabel.id, value: 'Note', x: snapped.x, y: snapped.y, field: 'text' });
      onToolReset?.();
      return;
    }

    // Select mode marquee on empty canvas
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!e.shiftKey) {
      onSelectionChange(new Set());
    }
    setInteraction({
      kind: 'marquee',
      x1: raw.x,
      y1: raw.y,
      x2: raw.x,
      y2: raw.y,
      additive: e.shiftKey,
    });
  };

  const handleElementPointerDown = (e: ReactPointerEvent, el: FloorPlanElement) => {
    if (spaceDown || tool !== 'select') return;
    if (el.locked || !isLayerEditable(el.layerId)) return;
    e.stopPropagation();

    const targetIds = new Set(selectedIds);
    const groupMembers = el.groupId
      ? elements.filter((item) => item.groupId === el.groupId && !item.locked && isLayerEditable(item.layerId))
      : [el];

    if (e.shiftKey) {
      if (targetIds.has(el.id)) {
        groupMembers.forEach((m) => targetIds.delete(m.id));
      } else {
        groupMembers.forEach((m) => targetIds.add(m.id));
      }
      onSelectionChange(targetIds);
      return;
    }

    const activeIds = targetIds.has(el.id) ? targetIds : new Set(groupMembers.map((m) => m.id));
    onSelectionChange(activeIds);

    const raw = toWorld(e.clientX, e.clientY);
    const initialMap = new Map<string, FloorPlanElement>();
    elements.forEach((item) => {
      if (activeIds.has(item.id) && !item.locked && isLayerEditable(item.layerId)) {
        initialMap.set(item.id, item);
      }
    });

    svgRef.current?.setPointerCapture(e.pointerId);
    setInteraction({
      kind: 'move',
      startX: raw.x,
      startY: raw.y,
      initialMap,
      moved: false,
    });
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const raw = toWorld(e.clientX, e.clientY);
    onCursorMove({ x: Math.round(raw.x), y: Math.round(raw.y) });
    setHoverPoint(raw);

    if (interaction.kind === 'none') {
      if (tool === 'wall' || tool === 'room' || tool === 'dimension') {
        const s = snapPoint(raw.x, raw.y, elements, {
          gridSpacing: preferences.gridSpacing,
          snapToGrid: preferences.snapToGrid,
          snapToWalls: preferences.snapToWalls,
        });
        setSnapGuide(s.guide ?? null);
      } else {
        setSnapGuide(null);
      }
      return;
    }

    if (interaction.kind === 'pan') {
      onPanChange({
        x: interaction.origPanX + (e.clientX - interaction.startX),
        y: interaction.origPanY + (e.clientY - interaction.startY),
      });
      return;
    }

    if (interaction.kind === 'marquee') {
      setInteraction({ ...interaction, x2: raw.x, y2: raw.y });
      return;
    }

    if (interaction.kind === 'drawWall') {
      const s = snapPoint(raw.x, raw.y, elements, {
        gridSpacing: preferences.gridSpacing,
        snapToGrid: preferences.snapToGrid,
        snapToWalls: preferences.snapToWalls,
      });
      let x2 = s.x;
      let y2 = s.y;
      if (e.shiftKey) {
        const ortho = orthogonalize(interaction.x1, interaction.y1, x2, y2);
        x2 = ortho.x;
        y2 = ortho.y;
      }
      setSnapGuide(s.guide ?? null);
      setInteraction({ ...interaction, x2, y2 });
      return;
    }

    if (interaction.kind === 'drawRoom' || interaction.kind === 'drawDimension') {
      const s = snapPoint(raw.x, raw.y, elements, {
        gridSpacing: preferences.gridSpacing,
        snapToGrid: preferences.snapToGrid,
        snapToWalls: preferences.snapToWalls,
      });
      setSnapGuide(s.guide ?? null);
      setInteraction({ ...interaction, x2: s.x, y2: s.y });
      return;
    }

    if (interaction.kind === 'move') {
      const rawDx = raw.x - interaction.startX;
      const rawDy = raw.y - interaction.startY;
      const dx = preferences.snapToGrid
        ? Math.round(rawDx / preferences.gridSpacing) * preferences.gridSpacing
        : Math.round(rawDx);
      const dy = preferences.snapToGrid
        ? Math.round(rawDy / preferences.gridSpacing) * preferences.gridSpacing
        : Math.round(rawDy);

      if (dx === 0 && dy === 0 && !interaction.moved) return;
