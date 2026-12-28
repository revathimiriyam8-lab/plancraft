import { Router } from 'express';
import crypto from 'crypto';
import type {
  FloorPlanElement,
  FloorPlanPage,
  Layer,
  ProjectSummary,
  UnitSystem,
} from '../src/types/plan.ts';
import {
  attachUser,
  clearSessionCookie,
  createSession,
  hashPassword,
  requireAuth,
  revokeSession,
  setSessionCookie,
  toPublicUser,
  verifyCsrfForCookieMutation,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  computeTotalAreaPx,
  createProjectBackup,
  deleteProjectBackups,
  getDefaultPreferences,
  getElements,
  getLayers,
  getPages,
  getPreferencesList,
  getProjects,
  getTemplates,
  getUsers,
  listProjectBackups,
  readProjectBackup,
  saveElements,
  saveLayers,
  savePages,
  savePreferencesList,
  saveProjects,
  saveUsers,
} from './storage.ts';

const router = Router();

const ALLOWED_ELEMENT_TYPES = new Set([
  'wall',
  'room',
  'door',
  'window',
  'furniture',
  'dimension',
  'label',
]);

const ALLOWED_CATEGORIES = new Set([
  'Residential',
  'Apartment',
  'Studio',
  'Office',
  'Commercial',
  'Custom',
]);

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function cloneFromTemplate(ownerId: string, templateId: string, customName?: string) {
  const templates = getTemplates();
  const tpl = templates.find((t) => t.id === templateId);
  if (!tpl) return null;

  const projectId = makeId('proj');
  const now = new Date().toISOString();

  const pageIdMap = new Map<string, string>();
  const pages: FloorPlanPage[] = tpl.pages.map((p, idx) => {
    const newId = makeId('page');
    pageIdMap.set(p.id, newId);
    return {
      ...p,
      id: newId,
      projectId,
      order: idx,
      createdAt: now,
    };
  });

  const layerIdMap = new Map<string, string>();
  const layers: Layer[] = tpl.layers.map((l) => {
    const newId = makeId('layer');
    layerIdMap.set(l.id, newId);
    return {
      ...l,
      id: newId,
      projectId,
    };
  });

  const elements: FloorPlanElement[] = tpl.elements.map((el) => ({
    ...el,
    id: makeId('el'),
    projectId,
    pageId: pageIdMap.get(el.pageId) ?? pages[0].id,
    layerId: layerIdMap.get(el.layerId) ?? layers[0].id,
  })) as FloorPlanElement[];

  const project: ProjectSummary = {
    id: projectId,
    ownerId,
    name: customName ? customName.slice(0, 80) : tpl.name,
    description: tpl.description,
    category: tpl.category,
    unit: tpl.unit,
    scale: '1:100',
    gridSpacing: 20,
    defaultWallThickness: 10,
    pageCount: pages.length,
    elementCount: elements.length,
    totalAreaPx: computeTotalAreaPx(elements),
    createdAt: now,
    updatedAt: now,
  };

  return { project, pages, layers, elements };
}

function createBlankProject(ownerId: string, name: string, category: ProjectSummary['category'], unit: UnitSystem) {
  const projectId = makeId('proj');
  const now = new Date().toISOString();
  const pageId = makeId('page');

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
    { id: makeId('layer'), projectId, kind: 'rooms', name: 'Rooms', visible: true, locked: false, opacity: 1, order: 0 },
    { id: makeId('layer'), projectId, kind: 'furniture', name: 'Furniture', visible: true, locked: false, opacity: 1, order: 1 },
    { id: makeId('layer'), projectId, kind: 'walls', name: 'Walls', visible: true, locked: false, opacity: 1, order: 2 },
    { id: makeId('layer'), projectId, kind: 'windows', name: 'Windows', visible: true, locked: false, opacity: 1, order: 3 },
    { id: makeId('layer'), projectId, kind: 'doors', name: 'Doors', visible: true, locked: false, opacity: 1, order: 4 },
    { id: makeId('layer'), projectId, kind: 'annotations', name: 'Annotations', visible: true, locked: false, opacity: 1, order: 5 },
  ];

  const project: ProjectSummary = {
    id: projectId,
    ownerId,
    name: name.slice(0, 80),
    description: 'Custom architectural layout.',
    category,
    unit,
    scale: '1:100',
    gridSpacing: 20,
    defaultWallThickness: 10,
    pageCount: 1,
    elementCount: 0,
    totalAreaPx: 0,
    createdAt: now,
    updatedAt: now,
  };

  return { project, pages, layers, elements: [] as FloorPlanElement[] };
}

