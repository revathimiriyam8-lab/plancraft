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
      { id: 'win3', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 180, y: 580, width: 100, thickness: EXTERIOR, rotation: 90, style: 'casement' },
      { id: 'win4', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 1020, y: 540, width: 110, thickness: EXTERIOR, rotation: 90, style: 'sliding' },
      { id: 'win5', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 340, y: 700, width: 100, thickness: EXTERIOR, rotation: 0, style: 'casement' },

      // Doors
      { id: 'd1', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 180, y: 310, width: 64, rotation: 90, style: 'single', flipX: false, flipY: false, swingAngle: 90 },
      { id: 'd2', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 420, y: 460, width: 56, rotation: 0, style: 'single', flipX: false, flipY: false, swingAngle: 90 },
      { id: 'd3', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 590, y: 460, width: 52, rotation: 0, style: 'single', flipX: true, flipY: false, swingAngle: 90 },
      { id: 'd4', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 700, y: 420, width: 56, rotation: 90, style: 'single', flipX: false, flipY: false, swingAngle: 90 },

      // Furniture
      { id: 'f1', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'area_rug', label: 'Wool Rug', x: 255, y: 205, width: 185, height: 120, rotation: 0, color: '#EAE2D5', stroke: '#B9B1A0' },
      { id: 'f2', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'sofa_3', label: 'Three Seat Sofa', x: 265, y: 195, width: 165, height: 60, rotation: 0, color: '#DDD7C9', stroke: '#4D4B46' },
      { id: 'f3', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'coffee_table', label: 'Coffee Table', x: 300, y: 272, width: 92, height: 46, rotation: 0, color: '#E8E3D9', stroke: '#4D4B46' },
      { id: 'f4', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'armchair', label: 'Lounge Chair', x: 420, y: 268, width: 54, height: 54, rotation: -35, color: '#E5DDD0', stroke: '#4D4B46' },
      { id: 'f5', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'dining_table', label: 'Dining Table', x: 500, y: 265, width: 112, height: 66, rotation: 0, color: '#E7E0D4', stroke: '#4D4B46' },
      { id: 'f6', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'kitchen_counter', label: 'Counter Run', x: 710, y: 150, width: 295, height: 46, rotation: 0, color: '#EAE6DC', stroke: '#4D4B46' },
      { id: 'f7', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'kitchen_sink', label: 'Sink Base', x: 790, y: 150, width: 64, height: 46, rotation: 0, color: '#E1E6E8', stroke: '#4D4B46' },
      { id: 'f8', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'stove_range', label: 'Range', x: 900, y: 150, width: 54, height: 46, rotation: 0, color: '#DDD7C9', stroke: '#4D4B46' },
      { id: 'f9', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'fridge', label: 'Refrigerator', x: 650, y: 150, width: 54, height: 52, rotation: 0, color: '#E6E4DF', stroke: '#4D4B46' },
      { id: 'f10', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'kitchen_island', label: 'Island', x: 760, y: 245, width: 156, height: 58, rotation: 0, color: '#EFECE3', stroke: '#4D4B46' },
      { id: 'f11', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'bed_king', label: 'King Bed', x: 240, y: 540, width: 132, height: 140, rotation: 0, color: '#F5F2EB', stroke: '#4D4B46' },
      { id: 'f12', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'nightstand', label: 'Nightstand', x: 202, y: 638, width: 32, height: 34, rotation: 0, color: '#E4DFD3', stroke: '#4D4B46' },
      { id: 'f13', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'nightstand', label: 'Nightstand', x: 380, y: 638, width: 32, height: 34, rotation: 0, color: '#E4DFD3', stroke: '#4D4B46' },
      { id: 'f14', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'bathtub', label: 'Bathtub', x: 515, y: 625, width: 112, height: 56, rotation: 0, color: '#FBF9F5', stroke: '#4D4B46' },
      { id: 'f15', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'toilet', label: 'Toilet', x: 645, y: 635, width: 36, height: 48, rotation: 0, color: '#FBF9F5', stroke: '#4D4B46' },
      { id: 'f16', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'vanity', label: 'Vanity', x: 515, y: 512, width: 76, height: 40, rotation: 0, color: '#F2F4F5', stroke: '#4D4B46' },
      { id: 'f17', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'bed_queen', label: 'Queen Bed', x: 870, y: 545, width: 120, height: 132, rotation: 0, color: '#F5F2EB', stroke: '#4D4B46' },
      { id: 'f18', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'desk', label: 'Writing Desk', x: 755, y: 640, width: 88, height: 44, rotation: 0, color: '#E7E0D4', stroke: '#4D4B46' },

      // Dimensions
      { id: 'dim1', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 180, y1: 140, x2: 1020, y2: 140, offset: -48 },
      { id: 'dim2', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 1020, y1: 140, x2: 1020, y2: 700, offset: 52 },
      { id: 'dim3', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 180, y1: 700, x2: 500, y2: 700, offset: 44 },
      { id: 'dim4', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 500, y1: 700, x2: 700, y2: 700, offset: 44 },
      { id: 'dim5', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 700, y1: 700, x2: 1020, y2: 700, offset: 44 },
    ],
  },
  {
    id: 'tpl-studio-apartment',
    name: 'Corner Studio Apartment',
    category: 'Studio',
    description: 'Compact 520 sq ft corner studio maximizing daylight with sleeping alcove, linear kitchen wall, and enclosed bathroom.',
    unit: 'ft',
    areaLabel: '520 sq ft',
    roomsSummary: 'Open Studio · 1 Bath · Alcove',
    pages: [
      { id: 'page-ground', name: 'Unit 4B', order: 0, width: 1200, height: 820, backgroundColor: '#FBF9F5', createdAt: '2026-01-15T10:00:00.000Z' },
    ],
    layers: defaultLayers(),
    elements: [
      { id: 'sr1', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 240, y: 160, width: 520, height: 400, label: 'Living & Sleep Zone', finish: 'Maple Plank', fill: '#F4F1EA', showArea: true, rotation: 0 },
      { id: 'sr2', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 560, y: 380, width: 200, height: 180, label: 'Bath', finish: 'Stone Tile', fill: '#E9ECF0', showArea: true, rotation: 0 },
      { id: 'sw1', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 240, y1: 160, x2: 760, y2: 160, thickness: EXTERIOR, color: W },
      { id: 'sw2', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 760, y1: 160, x2: 760, y2: 560, thickness: EXTERIOR, color: W },
      { id: 'sw3', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 760, y1: 560, x2: 240, y2: 560, thickness: EXTERIOR, color: W },
      { id: 'sw4', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 240, y1: 560, x2: 240, y2: 160, thickness: EXTERIOR, color: W },
      { id: 'sw5', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 560, y1: 380, x2: 760, y2: 380, thickness: INTERIOR, color: W },
      { id: 'sw6', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 560, y1: 380, x2: 560, y2: 560, thickness: INTERIOR, color: W },
      { id: 'swin1', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 380, y: 160, width: 150, thickness: EXTERIOR, rotation: 0, style: 'casement' },
      { id: 'swin2', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 240, y: 290, width: 120, thickness: EXTERIOR, rotation: 90, style: 'fixed' },
      { id: 'sd1', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 430, y: 560, width: 58, rotation: 0, style: 'single', flipX: false, flipY: true, swingAngle: 90 },
      { id: 'sd2', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 630, y: 380, width: 48, rotation: 0, style: 'single', flipX: false, flipY: false, swingAngle: 90 },
      { id: 'sf1', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'bed_queen', label: 'Queen Bed', x: 264, y: 186, width: 112, height: 128, rotation: 0, color: '#F5F2EB', stroke: '#4D4B46' },
      { id: 'sf2', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'sofa_3', label: 'Sofa', x: 270, y: 390, width: 145, height: 56, rotation: 0, color: '#DDD7C9', stroke: '#4D4B46' },
      { id: 'sf3', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'coffee_table', label: 'Table', x: 300, y: 462, width: 84, height: 42, rotation: 0, color: '#E8E3D9', stroke: '#4D4B46' },
      { id: 'sf4', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'kitchen_counter', label: 'Kitchen Wall', x: 560, y: 170, width: 190, height: 46, rotation: 0, color: '#EAE6DC', stroke: '#4D4B46' },
      { id: 'sf5', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'round_table', label: 'Cafe Table', x: 580, y: 265, width: 68, height: 68, rotation: 0, color: '#E7E0D4', stroke: '#4D4B46' },
      { id: 'sf6', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'shower', label: 'Shower', x: 690, y: 484, width: 62, height: 68, rotation: 0, color: '#FBF9F5', stroke: '#4D4B46' },
      { id: 'sf7', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'toilet', label: 'Toilet', x: 580, y: 498, width: 34, height: 46, rotation: 0, color: '#FBF9F5', stroke: '#4D4B46' },
      { id: 'sf8', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'vanity', label: 'Sink', x: 620, y: 394, width: 64, height: 36, rotation: 0, color: '#F2F4F5', stroke: '#4D4B46' },
      { id: 'sdim1', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 240, y1: 160, x2: 760, y2: 160, offset: -44 },
      { id: 'sdim2', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 760, y1: 160, x2: 760, y2: 560, offset: 48 },
    ],
  },
  {
    id: 'tpl-loft-apartment',
    name: 'Garden One Bedroom Loft',
    category: 'Apartment',
    description: 'Generous 790 sq ft apartment plan separating quiet bedroom wing from social dining terrace and pass-through kitchen.',
    unit: 'ft',
    areaLabel: '790 sq ft',
    roomsSummary: '1 Bedroom · 1 Bath · Dining',
    pages: [
      { id: 'page-ground', name: 'Level 2', order: 0, width: 1320, height: 860, backgroundColor: '#FBF9F5', createdAt: '2026-01-19T14:20:00.000Z' },
    ],
    layers: defaultLayers(),
    elements: [
      { id: 'lr1', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 200, y: 160, width: 380, height: 440, label: 'Living & Dining', finish: 'Smoked Oak', fill: '#F4F1EA', showArea: true, rotation: 0 },
      { id: 'lr2', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 580, y: 160, width: 300, height: 260, label: 'Bedroom Suite', finish: 'Warm Linen', fill: '#E8EEE5', showArea: true, rotation: 0 },
      { id: 'lr3', pageId: 'page-ground', layerId: 'layer-rooms', type: 'room', x: 580, y: 420, width: 300, height: 180, label: 'Kitchen & Bath', finish: 'Terrazzo', fill: '#EFECE3', showArea: true, rotation: 0 },
      { id: 'lw1', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 200, y1: 160, x2: 880, y2: 160, thickness: EXTERIOR, color: W },
      { id: 'lw2', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 880, y1: 160, x2: 880, y2: 600, thickness: EXTERIOR, color: W },
      { id: 'lw3', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 880, y1: 600, x2: 200, y2: 600, thickness: EXTERIOR, color: W },
      { id: 'lw4', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 200, y1: 600, x2: 200, y2: 160, thickness: EXTERIOR, color: W },
      { id: 'lw5', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 580, y1: 160, x2: 580, y2: 600, thickness: INTERIOR, color: W },
      { id: 'lw6', pageId: 'page-ground', layerId: 'layer-walls', type: 'wall', x1: 580, y1: 420, x2: 880, y2: 420, thickness: INTERIOR, color: W },
      { id: 'lwin1', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 390, y: 160, width: 150, thickness: EXTERIOR, rotation: 0, style: 'casement' },
      { id: 'lwin2', pageId: 'page-ground', layerId: 'layer-windows', type: 'window', x: 730, y: 160, width: 120, thickness: EXTERIOR, rotation: 0, style: 'casement' },
      { id: 'ld1', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 580, y: 310, width: 58, rotation: 90, style: 'single', flipX: false, flipY: false, swingAngle: 90 },
      { id: 'ld2', pageId: 'page-ground', layerId: 'layer-doors', type: 'door', x: 580, y: 510, width: 58, rotation: 90, style: 'sliding', flipX: false, flipY: false, swingAngle: 90 },
      { id: 'lf1', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'sofa_l', label: 'Sectional', x: 230, y: 210, width: 190, height: 124, rotation: 0, color: '#DDD7C9', stroke: '#4D4B46' },
      { id: 'lf2', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'dining_table', label: 'Dining Table', x: 310, y: 455, width: 124, height: 66, rotation: 0, color: '#E7E0D4', stroke: '#4D4B46' },
      { id: 'lf3', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'bed_king', label: 'King Bed', x: 675, y: 190, width: 132, height: 140, rotation: 0, color: '#F5F2EB', stroke: '#4D4B46' },
      { id: 'lf4', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'wardrobe', label: 'Wardrobe', x: 600, y: 368, width: 148, height: 42, rotation: 0, color: '#E4DFD3', stroke: '#4D4B46' },
      { id: 'lf5', pageId: 'page-ground', layerId: 'layer-furniture', type: 'furniture', kind: 'kitchen_counter', label: 'Kitchen Run', x: 615, y: 544, width: 250, height: 46, rotation: 0, color: '#EAE6DC', stroke: '#4D4B46' },
      { id: 'ldim1', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 200, y1: 160, x2: 880, y2: 160, offset: -44 },
      { id: 'ldim2', pageId: 'page-ground', layerId: 'layer-annotations', type: 'dimension', x1: 880, y1: 160, x2: 880, y2: 600, offset: 48 },
    ],
  },
  {
    id: 'tpl-design-office',
    name: 'Architectural Studio Office',
    category: 'Office',
    description: 'Open studio suite designed for six desks, an eight seat conference table, reception entry, and library storage wall.',
    unit: 'ft',
    areaLabel: '1,340 sq ft',
    roomsSummary: '6 Desks · Boardroom · Reception',
    pages: [
      { id: 'page-ground', name: 'Suite 300', order: 0, width: 1440, height: 920, backgroundColor: '#FBF9F5', createdAt: '2026-01-24T11:30:00.000Z' },
    ],
    layers: defaultLayers(),
