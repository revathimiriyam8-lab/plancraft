export type UnitSystem = 'ft' | 'm';

export type LayerKind =
  | 'rooms'
  | 'walls'
  | 'doors'
  | 'windows'
  | 'furniture'
  | 'annotations';

export type ToolMode =
  | 'select'
  | 'pan'
  | 'wall'
  | 'room'
  | 'door'
  | 'window'
  | 'dimension'
  | 'label';

export type DoorStyle = 'single' | 'double' | 'sliding' | 'pocket';
export type WindowStyle = 'casement' | 'fixed' | 'sliding' | 'bay';

export type FurnitureCategory =
  | 'bedroom'
  | 'living'
  | 'dining'
  | 'kitchen'
  | 'bathroom'
  | 'office';

export type FurnitureKind =
  | 'bed_king'
  | 'bed_queen'
  | 'bed_single'
  | 'nightstand'
  | 'wardrobe'
  | 'sofa_3'
  | 'sofa_l'
  | 'armchair'
  | 'coffee_table'
  | 'tv_console'
  | 'area_rug'
  | 'dining_table'
  | 'round_table'
  | 'dining_chair'
  | 'sideboard'
  | 'kitchen_counter'
  | 'kitchen_island'
  | 'kitchen_sink'
  | 'stove_range'
  | 'fridge'
  | 'bathtub'
  | 'shower'
  | 'toilet'
  | 'vanity'
  | 'desk'
  | 'office_chair'
  | 'conference_table'
  | 'bookshelf';

export interface Layer {
  id: string;
  projectId: string;
  kind: LayerKind;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  order: number;
}

export interface WallElement {