function sanitizeElements(
  rawElements: unknown,
  projectId: string,
  validPageIds: Set<string>,
  validLayerIds: Set<string>,
  fallbackPageId: string,
  fallbackLayerId: string
): FloorPlanElement[] {
  if (!Array.isArray(rawElements)) return [];
  const cleaned: FloorPlanElement[] = [];

  for (const item of rawElements.slice(0, 2000)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const type = obj.type;
    if (typeof type !== 'string' || !ALLOWED_ELEMENT_TYPES.has(type)) continue;

    const id = typeof obj.id === 'string' && obj.id.length <= 64 ? obj.id : makeId('el');
    const pageId = typeof obj.pageId === 'string' && validPageIds.has(obj.pageId) ? obj.pageId : fallbackPageId;
    const layerId = typeof obj.layerId === 'string' && validLayerIds.has(obj.layerId) ? obj.layerId : fallbackLayerId;

    cleaned.push({
      ...obj,
      id,
      projectId,
      pageId,
      layerId,
    } as FloorPlanElement);
  }
  return cleaned;
}

router.use(attachUser);
router.use(verifyCsrfForCookieMutation);

// Public templates
router.get('/templates', (_req, res) => {
  res.json({ templates: getTemplates() });
});

// Auth endpoints
router.get('/auth/me', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    return res.json({ user: null });
  }
  res.json({ user: toPublicUser(req.user) });
});

