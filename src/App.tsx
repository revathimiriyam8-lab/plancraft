import { useCallback, useEffect, useState } from 'react';
import type {
  EditorPreferences,
  FloorPlanElement,
  FloorPlanPage,
  FullProject,
  Layer,
  PlanTemplate,
  ProjectSummary,
  UserProfile,
} from './types/plan.ts';
import { api } from './api/client.ts';
import { computeTotalArea } from './utils/geometry.ts';
import { AuthView } from './components/auth/AuthView.tsx';
import { DashboardView } from './components/dashboard/DashboardView.tsx';
import { EditorView } from './components/editor/EditorView.tsx';
import { LandingPage } from './components/landing/LandingPage.tsx';
import { LegalModal } from './components/landing/LegalModal.tsx';
import { NotFoundView } from './components/landing/NotFoundView.tsx';
import { ToastStack, type ToastMessage } from './components/ui/Toast.tsx';

type RouteView = 'landing' | 'auth' | 'dashboard' | 'editor' | 'notfound';

const DEFAULT_GUEST_PREFS: EditorPreferences = {
  userId: 'guest',
  unit: 'ft',
  gridSpacing: 20,
  defaultWallThickness: 10,
  snapToGrid: true,
  snapToWalls: true,
  showGrid: true,
  showRulers: true,
  showDimensions: true,
  showAreaLabels: true,
  autosaveSeconds: 10,
  gridStyle: 'lines',
};

function buildGuestProject(template?: PlanTemplate): FullProject {
  const projectId = template ? `guest-${template.id}` : 'guest-blank-studio';
  const now = new Date().toISOString();

  if (template) {
    const pages: FloorPlanPage[] = template.pages.map((p) => ({ ...p, projectId }));
    const layers: Layer[] = template.layers.map((l) => ({ ...l, projectId }));
    const elements: FloorPlanElement[] = template.elements.map((e) => ({
      ...e,
      projectId,
    })) as FloorPlanElement[];

    // Check if user has a localStorage draft for this guest template
    try {
      const saved = localStorage.getItem(`plancraft_draft_${projectId}`);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          pages: FloorPlanPage[];
          layers: Layer[];
          elements: FloorPlanElement[];
        };
        if (parsed.pages?.length && parsed.layers?.length && Array.isArray(parsed.elements)) {
          return {
            project: {
              id: projectId,
              ownerId: 'guest',
              name: template.name,
              description: template.description,
              category: template.category,
              unit: template.unit,
              scale: '1:100',
              gridSpacing: 20,
              defaultWallThickness: 10,
              pageCount: parsed.pages.length,
              elementCount: parsed.elements.length,
              totalAreaPx: computeTotalArea(parsed.elements),
              createdAt: now,
              updatedAt: now,
            },
            pages: parsed.pages,
            layers: parsed.layers,
            elements: parsed.elements,
          };
        }
      }
    } catch {
      // fall through to fresh template
    }

    return {
      project: {
        id: projectId,
        ownerId: 'guest',
        name: template.name,
        description: template.description,
        category: template.category,
        unit: template.unit,
        scale: '1:100',
        gridSpacing: 20,
        defaultWallThickness: 10,
        pageCount: pages.length,
        elementCount: elements.length,
        totalAreaPx: computeTotalArea(elements),
        createdAt: now,
        updatedAt: now,
      },
      pages,
      layers,
      elements,
    };
  }

  const pageId = 'guest-page-1';
  const project: ProjectSummary = {
    id: projectId,
    ownerId: 'guest',
    name: 'Untitled Floor Plan',
    description: 'Draft floor plan saved locally in your browser.',
    category: 'Custom',
    unit: 'ft',
    scale: '1:100',
    gridSpacing: 20,
    defaultWallThickness: 10,
    pageCount: 1,
    elementCount: 0,
    totalAreaPx: 0,
    createdAt: now,
    updatedAt: now,
  };
  const pages: FloorPlanPage[] = [
    {
      id: pageId,
      projectId,
      name: 'Ground Floor',
      order: 0,
      width: 1400,
      height: 920,
      backgroundColor: '#FBF9F5',
      createdAt: now,
    },
  ];
  const layers: Layer[] = [
    { id: 'layer-rooms', projectId, kind: 'rooms', name: 'Rooms', visible: true, locked: false, opacity: 1, order: 0 },
    { id: 'layer-furniture', projectId, kind: 'furniture', name: 'Furniture', visible: true, locked: false, opacity: 1, order: 1 },
    { id: 'layer-walls', projectId, kind: 'walls', name: 'Walls', visible: true, locked: false, opacity: 1, order: 2 },
    { id: 'layer-windows', projectId, kind: 'windows', name: 'Windows', visible: true, locked: false, opacity: 1, order: 3 },
    { id: 'layer-doors', projectId, kind: 'doors', name: 'Doors', visible: true, locked: false, opacity: 1, order: 4 },
    { id: 'layer-annotations', projectId, kind: 'annotations', name: 'Annotations', visible: true, locked: false, opacity: 1, order: 5 },
  ];
  return { project, pages, layers, elements: [] };
}

