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

      const next = elements.map((el) => {
        const orig = interaction.initialMap.get(el.id);
        if (!orig) return el;
        if ((orig.type === 'door' || orig.type === 'window') && interaction.initialMap.size === 1) {
          const moved = translateElement(orig, rawDx, rawDy) as DoorElement | WindowElement;
          const attach = findNearestWallAttachment(moved.x, moved.y, elements, 34);
          if (attach) {
            return { ...moved, x: attach.x, y: attach.y, rotation: attach.rotation };
          }
          return moved;
        }
        return translateElement(orig, dx, dy);
      });
      setDraftElements(next);
      setInteraction({ ...interaction, moved: true });
      return;
    }

    if (interaction.kind === 'wallEnd') {
      const s = snapPoint(raw.x, raw.y, elements, {
        gridSpacing: preferences.gridSpacing,
        snapToGrid: preferences.snapToGrid,
        snapToWalls: preferences.snapToWalls,
        ignoreIds: new Set([interaction.id]),
      });
      let nx = s.x;
      let ny = s.y;
      if (e.shiftKey) {
        const anchorX = interaction.end === '1' ? interaction.orig.x2 : interaction.orig.x1;
        const anchorY = interaction.end === '1' ? interaction.orig.y2 : interaction.orig.y1;
        const o = orthogonalize(anchorX, anchorY, nx, ny);
        nx = o.x;
        ny = o.y;
      }
      setSnapGuide(s.guide ?? null);
      const next = elements.map((el) => {
        if (el.id !== interaction.id || el.type !== 'wall') return el;
        return interaction.end === '1'
          ? { ...el, x1: nx, y1: ny }
          : { ...el, x2: nx, y2: ny };
      });
      setDraftElements(next);
      return;
    }

    if (interaction.kind === 'dimEnd') {
      const s = snapPoint(raw.x, raw.y, elements, {
        gridSpacing: preferences.gridSpacing,
        snapToGrid: preferences.snapToGrid,
        snapToWalls: preferences.snapToWalls,
      });
      const next = elements.map((el) => {
        if (el.id !== interaction.id || el.type !== 'dimension') return el;
        return interaction.end === '1'
          ? { ...el, x1: s.x, y1: s.y }
          : { ...el, x2: s.x, y2: s.y };
      });
      setDraftElements(next);
      return;
    }

    if (interaction.kind === 'resizeBox') {
      const s = snapPoint(raw.x, raw.y, elements, {
        gridSpacing: preferences.gridSpacing,
        snapToGrid: preferences.snapToGrid,
        snapToWalls: false,
      });
      const orig = interaction.orig;
      let x = orig.x;
      let y = orig.y;
      let w = orig.width;
      let h = orig.height;
      const minSize = orig.type === 'room' ? 40 : 18;

      if (interaction.corner === 'se') {
        w = Math.max(minSize, s.x - orig.x);
        h = Math.max(minSize, s.y - orig.y);
      } else if (interaction.corner === 'sw') {
        const right = orig.x + orig.width;
        w = Math.max(minSize, right - s.x);
        x = right - w;
        h = Math.max(minSize, s.y - orig.y);
      } else if (interaction.corner === 'ne') {
        const bottom = orig.y + orig.height;
        w = Math.max(minSize, s.x - orig.x);
        h = Math.max(minSize, bottom - s.y);
        y = bottom - h;
      } else if (interaction.corner === 'nw') {
        const right = orig.x + orig.width;
        const bottom = orig.y + orig.height;
        w = Math.max(minSize, right - s.x);
        h = Math.max(minSize, bottom - s.y);
        x = right - w;
        y = bottom - h;
      }

      const next = elements.map((el) =>
        el.id === interaction.id ? { ...el, x, y, width: w, height: h } : el
      ) as FloorPlanElement[];
      setDraftElements(next);
      return;
    }

    if (interaction.kind === 'rotate') {
      const angleRad = Math.atan2(raw.y - interaction.cy, raw.x - interaction.cx);
      let deg = (angleRad * 180) / Math.PI + 90;
      if (e.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      } else {
        deg = Math.round(deg);
      }
      const next = elements.map((el) =>
        el.id === interaction.id ? { ...el, rotation: deg } : el
      ) as FloorPlanElement[];
      setDraftElements(next);
    }
  };

  const handlePointerUp = () => {
    setSnapGuide(null);

    if (interaction.kind === 'drawWall') {
      if (dist(interaction.x1, interaction.y1, interaction.x2, interaction.y2) >= 12) {
        const wall: WallElement = {
          id: uid('wall'),
          projectId,
          pageId: page.id,
          layerId: getLayerIdByKind('walls'),
          type: 'wall',
          x1: interaction.x1,
          y1: interaction.y1,
          x2: interaction.x2,
          y2: interaction.y2,
          thickness: wallThickness,
          color: '#282A29',
        };
        onCommitElements([...elements, wall], true);
        onSelectionChange(new Set([wall.id]));
      }
    } else if (interaction.kind === 'drawRoom') {
      const rx = Math.min(interaction.x1, interaction.x2);
      const ry = Math.min(interaction.y1, interaction.y2);
      const rw = Math.abs(interaction.x2 - interaction.x1);
      const rh = Math.abs(interaction.y2 - interaction.y1);
      if (rw >= 40 && rh >= 40) {
        const roomCount = elements.filter((el) => el.type === 'room').length + 1;
        const room: RoomElement = {
          id: uid('room'),
          projectId,
          pageId: page.id,
          layerId: getLayerIdByKind('rooms'),
          type: 'room',
          x: rx,
          y: ry,
          width: rw,
          height: rh,
          label: `Room ${roomCount}`,
          finish: 'White Oak',
          fill: '#F4F1EA',
          showArea: true,
          rotation: 0,
        };
        const additions: FloorPlanElement[] = [room];
        if (roomAutoWalls) {
          const wallLayerId = getLayerIdByKind('walls');
          additions.push(
            { id: uid('wall'), projectId, pageId: page.id, layerId: wallLayerId, type: 'wall', x1: rx, y1: ry, x2: rx + rw, y2: ry, thickness: wallThickness, color: '#282A29' },
            { id: uid('wall'), projectId, pageId: page.id, layerId: wallLayerId, type: 'wall', x1: rx + rw, y1: ry, x2: rx + rw, y2: ry + rh, thickness: wallThickness, color: '#282A29' },
            { id: uid('wall'), projectId, pageId: page.id, layerId: wallLayerId, type: 'wall', x1: rx + rw, y1: ry + rh, x2: rx, y2: ry + rh, thickness: wallThickness, color: '#282A29' },
            { id: uid('wall'), projectId, pageId: page.id, layerId: wallLayerId, type: 'wall', x1: rx, y1: ry + rh, x2: rx, y2: ry, thickness: wallThickness, color: '#282A29' }
          );
        }
        onCommitElements([...elements, ...additions], true);
        onSelectionChange(new Set([room.id]));
      }
    } else if (interaction.kind === 'drawDimension') {
      if (dist(interaction.x1, interaction.y1, interaction.x2, interaction.y2) >= 20) {
        const dim: FloorPlanElement = {
          id: uid('dim'),
          projectId,
          pageId: page.id,
          layerId: getLayerIdByKind('annotations'),
          type: 'dimension',
          x1: interaction.x1,
          y1: interaction.y1,
          x2: interaction.x2,
          y2: interaction.y2,
          offset: -28,
        };
        onCommitElements([...elements, dim], true);
        onSelectionChange(new Set([dim.id]));
      }
    } else if (interaction.kind === 'marquee') {
      const box = {
        x: Math.min(interaction.x1, interaction.x2),
        y: Math.min(interaction.y1, interaction.y2),
        width: Math.abs(interaction.x2 - interaction.x1),
        height: Math.abs(interaction.y2 - interaction.y1),
      };
      if (box.width > 4 || box.height > 4) {
        const nextSel = interaction.additive ? new Set(selectedIds) : new Set<string>();
        for (const el of elements) {
          if (el.locked || !isLayerEditable(el.layerId)) continue;
          if (bboxesIntersect(box, getElementBBox(el))) {
            nextSel.add(el.id);
          }
        }
        onSelectionChange(nextSel);
      }
    } else if (draftElements) {
      onCommitElements(draftElements, true);
      setDraftElements(null);
    }

    setInteraction({ kind: 'none' });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const kind = e.dataTransfer.getData('application/plancraft-furniture') as FurnitureKind;
    if (!kind) return;
    const item = FURNITURE_CATALOG.find((f) => f.kind === kind);
    if (!item) return;
    const raw = toWorld(e.clientX, e.clientY);
    const snapped = snapPoint(raw.x - item.width / 2, raw.y - item.height / 2, elements, {
      gridSpacing: preferences.gridSpacing,
      snapToGrid: preferences.snapToGrid,
      snapToWalls: false,
    });
    const el: FloorPlanElement = {
      id: uid('furn'),
      projectId,
      pageId: page.id,
      layerId: getLayerIdByKind('furniture'),
      type: 'furniture',
      kind: item.kind,
      label: item.name,
      x: snapped.x,
      y: snapped.y,
      width: item.width,
      height: item.height,
      rotation: 0,
      color: item.color,
      stroke: item.stroke,
    };
    onCommitElements([...elements, el], true);
    onSelectionChange(new Set([el.id]));
  };

  const commitInlineEdit = () => {
    if (!editingText) return;
    const next = elements.map((el) => {
      if (el.id !== editingText.id) return el;
      if (editingText.field === 'label' && el.type === 'room') {
        return { ...el, label: editingText.value.trim() || el.label };
      }
      if (editingText.field === 'text' && el.type === 'label') {
        return { ...el, text: editingText.value.trim() || 'Note' };
      }
      return el;
    });
    onCommitElements(next, true);
    setEditingText(null);
  };

  const sortedLayers = useMemo(() => [...layers].sort((a, b) => a.order - b.order), [layers]);

  const cursorClass = spaceDown || tool === 'pan' || interaction.kind === 'pan'
    ? 'cursor-grab active:cursor-grabbing'
    : tool === 'select'
    ? 'cursor-default'
    : 'cursor-crosshair';

  // Ruler ticks
  const rulerStepPx = preferences.unit === 'm' ? PX_PER_M : PX_PER_FT * 4;
  const hTicks = useMemo(() => {
    const startWorld = Math.floor(-pan.x / zoom / rulerStepPx) * rulerStepPx;
    const endWorld = Math.ceil((containerSize.w - pan.x) / zoom / rulerStepPx) * rulerStepPx;
    const ticks: { pos: number; label: string }[] = [];
    for (let w = startWorld; w <= endWorld; w += rulerStepPx) {
      const sx = w * zoom + pan.x;
      if (sx >= 24 && sx <= containerSize.w) {
        ticks.push({ pos: sx, label: formatShortUnit(w, preferences.unit) });
      }
    }
    return ticks;
  }, [pan.x, zoom, rulerStepPx, containerSize.w, preferences.unit]);

  const vTicks = useMemo(() => {
    const startWorld = Math.floor(-pan.y / zoom / rulerStepPx) * rulerStepPx;
    const endWorld = Math.ceil((containerSize.h - pan.y) / zoom / rulerStepPx) * rulerStepPx;
    const ticks: { pos: number; label: string }[] = [];
    for (let w = startWorld; w <= endWorld; w += rulerStepPx) {
      const sy = w * zoom + pan.y;
      if (sy >= 24 && sy <= containerSize.h) {
        ticks.push({ pos: sy, label: formatShortUnit(w, preferences.unit) });
      }
    }
    return ticks;
  }, [pan.y, zoom, rulerStepPx, containerSize.h, preferences.unit]);

  const selectedSingle =
    selectedIds.size === 1
      ? visibleElements.find((el) => selectedIds.has(el.id)) ?? null
      : null;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden bg-[#DFDAD0] select-none touch-none ${cursorClass}`}
    >
      {/* Top & Left Rulers */}
      {preferences.showRulers && (
        <>
          <div className="pointer-events-none absolute top-0 left-0 right-0 h-6 bg-[#F5F2EB] border-b border-[#CFC8B9] z-20 overflow-hidden">
            {hTicks.map((t, i) => (
              <div
                key={i}
                style={{ transform: `translateX(${t.pos}px)` }}
                className="absolute top-0 bottom-0 flex flex-col justify-between"
              >
                <span className="pl-1 pt-0.5 text-[10px] font-medium text-[#66625A] tabular-nums leading-none">
                  {t.label}
                </span>
                <span className="w-px h-2 bg-[#A69D8B]" />
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute top-0 left-0 bottom-0 w-6 bg-[#F5F2EB] border-r border-[#CFC8B9] z-20 overflow-hidden">
            {vTicks.map((t, i) => (
              <div
                key={i}
                style={{ transform: `translateY(${t.pos}px)` }}
                className="absolute left-0 right-0 flex items-start justify-between"
              >
                <span
                  className="text-[10px] font-medium text-[#66625A] tabular-nums leading-none pt-0.5 pl-0.5"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  {t.label}
                </span>
                <span className="h-px w-2 bg-[#A69D8B]" />
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute top-0 left-0 w-6 h-6 bg-[#EAE6DC] border-r border-b border-[#CFC8B9] z-30 flex items-center justify-center text-[9px] font-semibold text-[#66625A]">
            {preferences.unit}
          </div>
        </>
      )}

      {/* Main Drafting SVG */}
      <svg
        ref={svgRef}
        className="w-full h-full block"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <pattern
            id="pc-minor-grid"
            width={preferences.gridSpacing}
            height={preferences.gridSpacing}
            patternUnits="userSpaceOnUse"
          >
            {preferences.gridStyle === 'dots' ? (
              <circle cx={0} cy={0} r={1} fill="#C8C0AE" />
            ) : (
              <path
                d={`M ${preferences.gridSpacing} 0 L 0 0 0 ${preferences.gridSpacing}`}
                fill="none"
                stroke="#E8E3D9"
                strokeWidth="0.7"
              />
            )}
          </pattern>
          <pattern
            id="pc-major-grid"
            width={preferences.gridSpacing * 5}
            height={preferences.gridSpacing * 5}
            patternUnits="userSpaceOnUse"
          >
            {preferences.gridStyle === 'dots' ? (
              <circle cx={0} cy={0} r={1.6} fill="#A69D8B" />
            ) : (
              <path
                d={`M ${preferences.gridSpacing * 5} 0 L 0 0 0 ${preferences.gridSpacing * 5}`}
                fill="none"
                stroke="#D4CEC0"
                strokeWidth="1"
              />
            )}
          </pattern>
        </defs>

        <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
          {/* Architectural Sheet Paper */}
          <rect
            x={0}
            y={0}
            width={page.width}
            height={page.height}
            fill={page.backgroundColor || '#FBF9F5'}
            stroke="#C8C0AE"
            strokeWidth={1.2}
          />

          {/* Grid Layer */}
          {preferences.showGrid && (
            <g data-grid-layer="true" pointerEvents="none">
              <rect x={0} y={0} width={page.width} height={page.height} fill="url(#pc-minor-grid)" />
              <rect x={0} y={0} width={page.width} height={page.height} fill="url(#pc-major-grid)" />
            </g>
          )}

          {/* Exportable Plan Root */}
          <g data-plan-root="true">
            {sortedLayers.map((layer) => {
              if (!layer.visible) return null;
              const layerEls = visibleElements.filter((el) => el.layerId === layer.id);
              if (layerEls.length === 0) return null;
              return (
                <g key={layer.id} opacity={layer.opacity}>
                  {layerEls.map((el) => {
                    const isSelected = selectedIds.has(el.id);

                    if (el.type === 'room') {
                      const areaText = formatArea(el.width * el.height, preferences.unit);
                      const dimsText = `${formatLength(el.width, preferences.unit)} × ${formatLength(el.height, preferences.unit)}`;
                      return (
                        <g
                          key={el.id}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditingText({
                              id: el.id,
                              value: el.label,
                              x: el.x + el.width / 2,
                              y: el.y + el.height / 2,
                              field: 'label',
                            });
                          }}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          <rect
                            x={el.x}
                            y={el.y}
                            width={el.width}
                            height={el.height}
                            fill={el.fill}
                            stroke={isSelected ? '#B9664D' : '#CFC8B9'}
                            strokeWidth={isSelected ? 2 : 0.9}
                          />
                          <text
                            x={el.x + el.width / 2}
                            y={el.y + el.height / 2 - (el.showArea && preferences.showAreaLabels ? 8 : 0)}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize={14}
                            fontWeight={600}
                            fill="#282A29"
                            fontFamily="Manrope, sans-serif"
                          >
                            {el.label}
                          </text>
                          {el.showArea && preferences.showAreaLabels && (
                            <>
                              <text
                                x={el.x + el.width / 2}
                                y={el.y + el.height / 2 + 10}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize={11}
                                fontWeight={500}
                                fill="#5B554B"
                                fontFamily="Manrope, sans-serif"
                              >
                                {areaText}
                              </text>
                              {el.width > 120 && el.height > 90 && (
                                <text
                                  x={el.x + el.width / 2}
                                  y={el.y + el.height / 2 + 26}
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  fontSize={10}
                                  fill="#7A7264"
                                  fontFamily="Manrope, sans-serif"
                                >
                                  {dimsText}
                                </text>
                              )}
                            </>
                          )}
                        </g>
                      );
                    }

                    if (el.type === 'furniture') {
                      const cx = el.x + el.width / 2;
                      const cy = el.y + el.height / 2;
                      return (
                        <g
                          key={el.id}
                          transform={`translate(${cx} ${cy}) rotate(${el.rotation}) translate(${-el.width / 2} ${-el.height / 2})`}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          {isSelected && (
                            <rect
                              x={-4}
                              y={-4}
                              width={el.width + 8}
                              height={el.height + 8}
                              rx={4}
                              fill="none"
                              stroke="#B9664D"
                              strokeWidth={1.6}
                              strokeDasharray="4 3"
                              data-export-ignore="true"
                            />
                          )}
                          {renderFurnitureSymbol(el)}
                        </g>
                      );
                    }

                    if (el.type === 'wall') {
                      const lengthLabel = formatLength(dist(el.x1, el.y1, el.x2, el.y2), preferences.unit);
                      return (
                        <g
                          key={el.id}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          {/* Wider invisible hit target */}
                          <line
                            x1={el.x1}
                            y1={el.y1}
                            x2={el.x2}
                            y2={el.y2}
                            stroke="transparent"
                            strokeWidth={Math.max(18, el.thickness + 10)}
                            data-export-ignore="true"
                          />
                          <line
                            x1={el.x1}
                            y1={el.y1}
                            x2={el.x2}
                            y2={el.y2}
                            stroke={isSelected ? '#9E4F38' : el.color || '#282A29'}
                            strokeWidth={el.thickness}
                            strokeLinecap="square"
                          />
                          {isSelected && (
                            <text
                              x={(el.x1 + el.x2) / 2}
                              y={(el.y1 + el.y2) / 2 - 14}
                              textAnchor="middle"
                              fontSize={11}
                              fontWeight={600}
                              fill="#964933"
                              fontFamily="Manrope, sans-serif"
                              data-export-ignore="true"
                            >
                              {lengthLabel}
                            </text>
                          )}
                        </g>
                      );
                    }

                    if (el.type === 'window') {
                      return (
                        <g
                          key={el.id}
                          transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          {renderWindowSymbol(el, isSelected)}
                        </g>
                      );
                    }

                    if (el.type === 'door') {
                      return (
                        <g
                          key={el.id}
                          transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          {renderDoorSymbol(el, isSelected)}
                        </g>
                      );
                    }

                    if (el.type === 'dimension') {
                      if (!preferences.showDimensions) return null;
                      const dx = el.x2 - el.x1;
                      const dy = el.y2 - el.y1;
                      const len = Math.hypot(dx, dy);
                      if (len < 2) return null;
                      const nx = -dy / len;
                      const ny = dx / len;
                      const off = el.offset || -32;
                      const ax1 = el.x1 + nx * off;
                      const ay1 = el.y1 + ny * off;
                      const ax2 = el.x2 + nx * off;
                      const ay2 = el.y2 + ny * off;
                      const mx = (ax1 + ax2) / 2;
                      const my = (ay1 + ay2) / 2;
                      const text = el.label?.trim() || formatLength(len, preferences.unit);
                      const stroke = isSelected ? '#B9664D' : '#5B554B';
                      return (
                        <g
                          key={el.id}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          <line x1={el.x1} y1={el.y1} x2={ax1} y2={ay1} stroke={stroke} strokeOpacity={0.5} strokeWidth={0.9} />
                          <line x1={el.x2} y1={el.y2} x2={ax2} y2={ay2} stroke={stroke} strokeOpacity={0.5} strokeWidth={0.9} />
                          <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} stroke={stroke} strokeWidth={isSelected ? 1.6 : 1.1} />
                          {/* Slash terminators */}
                          <line x1={ax1 - 5} y1={ay1 + 5} x2={ax1 + 5} y2={ay1 - 5} stroke={stroke} strokeWidth={1.6} />
                          <line x1={ax2 - 5} y1={ay2 + 5} x2={ax2 + 5} y2={ay2 - 5} stroke={stroke} strokeWidth={1.6} />
                          <rect x={mx - 28} y={my - 9} width={56} height={18} rx={3} fill="#FBF9F5" stroke={isSelected ? '#B9664D' : 'none'} strokeWidth={0.8} />
                          <text
                            x={mx}
                            y={my + 1}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize={11}
                            fontWeight={600}
                            fill={stroke}
                            fontFamily="Manrope, sans-serif"
                          >
                            {text}
                          </text>
                        </g>
                      );
                    }

                    if (el.type === 'label') {
                      return (
                        <g
                          key={el.id}
                          transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}
                          onPointerDown={(e) => handleElementPointerDown(e, el)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditingText({
                              id: el.id,
                              value: el.text,
                              x: el.x,
                              y: el.y,
                              field: 'text',
                            });
                          }}
                          style={{ cursor: layer.locked || el.locked ? 'not-allowed' : 'move' }}
                        >
                          <text
                            x={0}
                            y={0}
                            fontSize={el.fontSize}
                            fontWeight={600}
                            fill={isSelected ? '#964933' : el.color}
                            fontFamily="Manrope, sans-serif"
                          >
                            {el.text}
                          </text>
                        </g>
                      );
                    }

                    return null;
                  })}
                </g>
              );
            })}
          </g>

          {/* Interactive Overlays (ignored during export) */}
          <g data-export-ignore="true">
            {/* Live Wall Drawing Preview */}
            {interaction.kind === 'drawWall' && (
              <g pointerEvents="none">
                <line
                  x1={interaction.x1}
                  y1={interaction.y1}
                  x2={interaction.x2}
                  y2={interaction.y2}
                  stroke="#9E4F38"
                  strokeWidth={wallThickness}
                  strokeOpacity={0.75}
                  strokeLinecap="square"
                />
                <rect
                  x={(interaction.x1 + interaction.x2) / 2 - 34}
                  y={(interaction.y1 + interaction.y2) / 2 - 28}
                  width={68}
                  height={20}
                  rx={4}
                  fill="#282A29"
                />
                <text
                  x={(interaction.x1 + interaction.x2) / 2}
                  y={(interaction.y1 + interaction.y2) / 2 - 14}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill="#FBF9F5"
                  fontFamily="Manrope, sans-serif"
                >
                  {formatLength(dist(interaction.x1, interaction.y1, interaction.x2, interaction.y2), preferences.unit)}
                </text>
              </g>
            )}

            {/* Live Room Drawing Preview */}
            {interaction.kind === 'drawRoom' && (
              <g pointerEvents="none">
                <rect
                  x={Math.min(interaction.x1, interaction.x2)}
                  y={Math.min(interaction.y1, interaction.y2)}
                  width={Math.abs(interaction.x2 - interaction.x1)}
                  height={Math.abs(interaction.y2 - interaction.y1)}
                  fill="#9DAA96"
                  fillOpacity={0.22}
                  stroke="#5F6D59"
                  strokeWidth={1.8}
                  strokeDasharray="6 4"
                />
                <text
                  x={(interaction.x1 + interaction.x2) / 2}
                  y={(interaction.y1 + interaction.y2) / 2}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="#282A29"
                  fontFamily="Manrope, sans-serif"
                >
                  {formatArea(
                    Math.abs((interaction.x2 - interaction.x1) * (interaction.y2 - interaction.y1)),
                    preferences.unit
                  )}
                </text>
              </g>
            )}

            {/* Live Dimension Drawing Preview */}
            {interaction.kind === 'drawDimension' && (
              <g pointerEvents="none">
                <line
                  x1={interaction.x1}
                  y1={interaction.y1}
                  x2={interaction.x2}
                  y2={interaction.y2}
                  stroke="#9E4F38"
                  strokeWidth={1.4}
                  strokeDasharray="5 3"
                />
                <text
                  x={(interaction.x1 + interaction.x2) / 2}
                  y={(interaction.y1 + interaction.y2) / 2 - 12}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill="#964933"
                  fontFamily="Manrope, sans-serif"
                >
                  {formatLength(dist(interaction.x1, interaction.y1, interaction.x2, interaction.y2), preferences.unit)}
                </text>
              </g>
            )}

            {/* Marquee Select Box */}
            {interaction.kind === 'marquee' && (
              <rect
                x={Math.min(interaction.x1, interaction.x2)}
                y={Math.min(interaction.y1, interaction.y2)}
                width={Math.abs(interaction.x2 - interaction.x1)}
                height={Math.abs(interaction.y2 - interaction.y1)}
                fill="#B9664D"
                fillOpacity={0.12}
                stroke="#B9664D"
                strokeWidth={1.2}
                strokeDasharray="4 3"
                pointerEvents="none"
              />
            )}

            {/* Wall Snap Crosshair */}
            {snapGuide && (
              <g pointerEvents="none">
                <circle cx={(snapGuide.x1 + snapGuide.x2) / 2} cy={snapGuide.y1} r={6} fill="none" stroke="#B9664D" strokeWidth={1.6} />
                <line x1={snapGuide.x1} y1={snapGuide.y1} x2={snapGuide.x2} y2={snapGuide.y2} stroke="#B9664D" strokeWidth={1.2} />
                <line
                  x1={(snapGuide.x1 + snapGuide.x2) / 2}
                  y1={snapGuide.y1 - 10}
                  x2={(snapGuide.x1 + snapGuide.x2) / 2}
                  y2={snapGuide.y1 + 10}
                  stroke="#B9664D"
                  strokeWidth={1.2}
                />
              </g>
            )}

            {/* Hover Attachment Ghost for Door/Window */}
            {(tool === 'door' || tool === 'window') && hoverPoint && (() => {
              const attach = findNearestWallAttachment(hoverPoint.x, hoverPoint.y, elements, 44);
              if (!attach) return null;
              return (
                <g transform={`translate(${attach.x} ${attach.y}) rotate(${attach.rotation})`} pointerEvents="none" opacity={0.65}>
                  <rect x={-30} y={-6} width={60} height={12} fill="#B9664D" fillOpacity={0.35} stroke="#9E4F38" strokeWidth={1.4} />
                </g>
              );
            })()}

            {/* Endpoint Handles for Selected Wall / Dimension */}
            {selectedSingle && (selectedSingle.type === 'wall' || selectedSingle.type === 'dimension') && !selectedSingle.locked && (
              <g>
                {(['1', '2'] as const).map((end) => {
                  const cx = end === '1' ? selectedSingle.x1 : selectedSingle.x2;
                  const cy = end === '1' ? selectedSingle.y1 : selectedSingle.y2;
                  return (
                    <circle
                      key={end}
                      cx={cx}
                      cy={cy}
                      r={7}
                      fill="#FBF9F5"
                      stroke="#9E4F38"
                      strokeWidth={2}
                      className="cursor-pointer"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        svgRef.current?.setPointerCapture(e.pointerId);
                        setInteraction(
                          selectedSingle.type === 'wall'
                            ? { kind: 'wallEnd', id: selectedSingle.id, end, orig: selectedSingle }
                            : { kind: 'dimEnd', id: selectedSingle.id, end, orig: selectedSingle }
                        );
                      }}
                    />
                  );
                })}
              </g>
            )}

            {/* Resize & Rotate Handles for Selected Room / Furniture */}
            {selectedSingle && (selectedSingle.type === 'room' || selectedSingle.type === 'furniture') && !selectedSingle.locked && (
              <g>
                {([
                  { key: 'nw' as const, x: selectedSingle.x, y: selectedSingle.y, cursor: 'cursor-nwse-resize' },
                  { key: 'ne' as const, x: selectedSingle.x + selectedSingle.width, y: selectedSingle.y, cursor: 'cursor-nesw-resize' },
                  { key: 'sw' as const, x: selectedSingle.x, y: selectedSingle.y + selectedSingle.height, cursor: 'cursor-nesw-resize' },
                  { key: 'se' as const, x: selectedSingle.x + selectedSingle.width, y: selectedSingle.y + selectedSingle.height, cursor: 'cursor-nwse-resize' },
                ]).map((h) => (
                  <rect
                    key={h.key}
                    x={h.x - 5}
                    y={h.y - 5}
                    width={10}
                    height={10}
                    rx={2}
                    fill="#FBF9F5"
                    stroke="#9E4F38"
                    strokeWidth={1.8}
                    className={h.cursor}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      svgRef.current?.setPointerCapture(e.pointerId);
                      setInteraction({
                        kind: 'resizeBox',
                        id: selectedSingle.id,
                        corner: h.key,
                        orig: selectedSingle,
                      });
                    }}
                  />
                ))}
                {selectedSingle.type === 'furniture' && (
                  <g>
                    <line
                      x1={selectedSingle.x + selectedSingle.width / 2}
                      y1={selectedSingle.y}
                      x2={selectedSingle.x + selectedSingle.width / 2}
                      y2={selectedSingle.y - 22}
                      stroke="#9E4F38"
                      strokeWidth={1.4}
                    />
                    <circle
                      cx={selectedSingle.x + selectedSingle.width / 2}
                      cy={selectedSingle.y - 24}
                      r={6}
                      fill="#9E4F38"
                      stroke="#FBF9F5"
                      strokeWidth={1.8}
                      className="cursor-grab"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        svgRef.current?.setPointerCapture(e.pointerId);
                        setInteraction({
                          kind: 'rotate',
                          id: selectedSingle.id,
                          cx: selectedSingle.x + selectedSingle.width / 2,
                          cy: selectedSingle.y + selectedSingle.height / 2,
                          orig: selectedSingle,
                        });
                      }}
                    />
                  </g>
                )}
              </g>
            )}

            {/* Rotate Handle for Selected Door / Window */}
            {selectedSingle && (selectedSingle.type === 'door' || selectedSingle.type === 'window') && !selectedSingle.locked && (
              <g>
                <circle
                  cx={selectedSingle.x}
                  cy={selectedSingle.y - Math.max(30, selectedSingle.width * 0.55)}
                  r={6.5}
                  fill="#9E4F38"
                  stroke="#FBF9F5"
                  strokeWidth={1.8}
                  className="cursor-grab"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    svgRef.current?.setPointerCapture(e.pointerId);
                    setInteraction({
                      kind: 'rotate',
                      id: selectedSingle.id,
                      cx: selectedSingle.x,
                      cy: selectedSingle.y,
                      orig: selectedSingle,
                    });
                  }}
                />
              </g>
            )}
          </g>
        </g>
      </svg>

      {/* Inline Room / Annotation Text Editor */}
      {editingText && (
        <input
          type="text"
          value={editingText.value}
          autoFocus
          onChange={(e) => setEditingText({ ...editingText, value: e.target.value })}
          onBlur={commitInlineEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitInlineEdit();
            if (e.key === 'Escape') setEditingText(null);
          }}
          style={{
            left: `${Math.max(40, Math.min(containerSize.w - 180, editingText.x * zoom + pan.x - 75))}px`,
            top: `${Math.max(40, Math.min(containerSize.h - 48, editingText.y * zoom + pan.y - 16))}px`,
          }}
          className="absolute z-40 w-38 px-2.5 py-1 rounded-md bg-[#FBF9F5] border-2 border-[#9E4F38] caption-1 text-[#282A29] text-center shadow-sm"
        />
      )}
    </div>
  );
}
