import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowClockwise,
  ArrowLeft,
  ClockCounterClockwise,
  CornersOut,
  Export,
  FloppyDisk,
  GearSix,
  GridFour,
  Magnet,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Plus,
  Sliders,
  Toolbox,
  Trash,
  X,
} from '@phosphor-icons/react';
import type {
  DoorStyle,
  EditorPreferences,
  FloorPlanElement,
  FloorPlanPage,
  FullProject,
  Layer,
  ProjectSummary,
  ToolMode,
  WindowStyle,
} from '../../types/plan.ts';
import { api } from '../../api/client.ts';
import type { FurnitureCatalogItem } from '../../utils/furnitureCatalog.ts';
import {
  alignElements,
  formatShortUnit,
  translateElement,
  uid,
} from '../../utils/geometry.ts';
import { BrandMark } from '../ui/BrandMark.tsx';
import { BackupsModal } from './BackupsModal.tsx';
import { EditorCanvas } from './EditorCanvas.tsx';
import { ExportModal } from './ExportModal.tsx';
import { PropertiesPanel } from './PropertiesPanel.tsx';
import { SettingsModal } from './SettingsModal.tsx';
import { ToolLibraryPanel } from './ToolLibraryPanel.tsx';

interface EditorViewProps {
  initialData: FullProject;
  initialPreferences: EditorPreferences;
  isGuest: boolean;
  onBack: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
  onPreferencesChange?: (prefs: EditorPreferences) => void;
}

const DRAFT_PREFIX = 'plancraft_draft_';

export function EditorView({
  initialData,
  initialPreferences,
  isGuest,
  onBack,
  onNotify,
  onPreferencesChange,
}: EditorViewProps) {
  const [project, setProject] = useState<ProjectSummary>(initialData.project);
  const [pages, setPages] = useState<FloorPlanPage[]>(
    initialData.pages.length > 0
      ? initialData.pages
      : [{ id: 'page-1', projectId: initialData.project.id, name: 'Ground Floor', order: 0, width: 1400, height: 920, backgroundColor: '#FBF9F5', createdAt: new Date().toISOString() }]
  );
  const [layers, setLayers] = useState<Layer[]>(initialData.layers);
  const [elements, setElements] = useState<FloorPlanElement[]>(initialData.elements);
  const [activePageId, setActivePageId] = useState<string>(initialData.pages[0]?.id ?? 'page-1');

  const [preferences, setPreferences] = useState<EditorPreferences>({
    ...initialPreferences,
    unit: initialData.project.unit ?? initialPreferences.unit,
    gridSpacing: initialData.project.gridSpacing ?? initialPreferences.gridSpacing,
    defaultWallThickness: initialData.project.defaultWallThickness ?? initialPreferences.defaultWallThickness,
  });

  const [tool, setTool] = useState<ToolMode>('select');
  const [doorStyle, setDoorStyle] = useState<DoorStyle>('single');
  const [windowStyle, setWindowStyle] = useState<WindowStyle>('casement');
  const [wallThickness, setWallThickness] = useState<number>(initialData.project.defaultWallThickness || 10);
  const [roomAutoWalls, setRoomAutoWalls] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [zoom, setZoom] = useState(0.85);
  const [pan, setPan] = useState({ x: 56, y: 40 });
  const [cursorCoords, setCursorCoords] = useState({ x: 0, y: 0 });

  // History stack for Undo / Redo
  const [past, setPast] = useState<FloorPlanElement[][]>([]);
  const [future, setFuture] = useState<FloorPlanElement[][]>([]);

  // Save state & recovery
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [recoveryDraft, setRecoveryDraft] = useState<{
    savedAt: string;
    pages: FloorPlanPage[];
    layers: Layer[];
    elements: FloorPlanElement[];
  } | null>(null);