router.post('/auth/register', async (req, res) => {
  const name = clampString(req.body?.name, 80);
  const email = clampString(req.body?.email, 120).toLowerCase();
  const studioName = clampString(req.body?.studioName, 80);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (name.length < 2) {
    return res.status(400).json({ error: 'Enter your full name to create an account.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const users = getUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const user = {
    id: makeId('usr'),
    name,
    email,
    studioName: studioName || `${name.split(' ')[0]} Studio`,
    role: 'Architect',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  await saveUsers(users);

  // Create default preferences
  const prefs = getPreferencesList();
  prefs.push(getDefaultPreferences(user.id));
  await savePreferencesList(prefs);

  // Seed two real editable starter projects cloned from templates
  const starter1 = cloneFromTemplate(user.id, 'tpl-two-bed-residence', 'Cedar Courtyard Residence');
  const starter2 = cloneFromTemplate(user.id, 'tpl-design-office', 'Harbor Street Studio');
  if (starter1 && starter2) {
    const projects = getProjects();
    const pages = getPages();
    const layers = getLayers();
    const elements = getElements();
    projects.push(starter1.project, starter2.project);
    pages.push(...starter1.pages, ...starter2.pages);
    layers.push(...starter1.layers, ...starter2.layers);
    elements.push(...starter1.elements, ...starter2.elements);
    await Promise.all([
      saveProjects(projects),
      savePages(pages),
      saveLayers(layers),
      saveElements(elements),
    ]);
  }

  const token = await createSession(user.id);
  setSessionCookie(res, token, req);
  res.status(201).json({ user: toPublicUser(user) });
});

router.post('/auth/login', async (req, res) => {
  const email = clampString(req.body?.email, 120).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Enter both your email address and password.' });
  }

  const user = getUsers().find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Email or password did not match.' });
  }

  const token = await createSession(user.id);
  setSessionCookie(res, token, req);
  res.json({ user: toPublicUser(user) });
});

router.post('/auth/logout', async (req: AuthenticatedRequest, res) => {
  if (req.sessionTokenHash) {
    await revokeSession(req.sessionTokenHash);
  }
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

router.put('/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return res.status(404).json({ error: 'Account not found.' });

  const name = clampString(req.body?.name, 80, users[idx].name);
  const studioName = clampString(req.body?.studioName, 80, users[idx].studioName);
  const role = clampString(req.body?.role, 50, users[idx].role);

  if (name.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  if (req.body?.newPassword) {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!verifyPassword(currentPassword, users[idx].passwordHash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    users[idx].passwordHash = hashPassword(newPassword);
  }

  users[idx].name = name;
  users[idx].studioName = studioName;
  users[idx].role = role;
  await saveUsers(users);
  res.json({ user: toPublicUser(users[idx]) });
});

// Preferences
router.get('/preferences', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const found = getPreferencesList().find((p) => p.userId === userId);
  res.json({ preferences: found ?? getDefaultPreferences(userId) });
});

router.put('/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const list = getPreferencesList();
  const idx = list.findIndex((p) => p.userId === userId);
  const base = idx >= 0 ? list[idx] : getDefaultPreferences(userId);
  const body = req.body ?? {};

  const updated = {
    ...base,
    userId,
    unit: body.unit === 'm' ? 'm' as UnitSystem : 'ft' as UnitSystem,
    gridSpacing: Math.max(5, Math.min(100, Number(body.gridSpacing) || base.gridSpacing)),
    defaultWallThickness: Math.max(4, Math.min(36, Number(body.defaultWallThickness) || base.defaultWallThickness)),
    snapToGrid: typeof body.snapToGrid === 'boolean' ? body.snapToGrid : base.snapToGrid,
    snapToWalls: typeof body.snapToWalls === 'boolean' ? body.snapToWalls : base.snapToWalls,
    showGrid: typeof body.showGrid === 'boolean' ? body.showGrid : base.showGrid,
    showRulers: typeof body.showRulers === 'boolean' ? body.showRulers : base.showRulers,
    showDimensions: typeof body.showDimensions === 'boolean' ? body.showDimensions : base.showDimensions,
    showAreaLabels: typeof body.showAreaLabels === 'boolean' ? body.showAreaLabels : base.showAreaLabels,
    autosaveSeconds: Math.max(3, Math.min(120, Number(body.autosaveSeconds) || base.autosaveSeconds)),
    gridStyle: body.gridStyle === 'dots' ? 'dots' as const : 'lines' as const,
  };

  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.push(updated);
  }
  await savePreferencesList(list);
  res.json({ preferences: updated });
});

// Projects CRUD
router.get('/projects', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const allElements = getElements();
  const allPages = getPages();

  const mine = getProjects()
    .filter((p) => p.ownerId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map((p) => {
      const firstPage = allPages.find((pg) => pg.projectId === p.id);
      const previewElements = firstPage
        ? allElements.filter((el) => el.projectId === p.id && el.pageId === firstPage.id)
        : [];
      return {
        ...p,
        previewElements,
      };
    });

  res.json({ projects: mine });
});

router.post('/projects', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const name = clampString(req.body?.name, 80);
  const templateId = clampString(req.body?.templateId, 80);
  const rawCategory = clampString(req.body?.category, 32, 'Residential');
  const category = (ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'Custom') as ProjectSummary['category'];
  const unit: UnitSystem = req.body?.unit === 'm' ? 'm' : 'ft';

  let created;
  if (templateId) {
    created = cloneFromTemplate(userId, templateId, name || undefined);
    if (!created) {
      return res.status(404).json({ error: 'Selected template was not found.' });
    }
  } else {
    created = createBlankProject(userId, name || 'Untitled Floor Plan', category, unit);
  }

  const projects = getProjects();
  const pages = getPages();
  const layers = getLayers();
  const elements = getElements();

  projects.push(created.project);
  pages.push(...created.pages);
  layers.push(...created.layers);
  elements.push(...created.elements);

  await Promise.all([
    saveProjects(projects),
    savePages(pages),
    saveLayers(layers),
    saveElements(elements),
  ]);

  res.status(201).json(created);
});

