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
