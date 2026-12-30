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
        }
      }
    },
    [pages, layers, elements, persistLocalDraft, isGuest, project.id, project.name, project.scale, preferences.unit, preferences.gridSpacing, preferences.defaultWallThickness, draftKey, onNotify]
  );

  // Debounced autosave
  useEffect(() => {
    if (saveState !== 'dirty') return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      performSave(pages, layers, elements, { silent: true });
    }, isGuest ? 800 : Math.max(2000, preferences.autosaveSeconds * 1000));
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [saveState, pages, layers, elements, isGuest, preferences.autosaveSeconds, performSave]);

  const commitElements = useCallback(
    (nextPageElements: FloorPlanElement[], pushHistory = true) => {
      const otherPages = elements.filter((el) => el.pageId !== activePage.id);
      const merged = [...otherPages, ...nextPageElements];
      if (pushHistory) {
        setPast((p) => [...p.slice(-59), elements]);
        setFuture([]);
      }
      setElements(merged);
      setSaveState('dirty');
      persistLocalDraft(pages, layers, merged);
    },
    [elements, activePage.id, pages, layers, persistLocalDraft]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [elements, ...f.slice(0, 59)]);
    setElements(prev);
    setSelectedIds(new Set());
    setSaveState('dirty');
  }, [past, elements]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-59), elements]);
    setElements(next);
    setSelectedIds(new Set());
    setSaveState('dirty');
  }, [future, elements]);

  const handleUpdateElement = (id: string, patch: Partial<FloorPlanElement>) => {
    const next = pageElements.map((el) =>
      el.id === id ? ({ ...el, ...patch } as FloorPlanElement) : el
    );
    commitElements(next, true);
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const lockedLayerIds = new Set(layers.filter((l) => l.locked).map((l) => l.id));
    const next = pageElements.filter(
      (el) => !(selectedIds.has(el.id) && !el.locked && !lockedLayerIds.has(el.layerId))
    );
    if (next.length !== pageElements.length) {
      commitElements(next, true);
      setSelectedIds(new Set());
    }
  }, [selectedIds, layers, pageElements, commitElements]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const clones: FloorPlanElement[] = [];
    const newIds = new Set<string>();
    const groupMap = new Map<string, string>();

    for (const el of pageElements) {
      if (!selectedIds.has(el.id)) continue;
      const moved = translateElement(el, 24, 24);
      const id = uid(el.type);
      let groupId: string | undefined;
      if (el.groupId) {
        if (!groupMap.has(el.groupId)) groupMap.set(el.groupId, uid('grp'));
        groupId = groupMap.get(el.groupId);
      }
      clones.push({ ...moved, id, groupId });
      newIds.add(id);
    }

    if (clones.length > 0) {
      commitElements([...pageElements, ...clones], true);
      setSelectedIds(newIds);
    }
  }, [selectedIds, pageElements, commitElements]);

  const handleToggleGroup = useCallback(() => {
    if (selectedIds.size < 2) return;
    const targets = pageElements.filter((el) => selectedIds.has(el.id));
    const alreadyGrouped = targets.every((el) => el.groupId && el.groupId === targets[0].groupId);
    const nextGroupId = alreadyGrouped ? undefined : uid('grp');
    const next = pageElements.map((el) =>
      selectedIds.has(el.id) ? { ...el, groupId: nextGroupId } : el
    );
    commitElements(next, true);
    onNotify('info', alreadyGrouped ? 'Selection ungrouped.' : 'Elements grouped.');
  }, [selectedIds, pageElements, commitElements, onNotify]);

  const handleAlign = (mode: 'left' | 'right' | 'centerX' | 'top' | 'bottom' | 'centerY') => {
    const next = alignElements(pageElements, selectedIds, mode);
    commitElements(next, true);
  };

  const handleMoveSelectedToLayer = (layerId: string) => {
    const next = pageElements.map((el) =>
      selectedIds.has(el.id) ? { ...el, layerId } : el
    );
    commitElements(next, true);
  };

  const handleUpdateLayer = (layerId: string, patch: Partial<Layer>) => {
    setLayers((prev) => prev.map((l) => (l.id === layerId ? { ...l, ...patch } : l)));
    setSaveState('dirty');
  };

  const handleInsertFurniture = (item: FurnitureCatalogItem) => {
    const layerId = layers.find((l) => l.kind === 'furniture')?.id ?? layers[0]?.id ?? 'layer-furniture';
    const x = Math.round(activePage.width / 2 - item.width / 2 + (Math.random() - 0.5) * 40);
    const y = Math.round(activePage.height / 2 - item.height / 2 + (Math.random() - 0.5) * 40);
    const el: FloorPlanElement = {
      id: uid('furn'),
      projectId: project.id,
      pageId: activePage.id,
      layerId,
      type: 'furniture',
      kind: item.kind,
      label: item.name,
      x: Math.round(x / preferences.gridSpacing) * preferences.gridSpacing,
      y: Math.round(y / preferences.gridSpacing) * preferences.gridSpacing,
      width: item.width,
      height: item.height,
      rotation: 0,
      color: item.color,
      stroke: item.stroke,
    };
    commitElements([...pageElements, el], true);
    setSelectedIds(new Set([el.id]));
    setTool('select');
    setMobileToolsOpen(false);
    onNotify('info', `Placed ${item.name}.`);
  };

  const handlePrefsPatch = (patch: Partial<EditorPreferences>) => {
    const updated = { ...preferences, ...patch };
    setPreferences(updated);
    onPreferencesChange?.(updated);
    if (patch.defaultWallThickness) setWallThickness(patch.defaultWallThickness);
    if (patch.unit || patch.gridSpacing || patch.defaultWallThickness) {
      setProject((p) => ({
        ...p,
        unit: patch.unit ?? p.unit,
        gridSpacing: patch.gridSpacing ?? p.gridSpacing,
        defaultWallThickness: patch.defaultWallThickness ?? p.defaultWallThickness,
      }));
      setSaveState('dirty');
    }
    if (!isGuest) {
      api.updatePreferences(updated).catch(() => {});
    }
  };

  const handleAddPage = () => {
    const newPage: FloorPlanPage = {
      id: uid('page'),
      projectId: project.id,
      name: `Level ${pages.length + 1}`,
      order: pages.length,
      width: 1400,
      height: 920,
      backgroundColor: '#FBF9F5',
      createdAt: new Date().toISOString(),
    };
    setPages((prev) => [...prev, newPage]);
    setActivePageId(newPage.id);
    setSelectedIds(new Set());
    setSaveState('dirty');
  };

  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    const remaining = pages.filter((p) => p.id !== pageId);
    setPages(remaining);
    setElements((prev) => prev.filter((el) => el.pageId !== pageId));
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
    }
    setSaveState('dirty');
  };

  const handleFitView = () => {
    setZoom(0.75);
    setPan({ x: 48, y: 40 });
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (mod && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        handleToggleGroup();
        return;
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        performSave(pages, layers, elements, { createBackup: !isGuest, reason: 'Manual save' });
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }
      if (e.key === 'Escape') {
        setSelectedIds(new Set());
        setTool('select');
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') setTool('select');
      else if (key === 'h') setTool('pan');
      else if (key === 'w') setTool('wall');
      else if (key === 'r') setTool('room');
      else if (key === 'd') setTool('door');
      else if (key === 'n') setTool('window');
      else if (key === 'm') setTool('dimension');
      else if (key === 't') setTool('label');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDuplicateSelected, handleToggleGroup, handleDeleteSelected, performSave, pages, layers, elements, isGuest]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#EAE6DC] text-[#282A29]">
      {/* Compact Top Editor Toolbar */}
      <header className="h-14 px-3 md:px-4 bg-[#FBF9F5] border-b border-[#D4CEC0] flex items-center justify-between gap-2 shrink-0 no-print">
        {/* Left: Back + Project Name */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            title={isGuest ? 'Return to landing page' : 'Return to workspace'}
            className="w-9 h-9 rounded-lg border border-[#D4CEC0] bg-[#F5F2EB] hover:bg-[#EAE6DC] flex items-center justify-center shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="hidden sm:flex shrink-0">
            <BrandMark size={20} />
          </div>
          <input
            type="text"
            aria-label="Project name"
            value={project.name}
            onChange={(e) => {
              setProject((p) => ({ ...p, name: e.target.value }));
              setSaveState('dirty');
            }}
            className="title-4 font-semibold text-[#282A29] bg-transparent hover:bg-[#F5F2EB] focus:bg-[#F5F2EB] px-2 py-1 rounded-md border border-transparent focus:border-[#D4CEC0] min-w-[100px] max-w-[200px] md:max-w-[260px] truncate"
          />
          <span className="hidden md:inline caption-5 text-[#66625A] whitespace-nowrap">
            {isGuest
              ? saveState === 'dirty' ? 'Drafting locally' : 'Saved locally'
              : saveState === 'saving'
              ? 'Saving...'
              : saveState === 'dirty'
              ? 'Unsaved changes'
              : 'Saved'}
          </span>
        </div>

        {/* Center: Undo/Redo, Unit, Snap, Grid, Zoom */}
        <div className="hidden lg:flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-2 rounded-lg hover:bg-[#EAE6DC] disabled:opacity-35"
          >
            <ArrowCounterClockwise size={16} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-2 rounded-lg hover:bg-[#EAE6DC] disabled:opacity-35"
          >
            <ArrowClockwise size={16} />
          </button>

          <div className="w-px h-5 bg-[#D4CEC0] mx-1" />

          <button
            type="button"
            onClick={() => handlePrefsPatch({ unit: preferences.unit === 'ft' ? 'm' : 'ft' })}
            title="Switch measurement unit"
            className="px-2.5 py-1.5 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] caption-3 hover:bg-[#EAE6DC] tabular-nums"
          >
            {preferences.unit === 'ft' ? 'ft' : 'm'}
          </button>
          <button
            type="button"
            onClick={() => handlePrefsPatch({ showGrid: !preferences.showGrid })}
            title="Toggle grid"
            aria-pressed={preferences.showGrid}
            className={`p-2 rounded-lg border ${
              preferences.showGrid ? 'bg-[#EAE6DC] border-[#B9B1A0]' : 'border-transparent hover:bg-[#EAE6DC]'
            }`}
          >
            <GridFour size={16} />
          </button>
          <button
            type="button"
            onClick={() => handlePrefsPatch({ snapToGrid: !preferences.snapToGrid, snapToWalls: !preferences.snapToWalls })}
            title="Toggle snapping"
            aria-pressed={preferences.snapToGrid}
            className={`p-2 rounded-lg border ${
              preferences.snapToGrid ? 'bg-[#EAE6DC] border-[#B9B1A0]' : 'border-transparent hover:bg-[#EAE6DC]'
            }`}
          >
            <Magnet size={16} />
          </button>

          <div className="w-px h-5 bg-[#D4CEC0] mx-1" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.25, z - 0.12))}
            aria-label="Zoom out"
            className="p-2 rounded-lg hover:bg-[#EAE6DC]"
          >
            <MagnifyingGlassMinus size={16} />
          </button>
          <span className="caption-3 w-11 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, z + 0.12))}
            aria-label="Zoom in"
            className="p-2 rounded-lg hover:bg-[#EAE6DC]"
          >
            <MagnifyingGlassPlus size={16} />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            title="Reset view"
            aria-label="Reset view"
            className="p-2 rounded-lg hover:bg-[#EAE6DC]"
          >
            <CornersOut size={16} />
          </button>
        </div>

        {/* Right: Backups, Settings, Save, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowBackups(true)}
            title="Snapshot history"
            aria-label="Snapshot history"
            className="hidden sm:flex p-2 rounded-lg hover:bg-[#EAE6DC]"
          >
            <ClockCounterClockwise size={17} />
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            title="Drafting settings"
            aria-label="Drafting settings"
            className="p-2 rounded-lg hover:bg-[#EAE6DC]"
          >
            <GearSix size={17} />
          </button>
          <button
            type="button"
            onClick={() => performSave(pages, layers, elements, { createBackup: !isGuest, reason: 'Manual save' })}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE6DC] hover:bg-[#DDD7C9] text-[#282A29] button-xsm"
          >
            <FloppyDisk size={15} />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9E4F38] hover:bg-[#87412D] text-[#FBF9F5] button-xsm"
          >
            <Export size={15} />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Recovery Banner */}
      {recoveryDraft && (
        <div className="px-4 py-2 bg-[#F4E6E0] border-b border-[#E2B3A4] flex flex-wrap items-center justify-between gap-2 no-print">
          <p className="caption-2 text-[#4F251A]">
            A newer local recovery draft from {new Date(recoveryDraft.savedAt).toLocaleTimeString()} was found.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPages(recoveryDraft.pages);
                setLayers(recoveryDraft.layers);
                setElements(recoveryDraft.elements);
                setRecoveryDraft(null);
                setSaveState('dirty');
                onNotify('info', 'Recovered unsaved draft.');
              }}
              className="px-3 py-1 rounded-md bg-[#9E4F38] text-[#FBF9F5] caption-3"
            >
              Restore draft
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(draftKey);
                } catch {
                  // ignore
                }
                setRecoveryDraft(null);
              }}
              className="px-2.5 py-1 rounded-md bg-[#FBF9F5] border border-[#D4CEC0] caption-3"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Three-Pane Studio */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop Left Panel */}
        <aside className="hidden md:block w-60 lg:w-64 border-r border-[#D4CEC0] shrink-0 no-print">
          <ToolLibraryPanel
            tool={tool}
            onToolChange={setTool}
            doorStyle={doorStyle}
            onDoorStyleChange={setDoorStyle}
            windowStyle={windowStyle}
            onWindowStyleChange={setWindowStyle}
            wallThickness={wallThickness}
            onWallThicknessChange={setWallThickness}
            roomAutoWalls={roomAutoWalls}
            onRoomAutoWallsChange={setRoomAutoWalls}
            onInsertFurniture={handleInsertFurniture}
          />
        </aside>

        {/* Central Canvas Viewport */}
        <main className="flex-1 min-w-0 relative">
          <EditorCanvas
            projectId={project.id}
            page={activePage}
            layers={layers}
            elements={pageElements}
            selectedIds={selectedIds}
            tool={tool}
            doorStyle={doorStyle}
            windowStyle={windowStyle}
            wallThickness={wallThickness}
            roomAutoWalls={roomAutoWalls}
            preferences={preferences}
            zoom={zoom}
            pan={pan}
            svgRef={svgRef}
            onZoomChange={setZoom}
            onPanChange={setPan}
            onSelectionChange={setSelectedIds}
            onCommitElements={(next) => commitElements(next, true)}
            onCursorMove={setCursorCoords}
            onToolReset={() => setTool('select')}
          />

          {/* Mobile Drawer Trigger Buttons */}
          <div className="md:hidden fixed bottom-14 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none no-print">
            <button
              type="button"
              onClick={() => setMobileToolsOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#282A29] text-[#FBF9F5] button-xsm shadow-sm"
            >
              <Toolbox size={16} />
              <span>Tools</span>
            </button>
            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={past.length === 0}
                aria-label="Undo"
                className="w-10 h-10 rounded-xl bg-[#FBF9F5] border border-[#D4CEC0] flex items-center justify-center disabled:opacity-40"
              >
                <ArrowCounterClockwise size={16} />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={future.length === 0}
                aria-label="Redo"
                className="w-10 h-10 rounded-xl bg-[#FBF9F5] border border-[#D4CEC0] flex items-center justify-center disabled:opacity-40"
              >
                <ArrowClockwise size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setMobilePropsOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FBF9F5] border border-[#D4CEC0] text-[#282A29] button-xsm shadow-sm"
            >
              <Sliders size={16} />
              <span>Inspect</span>
            </button>
          </div>
        </main>

        {/* Desktop Right Panel */}
        <aside className="hidden lg:block w-72 border-l border-[#D4CEC0] shrink-0 no-print">
          <PropertiesPanel
            elements={pageElements}
            selectedIds={selectedIds}
            layers={layers}
            unit={preferences.unit}
            scale={project.scale}
            pageName={activePage.name}
            onUpdateElement={handleUpdateElement}
            onDeleteSelected={handleDeleteSelected}
            onDuplicateSelected={handleDuplicateSelected}
            onToggleGroup={handleToggleGroup}
            onAlign={handleAlign}
            onUpdateLayer={handleUpdateLayer}
            onMoveSelectedToLayer={handleMoveSelectedToLayer}
          />
        </aside>

        {/* Mobile Tools Drawer */}
        {mobileToolsOpen && (
          <div className="fixed inset-0 z-50 md:hidden bg-[#171817]/40 backdrop-blur-xs flex" onClick={() => setMobileToolsOpen(false)}>
            <div className="w-72 max-w-[85vw] h-full bg-[#F5F2EB] border-r border-[#D4CEC0] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="px-3 py-2 border-b border-[#D4CEC0] flex items-center justify-between">
                <span className="title-4">Tools & library</span>
                <button type="button" onClick={() => setMobileToolsOpen(false)} aria-label="Close tools" className="p-1.5">
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ToolLibraryPanel
                  tool={tool}
                  onToolChange={(t) => {
                    setTool(t);
                    setMobileToolsOpen(false);
                  }}
                  doorStyle={doorStyle}
                  onDoorStyleChange={setDoorStyle}
                  windowStyle={windowStyle}
                  onWindowStyleChange={setWindowStyle}
                  wallThickness={wallThickness}
                  onWallThicknessChange={setWallThickness}
                  roomAutoWalls={roomAutoWalls}
                  onRoomAutoWallsChange={setRoomAutoWalls}
                  onInsertFurniture={handleInsertFurniture}
                />
              </div>
            </div>
          </div>
        )}

        {/* Mobile Properties Drawer */}
        {mobilePropsOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-[#171817]/40 backdrop-blur-xs flex justify-end" onClick={() => setMobilePropsOpen(false)}>
            <div className="w-72 max-w-[85vw] h-full bg-[#F5F2EB] border-l border-[#D4CEC0] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="px-3 py-2 border-b border-[#D4CEC0] flex items-center justify-between">
                <span className="title-4">Properties & layers</span>
                <button type="button" onClick={() => setMobilePropsOpen(false)} aria-label="Close inspector" className="p-1.5">
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <PropertiesPanel
                  elements={pageElements}
                  selectedIds={selectedIds}
                  layers={layers}
                  unit={preferences.unit}
                  scale={project.scale}
                  pageName={activePage.name}
                  onUpdateElement={handleUpdateElement}
                  onDeleteSelected={handleDeleteSelected}
                  onDuplicateSelected={handleDuplicateSelected}
                  onToggleGroup={handleToggleGroup}
                  onAlign={handleAlign}
                  onUpdateLayer={handleUpdateLayer}
                  onMoveSelectedToLayer={handleMoveSelectedToLayer}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sheet Level Bar & Live Coordinates */}
      <footer className="h-10 px-3 bg-[#FBF9F5] border-t border-[#D4CEC0] flex items-center justify-between gap-3 shrink-0 no-print">
        <div className="flex items-center gap-1 overflow-x-auto">
          {pages.map((pg) => {
            const active = pg.id === activePage.id;
            return (
              <div
                key={pg.id}
                className={`flex items-center rounded-md px-2 py-1 gap-1.5 caption-4 whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'bg-[#282A29] text-[#FBF9F5]' : 'text-[#4D4B46] hover:bg-[#EAE6DC]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActivePageId(pg.id);
                    setSelectedIds(new Set());
                  }}
                >
                  {pg.name}
                </button>
                {pages.length > 1 && active && (
                  <button
                    type="button"
                    onClick={() => handleDeletePage(pg.id)}
                    aria-label={`Remove ${pg.name}`}
                    className="opacity-70 hover:opacity-100"
                  >
                    <Trash size={11} />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={handleAddPage}
            title="Add floor level"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[#4D4B46] hover:bg-[#EAE6DC] caption-4 shrink-0"
          >
            <Plus size={12} />
            <span className="hidden sm:inline">Add level</span>
          </button>
        </div>

        <div className="flex items-center gap-3 caption-5 text-[#66625A] tabular-nums shrink-0">
          <span className="hidden sm:inline">
            X {formatShortUnit(cursorCoords.x, preferences.unit)} · Y {formatShortUnit(cursorCoords.y, preferences.unit)}
          </span>
          <span>Scale {project.scale}</span>
        </div>
      </footer>

      <ExportModal
        open={showExport}
        project={project}
        page={activePage}
        pages={pages}
        layers={layers}
        elements={elements}
        unit={preferences.unit}
        svgRef={svgRef}
        onNotify={onNotify}
        onClose={() => setShowExport(false)}
      />

      <SettingsModal
        open={showSettings}
        preferences={preferences}
        scale={project.scale}
        onChange={handlePrefsPatch}
        onScaleChange={(s) => {
          setProject((p) => ({ ...p, scale: s }));
          setSaveState('dirty');
        }}
        onClose={() => setShowSettings(false)}
      />

      <BackupsModal
        open={showBackups}
        projectId={project.id}
        isGuest={isGuest}
        onCreateSnapshot={() => performSave(pages, layers, elements, { createBackup: true, reason: 'Manual snapshot' })}
        onRestore={async (filename) => {
          try {
            const res = await api.restoreBackup(project.id, filename);
            setProject(res.project);
            setPages(res.pages);
            setLayers(res.layers);
            setElements(res.elements);
            setActivePageId(res.pages[0]?.id ?? activePageId);
            setSelectedIds(new Set());
            setSaveState('saved');
            onNotify('success', 'Restored selected snapshot.');
          } catch (err) {
            onNotify('error', err instanceof Error ? err.message : 'Restore failed.');
          }
        }}
        onClose={() => setShowBackups(false)}
      />
    </div>
  );
}
