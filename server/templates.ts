import type { Layer, PlanTemplate } from '../src/types/plan.ts';

function defaultLayers(): Omit<Layer, 'projectId'>[] {
  return [
    { id: 'layer-rooms', kind: 'rooms', name: 'Rooms', visible: true, locked: false, opacity: 1, order: 0 },
    { id: 'layer-furniture', kind: 'furniture', name: 'Furniture', visible: true, locked: false, opacity: 1, order: 1 },
    { id: 'layer-walls', kind: 'walls', name: 'Walls', visible: true, locked: false, opacity: 1, order: 2 },
    { id: 'layer-windows', kind: 'windows', name: 'Windows', visible: true, locked: false, opacity: 1, order: 3 },
    { id: 'layer-doors', kind: 'doors', name: 'Doors', visible: true, locked: false, opacity: 1, order: 4 },
    { id: 'layer-annotations', kind: 'annotations', name: 'Annotations', visible: true, locked: false, opacity: 1, order: 5 },
  ];
}

const W = '#282A29';
const EXTERIOR = 12;
const INTERIOR = 8;

export const STARTER_TEMPLATES: PlanTemplate[] = [
  {
    id: 'tpl-two-bed-residence',
    name: 'Courtyard Two Bedroom Home',
    category: 'Residential',
    description: 'Balanced 1,180 sq ft residential layout with open living and dining wing, corner kitchen, primary suite, guest bedroom, and central bath.',
    unit: 'ft',
    areaLabel: '1,180 sq ft',
    roomsSummary: '2 Bedrooms · 1 Bath · Open Living',
    pages: [
      {
        id: 'page-ground',
        name: 'Ground Floor',
        order: 0,
        width: 1400,
        height: 920,
        backgroundColor: '#FBF9F5',
        createdAt: '2026-01-12T09:00:00.000Z',
      },
    ],
    layers: defaultLayers(),
    elements: [
      // Rooms (origin at 180, 140; total footprint 840x560 = 42ft x 28ft = 1176 sq ft)
      { id: 'r1', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 180, y: 140, width: 460, height: 320, label: 'Living & Dining', finish: 'White Oak', fill: '#F4F1EA', showArea: true, rotation: 0 },
      { id: 'r2', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 640, y: 140, width: 380, height: 220, label: 'Kitchen', finish: 'Honed Limestone', fill: '#EFECE3', showArea: true, rotation: 0 },
      { id: 'r3', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 180, y: 460, width: 320, height: 240, label: 'Primary Bedroom', finish: 'Natural Linen', fill: '#E8EEE5', showArea: true, rotation: 0 },
      { id: 'r4', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 500, y: 460, width: 200, height: 240, label: 'Bathroom', finish: 'Matte Ceramic', fill: '#E9ECF0', showArea: true, rotation: 0 },
      { id: 'r5', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 700, y: 360, width: 320, height: 340, label: 'Bedroom Two', finish: 'White Oak', fill: '#F3EAE5', showArea: true, rotation: 0 },

      // Exterior walls
      { id: 'w1', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 180, y1: 140, x2: 1020, y2: 140, thickness: EXTERIOR, color: W },
      { id: 'w2', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 1020, y1: 140, x2: 1020, y2: 700, thickness: EXTERIOR, color: W },
      { id: 'w3', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 1020, y1: 700, x2: 180, y2: 700, thickness: EXTERIOR, color: W },
      { id: 'w4', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 180, y1: 700, x2: 180, y2: 140, thickness: EXTERIOR, color: W },

      // Interior walls
      { id: 'w5', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 180, y1: 460, x2: 700, y2: 460, thickness: INTERIOR, color: W },
      { id: 'w6', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 500, y1: 460, x2: 500, y2: 700, thickness: INTERIOR, color: W },
      { id: 'w7', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 700, y1: 360, x2: 700, y2: 700, thickness: INTERIOR, color: W },
      { id: 'w8', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 700, y1: 360, x2: 1020, y2: 360, thickness: INTERIOR, color: W },

      // Windows
      { id: 'win1', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 340, y: 140, width: 140, thickness: EXTERIOR, rotation: 0, style: 'casement' },
      { id: 'win2', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 820, y: 140, width: 110, thickness: EXTERIOR, rotation: 0, style: 'fixed' },
