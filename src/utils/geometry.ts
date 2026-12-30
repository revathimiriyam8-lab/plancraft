import type {
  FloorPlanElement,
  UnitSystem,
  WallElement,
} from '../types/plan.ts';

// 20 canvas pixels represent 1 foot at nominal scale (1:100).
export const PX_PER_FT = 20;
export const PX_PER_M = PX_PER_FT / 0.3048; // ~65.62 px per meter

export function pxToUnits(px: number, unit: UnitSystem): number {
  return unit === 'm' ? px / PX_PER_M : px / PX_PER_FT;
}

export function unitsToPx(val: number, unit: UnitSystem): number {
  return unit === 'm' ? val * PX_PER_M : val * PX_PER_FT;
}

export function formatLength(px: number, unit: UnitSystem): string {
  const value = pxToUnits(Math.abs(px), unit);
  if (unit === 'm') {
    return `${value.toFixed(2)} m`;
  }
  const totalInches = Math.round(value * 12);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return inches === 0 ? `${feet}'-0"` : `${feet}'-${inches}"`;
}

export function formatArea(areaPx: number, unit: UnitSystem): string {
  const sqFt = Math.abs(areaPx) / (PX_PER_FT * PX_PER_FT);
  if (unit === 'm') {
    const sqM = sqFt * 0.092903;
    return `${sqM.toFixed(1)} sq m`;
  }
  return `${Math.round(sqFt).toLocaleString()} sq ft`;
}

export function formatShortUnit(val: number, unit: UnitSystem): string {
  if (unit === 'm') {
    return `${pxToUnits(val, unit).toFixed(1)}m`;
  }
  return `${Math.round(pxToUnits(val, unit))}'`;
}

export function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function snapValue(val: number, spacing: number, enabled: boolean): number {
  if (!enabled || spacing <= 0) return Math.round(val);
  return Math.round(val / spacing) * spacing;
}

export interface SnapGuide {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
}

export interface SnapResult {
  x: number;
  y: number;
  snappedToWall: boolean;
  guide?: SnapGuide;
}

export function snapPoint(
  rawX: number,
  rawY: number,
  elements: FloorPlanElement[],
  options: {
    gridSpacing: number;
    snapToGrid: boolean;
    snapToWalls: boolean;
    threshold?: number;
    ignoreIds?: Set<string>;
  }
): SnapResult {
  const threshold = options.threshold ?? 14;
  let bestX = rawX;
  let bestY = rawY;
  let bestDist = threshold;
  let snappedToWall = false;
  let guide: SnapGuide | undefined;

  if (options.snapToWalls) {
    for (const el of elements) {
      if (options.ignoreIds?.has(el.id)) continue;
      if (el.type === 'wall') {
        const candidates = [
          { x: el.x1, y: el.y1, label: 'Endpoint' },
          { x: el.x2, y: el.y2, label: 'Endpoint' },
          { x: (el.x1 + el.x2) / 2, y: (el.y1 + el.y2) / 2, label: 'Midpoint' },
        ];
        for (const c of candidates) {
          const d = dist(rawX, rawY, c.x, c.y);
          if (d < bestDist) {
            bestDist = d;
            bestX = c.x;
            bestY = c.y;
            snappedToWall = true;
            guide = { x1: c.x - 10, y1: c.y, x2: c.x + 10, y2: c.y, label: c.label };
          }
        }
      }
    }
  }

  if (!snappedToWall && options.snapToGrid) {
    bestX = snapValue(rawX, options.gridSpacing, true);
    bestY = snapValue(rawY, options.gridSpacing, true);
  }

  return { x: bestX, y: bestY, snappedToWall, guide };
}

export function projectPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { x: x1, y: y1, t: 0, distance: dist(px, py, x1, y1), angle: 0 };
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0.08, Math.min(0.92, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x: projX, y: projY, t, distance: dist(px, py, projX, projY), angle };
}

export function findNearestWallAttachment(
  px: number,
  py: number,
  elements: FloorPlanElement[],
  maxDistance = 36
): { x: number; y: number; rotation: number; wall: WallElement } | null {
  let best: { x: number; y: number; rotation: number; wall: WallElement; distance: number } | null = null;
  for (const el of elements) {
    if (el.type !== 'wall') continue;
    const proj = projectPointToSegment(px, py, el.x1, el.y1, el.x2, el.y2);
    if (proj.distance <= maxDistance && (!best || proj.distance < best.distance)) {
      best = { x: proj.x, y: proj.y, rotation: Math.round(proj.angle), wall: el, distance: proj.distance };
    }
  }
  return best ? { x: best.x, y: best.y, rotation: best.rotation, wall: best.wall } : null;
}

export function orthogonalize(x1: number, y1: number, x2: number, y2: number): { x: number; y: number } {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  if (dx >= dy) {
    return { x: x2, y: y1 };
  }
  return { x: x1, y: y2 };
}

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getElementBBox(el: FloorPlanElement): BBox {
  if (el.type === 'wall' || el.type === 'dimension') {
    const minX = Math.min(el.x1, el.x2);
    const minY = Math.min(el.y1, el.y2);
    return {
      x: minX,
      y: minY,
      width: Math.max(8, Math.abs(el.x2 - el.x1)),
      height: Math.max(8, Math.abs(el.y2 - el.y1)),
    };
  }
  if (el.type === 'door' || el.type === 'window') {
    const half = el.width / 2;
    const h = el.type === 'door' ? el.width : Math.max(12, el.thickness + 4);
    return {
      x: el.x - half,
      y: el.y - h / 2,
      width: el.width,
      height: h,
    };
  }
  if (el.type === 'label') {
    const estWidth = Math.max(60, el.text.length * (el.fontSize * 0.56));
    return {
      x: el.x,
      y: el.y - el.fontSize,
      width: estWidth,
      height: el.fontSize + 6,
    };
  }
  return {
    x: el.x,
    y: el.y,
    width: el.width,
    height: el.height,
  };
}

export function bboxesIntersect(a: BBox, b: BBox): boolean {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
}

export function translateElement(el: FloorPlanElement, dx: number, dy: number): FloorPlanElement {
  if (el.type === 'wall' || el.type === 'dimension') {
    return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
  }
  return { ...el, x: el.x + dx, y: el.y + dy };
}

export function alignElements(
  elements: FloorPlanElement[],
  selectedIds: Set<string>,