router.post('/projects/import', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Upload a valid PlanCraft JSON export file.' });
  }

  const srcProject = (payload.project ?? payload) as Record<string, unknown>;
  const name = clampString(srcProject.name, 80, 'Imported Floor Plan');
  const rawCategory = clampString(srcProject.category, 32, 'Custom');
  const category = (ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'Custom') as ProjectSummary['category'];
  const unit: UnitSystem = srcProject.unit === 'm' ? 'm' : 'ft';
  const now = new Date().toISOString();
  const projectId = makeId('proj');

  const rawPages = Array.isArray(payload.pages) && payload.pages.length > 0 ? payload.pages : [
    { id: 'default-page', name: 'Ground Floor', order: 0, width: 1400, height: 920, backgroundColor: '#FBF9F5' },
  ];

  const pageIdMap = new Map<string, string>();
  const pages: FloorPlanPage[] = rawPages.slice(0, 20).map((p: Record<string, unknown>, idx: number) => {
    const newId = makeId('page');
    if (typeof p.id === 'string') pageIdMap.set(p.id, newId);
    return {
      id: newId,
      projectId,
      name: clampString(p.name, 50, `Floor ${idx + 1}`),
      order: idx,
      width: Math.max(600, Math.min(4000, Number(p.width) || 1400)),
      height: Math.max(400, Math.min(3000, Number(p.height) || 920)),
      backgroundColor: '#FBF9F5',
      createdAt: now,
    };
  });

  const rawLayers = Array.isArray(payload.layers) && payload.layers.length > 0 ? payload.layers : [
    { id: 'l-rooms', kind: 'rooms', name: 'Rooms', visible: true, locked: false, opacity: 1, order: 0 },
    { id: 'l-furniture', kind: 'furniture', name: 'Furniture', visible: true, locked: false, opacity: 1, order: 1 },
    { id: 'l-walls', kind: 'walls', name: 'Walls', visible: true, locked: false, opacity: 1, order: 2 },
    { id: 'l-windows', kind: 'windows', name: 'Windows', visible: true, locked: false, opacity: 1, order: 3 },
    { id: 'l-doors', kind: 'doors', name: 'Doors', visible: true, locked: false, opacity: 1, order: 4 },
    { id: 'l-annotations', kind: 'annotations', name: 'Annotations', visible: true, locked: false, opacity: 1, order: 5 },
  ];

  const layerIdMap = new Map<string, string>();
  const layers: Layer[] = rawLayers.slice(0, 20).map((l: Record<string, unknown>, idx: number) => {
    const newId = makeId('layer');
    if (typeof l.id === 'string') layerIdMap.set(l.id, newId);
    return {
      id: newId,
      projectId,
      kind: (['rooms', 'walls', 'doors', 'windows', 'furniture', 'annotations'].includes(String(l.kind))
        ? String(l.kind)
        : 'annotations') as Layer['kind'],
      name: clampString(l.name, 40, 'Layer'),
      visible: l.visible !== false,
      locked: l.locked === true,
      opacity: typeof l.opacity === 'number' ? Math.max(0.1, Math.min(1, l.opacity)) : 1,
      order: idx,
    };
  });

  const remappedRaw = Array.isArray(payload.elements)
    ? payload.elements.map((el: Record<string, unknown>) => ({
        ...el,
        id: makeId('el'),
        pageId: pageIdMap.get(String(el.pageId)) ?? pages[0].id,
        layerId: layerIdMap.get(String(el.layerId)) ?? layers[0].id,
      }))
    : [];

  const elements = sanitizeElements(
    remappedRaw,
    projectId,
    new Set(pages.map((p) => p.id)),
    new Set(layers.map((l) => l.id)),
    pages[0].id,
    layers[0].id
  );

  const project: ProjectSummary = {
    id: projectId,
    ownerId: userId,
    name,
    description: clampString(srcProject.description, 240, 'Imported floor plan project.'),
    category,
    unit,
    scale: clampString(srcProject.scale, 16, '1:100'),
    gridSpacing: Math.max(5, Math.min(100, Number(srcProject.gridSpacing) || 20)),
    defaultWallThickness: Math.max(4, Math.min(36, Number(srcProject.defaultWallThickness) || 10)),
    pageCount: pages.length,
    elementCount: elements.length,
    totalAreaPx: computeTotalAreaPx(elements),
    createdAt: now,
    updatedAt: now,
  };

  await Promise.all([
    saveProjects([...getProjects(), project]),
    savePages([...getPages(), ...pages]),
    saveLayers([...getLayers(), ...layers]),
    saveElements([...getElements(), ...elements]),
  ]);

  res.status(201).json({ project, pages, layers, elements });
});