export default function App() {
  const [view, setView] = useState<RouteView>(() => {
    const path = window.location.pathname;
    if (path !== '/' && path !== '/index.html' && !path.startsWith('/app')) {
      return 'notfound';
    }
    return 'landing';
  });
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [legalKind, setLegalKind] = useState<'privacy' | 'terms' | null>(null);

  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [preferences, setPreferences] = useState<EditorPreferences>(DEFAULT_GUEST_PREFS);
  const [activeProjectData, setActiveProjectData] = useState<FullProject | null>(null);
  const [isGuestEditor, setIsGuestEditor] = useState(false);

  const [loadingDash, setLoadingDash] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshProjects = useCallback(async () => {
    setLoadingDash(true);
    try {
      const [projRes, prefRes] = await Promise.all([api.getProjects(), api.getPreferences()]);
      setProjects(projRes.projects);
      setPreferences(prefRes.preferences);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to load workspace data.');
    } finally {
      setLoadingDash(false);
    }
  }, [notify]);

  useEffect(() => {
    api.getTemplates()
      .then((res) => setTemplates(res.templates))
      .catch(() => {});

    api.me()
      .then((res) => {
        if (res.user) {
          setUser(res.user);
        }
      })
      .catch(() => {});
  }, []);

  const openDashboard = useCallback(async () => {
    if (!user) {
      setAuthMode('login');
      setView('auth');
      return;
    }
    setView('dashboard');
    await refreshProjects();
  }, [user, refreshProjects]);

  const handleAuthSuccess = async (authenticatedUser: UserProfile) => {
    setUser(authenticatedUser);
    setView('dashboard');
    notify('success', `Signed in as ${authenticatedUser.name}.`);
    await refreshProjects();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setProjects([]);
    setActiveProjectData(null);
    setPreferences(DEFAULT_GUEST_PREFS);
    setView('landing');
    notify('info', 'Signed out of PlanCraft.');
  };

  const handleOpenProject = async (projectId: string) => {
    try {
      const data = await api.getProject(projectId);
      setActiveProjectData(data);
      setIsGuestEditor(false);
      setView('editor');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not open project.');
    }
  };

  const handleCreateProject = async (opts: {
    name?: string;
    category?: string;
    unit?: 'ft' | 'm';
    templateId?: string;
  }) => {
    try {
      const created = await api.createProject(opts);
      setActiveProjectData(created);
      setIsGuestEditor(false);
      setView('editor');
      notify('success', `Created ${created.project.name}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not create project.');
    }
  };

  const handleTryGuestTemplate = (template?: PlanTemplate) => {
    if (user && template) {
      handleCreateProject({
        name: template.name,
        category: template.category,
        unit: template.unit,
        templateId: template.id,
      });
      return;
    }
    const guestProj = buildGuestProject(template);
    setActiveProjectData(guestProj);
    setIsGuestEditor(true);
    setView('editor');
  };

  const handleBackHome = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setView('landing');
  };

  return (
    <>
      {view === 'landing' && (
        <LandingPage
          templates={templates}
          isSignedIn={Boolean(user)}
          onOpenAuth={(mode) => {
            setAuthMode(mode);
            setView('auth');
          }}
          onOpenDashboard={openDashboard}
          onTryGuestTemplate={handleTryGuestTemplate}
          onOpenLegal={setLegalKind}
        />
      )}

      {view === 'auth' && (
        <AuthView
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onBackHome={handleBackHome}
          onContinueGuest={() => handleTryGuestTemplate(templates[0])}
        />
      )}

      {view === 'dashboard' && user && (
        <DashboardView
          user={user}
          projects={projects}
          templates={templates}
          preferences={preferences}
          loading={loadingDash}
          onRefreshProjects={refreshProjects}
          onOpenProject={handleOpenProject}
          onCreateProject={handleCreateProject}
          onUserUpdate={setUser}
          onPreferencesUpdate={setPreferences}
          onLogout={handleLogout}
          onBackHome={handleBackHome}
          onNotify={notify}
        />
      )}

      {view === 'editor' && activeProjectData && (
        <EditorView
          initialData={activeProjectData}
          initialPreferences={preferences}
          isGuest={isGuestEditor}
          onBack={() => {
            if (isGuestEditor || !user) {
              setView('landing');
            } else {
              openDashboard();
            }
          }}
          onNotify={notify}
          onPreferencesChange={setPreferences}
        />
      )}

      {view === 'notfound' && <NotFoundView onBackHome={handleBackHome} />}

      <LegalModal kind={legalKind} onClose={() => setLegalKind(null)} />
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}
