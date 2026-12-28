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