router.get('/projects/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const project = getProjects().find((p) => p.id === projectId && p.ownerId === userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const pages = getPages()
    .filter((pg) => pg.projectId === projectId)
    .sort((a, b) => a.order - b.order);
  const layers = getLayers()
    .filter((l) => l.projectId === projectId)
    .sort((a, b) => a.order - b.order);
  const elements = getElements().filter((el) => el.projectId === projectId);

  res.json({ project, pages, layers, elements });
});

router.put('/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const projects = getProjects();
  const idx = projects.findIndex((p) => p.id === projectId && p.ownerId === userId);
  if (idx === -1) return res.status(404).json({ error: 'Project not found.' });

  const body = req.body ?? {};
  const existing = projects[idx];
  const rawCategory = clampString(body.category, 32, existing.category);
  const updated: ProjectSummary = {
    ...existing,
    name: clampString(body.name, 80, existing.name) || existing.name,
    description: clampString(body.description, 240, existing.description),
    category: (ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : existing.category) as ProjectSummary['category'],
    unit: body.unit === 'm' ? 'm' : body.unit === 'ft' ? 'ft' : existing.unit,
    scale: clampString(body.scale, 16, existing.scale),
    gridSpacing: typeof body.gridSpacing === 'number' ? Math.max(5, Math.min(100, body.gridSpacing)) : existing.gridSpacing,
    defaultWallThickness:
      typeof body.defaultWallThickness === 'number'
        ? Math.max(4, Math.min(36, body.defaultWallThickness))
        : existing.defaultWallThickness,
    updatedAt: new Date().toISOString(),
  };

  projects[idx] = updated;
  await saveProjects(projects);
  res.json({ project: updated });
});

router.delete('/projects/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const projects = getProjects();
  const target = projects.find((p) => p.id === projectId && p.ownerId === userId);
  if (!target) return res.status(404).json({ error: 'Project not found.' });

  // Archive backup before deletion
  createProjectBackup(projectId, 'Pre-delete archive', {
    project: target,
    pages: getPages().filter((p) => p.projectId === projectId),
    layers: getLayers().filter((l) => l.projectId === projectId),
    elements: getElements().filter((e) => e.projectId === projectId),
  });

  await Promise.all([
    saveProjects(projects.filter((p) => p.id !== projectId)),
    savePages(getPages().filter((p) => p.projectId !== projectId)),
    saveLayers(getLayers().filter((l) => l.projectId !== projectId)),
    saveElements(getElements().filter((e) => e.projectId !== projectId)),
  ]);
  deleteProjectBackups(projectId);

  res.json({ ok: true });
});

