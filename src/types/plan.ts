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
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'wall';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  color: string;
  groupId?: string;
  locked?: boolean;
}

export interface RoomElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'room';
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  finish: string;
  fill: string;
  showArea: boolean;
  rotation: number;
  groupId?: string;
  locked?: boolean;
}

export interface DoorElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'door';
  x: number;
  y: number;
  width: number;
  rotation: number;
  style: DoorStyle;
  flipX: boolean;
  flipY: boolean;
  swingAngle: number;
  groupId?: string;
  locked?: boolean;
}

export interface WindowElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'window';
  x: number;
  y: number;
  width: number;
  thickness: number;
  rotation: number;
  style: WindowStyle;
  groupId?: string;
  locked?: boolean;
}

export interface FurnitureElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'furniture';
  kind: FurnitureKind;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  color: string;
  stroke: string;
  groupId?: string;
  locked?: boolean;
}

export interface DimensionElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'dimension';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number;
  label?: string;
  groupId?: string;
  locked?: boolean;
}

export interface LabelElement {
  id: string;
  projectId: string;
  pageId: string;
  layerId: string;
  type: 'label';
  x: number;
  y: number;
  text: string;
  fontSize: number;
  rotation: number;
  color: string;
  groupId?: string;
  locked?: boolean;
}

export type FloorPlanElement =
  | WallElement
  | RoomElement
  | DoorElement
  | WindowElement
  | FurnitureElement
  | DimensionElement
  | LabelElement;

export interface FloorPlanPage {
  id: string;
  projectId: string;
  name: string;
  order: number;
  width: number;
  height: number;
  backgroundColor: string;
  createdAt: string;
}

export interface ProjectSummary {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: 'Residential' | 'Apartment' | 'Studio' | 'Office' | 'Commercial' | 'Custom';
  unit: UnitSystem;
  scale: string;
  gridSpacing: number;
  defaultWallThickness: number;
  pageCount: number;
  elementCount: number;
  totalAreaPx: number;
  createdAt: string;
  updatedAt: string;
  previewElements?: FloorPlanElement[];
}

export interface FullProject {
  project: ProjectSummary;
  pages: FloorPlanPage[];
  layers: Layer[];
  elements: FloorPlanElement[];
}

export type TemplateElement =
  | Omit<WallElement, 'projectId'>
  | Omit<RoomElement, 'projectId'>
  | Omit<DoorElement, 'projectId'>
  | Omit<WindowElement, 'projectId'>
  | Omit<FurnitureElement, 'projectId'>
  | Omit<DimensionElement, 'projectId'>
  | Omit<LabelElement, 'projectId'>;

export interface PlanTemplate {
  id: string;
  name: string;
  category: 'Residential' | 'Apartment' | 'Studio' | 'Office' | 'Commercial';
  description: string;
  unit: UnitSystem;
  areaLabel: string;
  roomsSummary: string;
  pages: Omit<FloorPlanPage, 'projectId'>[];
  layers: Omit<Layer, 'projectId'>[];
  elements: TemplateElement[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  studioName: string;
  role: string;
  createdAt: string;
}

export interface EditorPreferences {
  userId: string;
  unit: UnitSystem;
  gridSpacing: number;
  defaultWallThickness: number;
  snapToGrid: boolean;
  snapToWalls: boolean;
  showGrid: boolean;
  showRulers: boolean;
  showDimensions: boolean;
  showAreaLabels: boolean;
  autosaveSeconds: number;
  gridStyle: 'lines' | 'dots';
}

export interface BackupEntry {
  filename: string;
  projectId: string;
  createdAt: string;
  elementCount: number;
  reason: string;
}
