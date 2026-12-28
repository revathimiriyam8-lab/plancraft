import type { FurnitureCategory, FurnitureKind } from '../types/plan.ts';

export interface FurnitureCatalogItem {
  kind: FurnitureKind;
  name: string;
  category: FurnitureCategory;
  width: number;
  height: number;
  color: string;
  stroke: string;
}

export const FURNITURE_CATEGORIES: { id: FurnitureCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'living', label: 'Living' },
  { id: 'dining', label: 'Dining' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bathroom', label: 'Bath' },
  { id: 'office', label: 'Office' },
];

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  // Bedroom
  { kind: 'bed_king', name: 'King Bed', category: 'bedroom', width: 132, height: 140, color: '#F5F2EB', stroke: '#4D4B46' },
  { kind: 'bed_queen', name: 'Queen Bed', category: 'bedroom', width: 112, height: 132, color: '#F5F2EB', stroke: '#4D4B46' },
  { kind: 'bed_single', name: 'Single Bed', category: 'bedroom', width: 78, height: 128, color: '#F5F2EB', stroke: '#4D4B46' },
  { kind: 'nightstand', name: 'Nightstand', category: 'bedroom', width: 34, height: 34, color: '#E4DFD3', stroke: '#4D4B46' },
  { kind: 'wardrobe', name: 'Wardrobe', category: 'bedroom', width: 140, height: 42, color: '#E4DFD3', stroke: '#4D4B46' },

  // Living
  { kind: 'sofa_3', name: 'Three Seat Sofa', category: 'living', width: 162, height: 58, color: '#DDD7C9', stroke: '#4D4B46' },
  { kind: 'sofa_l', name: 'Corner L Sofa', category: 'living', width: 186, height: 122, color: '#DDD7C9', stroke: '#4D4B46' },
  { kind: 'armchair', name: 'Armchair', category: 'living', width: 54, height: 54, color: '#E5DDD0', stroke: '#4D4B46' },
  { kind: 'coffee_table', name: 'Coffee Table', category: 'living', width: 92, height: 46, color: '#E8E3D9', stroke: '#4D4B46' },
  { kind: 'tv_console', name: 'Media Console', category: 'living', width: 144, height: 32, color: '#E4DFD3', stroke: '#4D4B46' },
  { kind: 'area_rug', name: 'Area Rug', category: 'living', width: 180, height: 120, color: '#EAE2D5', stroke: '#B9B1A0' },

  // Dining
  { kind: 'dining_table', name: 'Dining Table', category: 'dining', width: 128, height: 68, color: '#E7E0D4', stroke: '#4D4B46' },
  { kind: 'round_table', name: 'Round Table', category: 'dining', width: 76, height: 76, color: '#E7E0D4', stroke: '#4D4B46' },
  { kind: 'dining_chair', name: 'Dining Chair', category: 'dining', width: 32, height: 32, color: '#DDD7C9', stroke: '#4D4B46' },
  { kind: 'sideboard', name: 'Sideboard', category: 'dining', width: 120, height: 36, color: '#E4DFD3', stroke: '#4D4B46' },

  // Kitchen
  { kind: 'kitchen_counter', name: 'Counter Run', category: 'kitchen', width: 180, height: 46, color: '#EAE6DC', stroke: '#4D4B46' },
  { kind: 'kitchen_island', name: 'Kitchen Island', category: 'kitchen', width: 156, height: 58, color: '#EFECE3', stroke: '#4D4B46' },
  { kind: 'kitchen_sink', name: 'Sink Cabinet', category: 'kitchen', width: 64, height: 46, color: '#E1E6E8', stroke: '#4D4B46' },
  { kind: 'stove_range', name: 'Stove Range', category: 'kitchen', width: 54, height: 46, color: '#DDD7C9', stroke: '#4D4B46' },
  { kind: 'fridge', name: 'Refrigerator', category: 'kitchen', width: 54, height: 52, color: '#E6E4DF', stroke: '#4D4B46' },

  // Bathroom
  { kind: 'bathtub', name: 'Bathtub', category: 'bathroom', width: 116, height: 56, color: '#FBF9F5', stroke: '#4D4B46' },
  { kind: 'shower', name: 'Walk in Shower', category: 'bathroom', width: 68, height: 68, color: '#FBF9F5', stroke: '#4D4B46' },
  { kind: 'toilet', name: 'Toilet', category: 'bathroom', width: 36, height: 48, color: '#FBF9F5', stroke: '#4D4B46' },
  { kind: 'vanity', name: 'Vanity Sink', category: 'bathroom', width: 76, height: 40, color: '#F2F4F5', stroke: '#4D4B46' },

  // Office
  { kind: 'desk', name: 'Writing Desk', category: 'office', width: 108, height: 50, color: '#EAE6DC', stroke: '#4D4B46' },
  { kind: 'office_chair', name: 'Task Chair', category: 'office', width: 38, height: 38, color: '#DDD7C9', stroke: '#4D4B46' },
  { kind: 'conference_table', name: 'Conference Table', category: 'office', width: 190, height: 92, color: '#E7E0D4', stroke: '#4D4B46' },
  { kind: 'bookshelf', name: 'Bookshelf', category: 'office', width: 150, height: 34, color: '#E4DFD3', stroke: '#4D4B46' },
];