router.post('/projects/:id/duplicate', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const sourceId = req.params.id;
  const source = getProjects().find((p) => p.id === sourceId && p.ownerId === userId);
  if (!source) return res.status(404).json({ error: 'Project not found.' });

  const newProjectId = makeId('proj');
  const now = new Date().toISOString();

  const srcPages = getPages().filter((p) => p.projectId === sourceId);
  const srcLayers = getLayers().filter((l) => l.projectId === sourceId);
  const srcElements = getElements().filter((e) => e.projectId === sourceId);

  const pageIdMap = new Map<string, string>();
  const newPages = srcPages.map((p) => {
    const id = makeId('page');
    pageIdMap.set(p.id, id);
    return { ...p, id, projectId: newProjectId, createdAt: now };
  });

  const layerIdMap = new Map<string, string>();
  const newLayers = srcLayers.map((l) => {
    const id = makeId('layer');
    layerIdMap.set(l.id, id);
    return { ...l, id, projectId: newProjectId };
  });

  const newElements = srcElements.map((el) => ({
    ...el,
    id: makeId('el'),
    projectId: newProjectId,
    pageId: pageIdMap.get(el.pageId) ?? newPages[0]?.id ?? '',
    layerId: layerIdMap.get(el.layerId) ?? newLayers[0]?.id ?? '',
  })) as FloorPlanElement[];

  const duplicated: ProjectSummary = {
    ...source,
    id: newProjectId,
    name: `${source.name} Copy`.slice(0, 80),
    createdAt: now,
    updatedAt: now,
  };

  await Promise.all([
    saveProjects([...getProjects(), duplicated]),
    savePages([...getPages(), ...newPages]),
    saveLayers([...getLayers(), ...newLayers]),
    saveElements([...getElements(), ...newElements]),
  ]);

  res.status(201).json({ project: duplicated, pages: newPages, layers: newLayers, elements: newElements });
});

router.put('/projects/:id/state', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const projects = getProjects();
  const idx = projects.findIndex((p) => p.id === projectId && p.ownerId === userId);
  if (idx === -1) return res.status(404).json({ error: 'Project not found.' });

  const project = projects[idx];
  const allPages = getPages();
  const allLayers = getLayers();
  const allElements = getElements();

  const existingPages = allPages.filter((p) => p.projectId === projectId);
  const existingLayers = allLayers.filter((l) => l.projectId === projectId);
  const existingElements = allElements.filter((e) => e.projectId === projectId);

  const nextPages: FloorPlanPage[] = Array.isArray(req.body?.pages) && req.body.pages.length > 0
    ? req.body.pages.slice(0, 20).map((p: Record<string, unknown>, i: number) => ({
        id: typeof p.id === 'string' && p.id.length <= 64 ? p.id : makeId('page'),
        projectId,
        name: clampString(p.name, 50, `Floor ${i + 1}`),
        order: i,
        width: Math.max(600, Math.min(4000, Number(p.width) || 1400)),
        height: Math.max(400, Math.min(3000, Number(p.height) || 920)),
        backgroundColor: typeof p.backgroundColor === 'string' ? p.backgroundColor : '#FBF9F5',
        createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      }))
    : existingPages;

  const nextLayers: Layer[] = Array.isArray(req.body?.layers) && req.body.layers.length > 0
    ? req.body.layers.slice(0, 20).map((l: Record<string, unknown>, i: number) => ({
        id: typeof l.id === 'string' && l.id.length <= 64 ? l.id : makeId('layer'),
        projectId,
        kind: (['rooms', 'walls', 'doors', 'windows', 'furniture', 'annotations'].includes(String(l.kind))
          ? String(l.kind)
          : 'annotations') as Layer['kind'],
        name: clampString(l.name, 40, 'Layer'),
        visible: l.visible !== false,
        locked: l.locked === true,
        opacity: typeof l.opacity === 'number' ? Math.max(0.1, Math.min(1, l.opacity)) : 1,
        order: i,
      }))
    : existingLayers;

  const validPageIds = new Set(nextPages.map((p) => p.id));
  const validLayerIds = new Set(nextLayers.map((l) => l.id));
  const nextElements = Array.isArray(req.body?.elements)
    ? sanitizeElements(
        req.body.elements,
        projectId,
        validPageIds,
        validLayerIds,
        nextPages[0].id,
        nextLayers[0].id
      )
    : existingElements;

  if (req.body?.createBackup) {
    createProjectBackup(projectId, clampString(req.body?.reason, 48, 'Manual save'), {
      project,
      pages: existingPages,
      layers: existingLayers,
      elements: existingElements,
    });
  }

  const now = new Date().toISOString();
  const updatedProject: ProjectSummary = {
    ...project,
    name: req.body?.name ? clampString(req.body.name, 80, project.name) : project.name,
    unit: req.body?.unit === 'm' ? 'm' : req.body?.unit === 'ft' ? 'ft' : project.unit,
    scale: req.body?.scale ? clampString(req.body.scale, 16, project.scale) : project.scale,
    gridSpacing: typeof req.body?.gridSpacing === 'number' ? Math.max(5, Math.min(100, req.body.gridSpacing)) : project.gridSpacing,
    defaultWallThickness:
      typeof req.body?.defaultWallThickness === 'number'
        ? Math.max(4, Math.min(36, req.body.defaultWallThickness))
        : project.defaultWallThickness,
    pageCount: nextPages.length,
    elementCount: nextElements.length,
    totalAreaPx: computeTotalAreaPx(nextElements),
    updatedAt: now,
  };

  projects[idx] = updatedProject;
  await Promise.all([
    saveProjects(projects),
    savePages([...allPages.filter((p) => p.projectId !== projectId), ...nextPages]),
    saveLayers([...allLayers.filter((l) => l.projectId !== projectId), ...nextLayers]),
    saveElements([...allElements.filter((e) => e.projectId !== projectId), ...nextElements]),
  ]);

  res.json({ project: updatedProject, savedAt: now });
});

