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
