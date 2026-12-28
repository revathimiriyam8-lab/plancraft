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