router.get('/projects/:id/backups', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const project = getProjects().find((p) => p.id === projectId && p.ownerId === userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  res.json({ backups: listProjectBackups(projectId) });
});

router.post('/projects/:id/restore', requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const filename = clampString(req.body?.filename, 140);
  const projects = getProjects();
  const idx = projects.findIndex((p) => p.id === projectId && p.ownerId === userId);
  if (idx === -1) return res.status(404).json({ error: 'Project not found.' });

  const backup = readProjectBackup(projectId, filename);
  if (!backup) return res.status(404).json({ error: 'Backup snapshot not found.' });

  const { pages, layers, elements } = backup.snapshot;
  const now = new Date().toISOString();
  const updatedProject: ProjectSummary = {
    ...projects[idx],
    pageCount: pages.length,
    elementCount: elements.length,
    totalAreaPx: computeTotalAreaPx(elements),
    updatedAt: now,
  };
  projects[idx] = updatedProject;

  await Promise.all([
    saveProjects(projects),
    savePages([...getPages().filter((p) => p.projectId !== projectId), ...pages]),
    saveLayers([...getLayers().filter((l) => l.projectId !== projectId), ...layers]),
    saveElements([...getElements().filter((e) => e.projectId !== projectId), ...elements]),
  ]);

  res.json({ project: updatedProject, pages, layers, elements });
});

router.get('/projects/:id/export', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const projectId = req.params.id;
  const project = getProjects().find((p) => p.id === projectId && p.ownerId === userId);
  if (!project) return res.status(404).json({ error: 'Project not found.' });

  const pages = getPages().filter((p) => p.projectId === projectId);
  const layers = getLayers().filter((l) => l.projectId === projectId);
  const elements = getElements().filter((e) => e.projectId === projectId);

  res.setHeader('Content-Type', 'application/json');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.plancraft.json"`
  );
  res.send(JSON.stringify({ app: 'PlanCraft', version: '1.0', project, pages, layers, elements }, null, 2));
});

export default router;
