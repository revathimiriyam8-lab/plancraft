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
