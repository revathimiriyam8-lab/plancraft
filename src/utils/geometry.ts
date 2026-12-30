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
