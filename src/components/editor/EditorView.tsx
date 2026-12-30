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

  // Modals & Responsive Drawers
  const [showExport, setShowExport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBackups, setShowBackups] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mobilePropsOpen, setMobilePropsOpen] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const draftKey = `${DRAFT_PREFIX}${project.id}`;

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const pageElements = useMemo(
    () => elements.filter((el) => el.pageId === activePage.id),
    [elements, activePage.id]
  );

  // Check for newer localStorage recovery draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        savedAt: string;
        pages: FloorPlanPage[];
        layers: Layer[];
        elements: FloorPlanElement[];
      };
      if (
        !isGuest &&
        parsed.savedAt &&
        new Date(parsed.savedAt).getTime() > new Date(project.updatedAt).getTime() + 5000
      ) {
        setRecoveryDraft(parsed);
      }
    } catch {
      // ignore corrupt draft
    }
  }, [draftKey, isGuest, project.updatedAt]);

  // Write localStorage draft whenever elements/pages/layers change
  const persistLocalDraft = useCallback(
    (nextPages: FloorPlanPage[], nextLayers: Layer[], nextElements: FloorPlanElement[]) => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({
            savedAt: new Date().toISOString(),
            pages: nextPages,
            layers: nextLayers,
            elements: nextElements,
          })
        );
      } catch {
        // storage quota fallback
      }
    },
    [draftKey]
  );

  const performSave = useCallback(
    async (
      nextPages = pages,
      nextLayers = layers,
      nextElements = elements,
      opts?: { createBackup?: boolean; reason?: string; silent?: boolean }
    ) => {
      persistLocalDraft(nextPages, nextLayers, nextElements);

      if (isGuest) {
        setSaveState('saved');
        if (!opts?.silent) {
          onNotify('success', 'Saved locally in your browser.');
        }
        return;
      }

      setSaveState('saving');
      try {
        const res = await api.saveProjectState(project.id, {
          name: project.name,
          unit: preferences.unit,
          scale: project.scale,
          gridSpacing: preferences.gridSpacing,
          defaultWallThickness: preferences.defaultWallThickness,
          pages: nextPages,
          layers: nextLayers,
          elements: nextElements,
          createBackup: opts?.createBackup,
          reason: opts?.reason,
        });
        setProject(res.project);
        setSaveState('saved');
        try {
          localStorage.removeItem(draftKey);
        } catch {
          // ignore
        }
        if (!opts?.silent) {
          onNotify('success', opts?.createBackup ? 'Saved snapshot backup.' : 'Project saved.');
        }
      } catch (err) {
        setSaveState('dirty');
        if (!opts?.silent) {
          onNotify('error', err instanceof Error ? err.message : 'Save failed.');
