import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  BackupEntry,
  EditorPreferences,
  FloorPlanElement,
  FloorPlanPage,
  Layer,
  PlanTemplate,
  ProjectSummary,
} from '../src/types/plan.ts';
import { STARTER_TEMPLATES } from './templates.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  studioName: string;
  role: string;
  passwordHash: string;
  createdAt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

const FILES = {
  users: path.join(DATA_DIR, 'users.json'),
  sessions: path.join(DATA_DIR, 'sessions.json'),
  projects: path.join(DATA_DIR, 'projects.json'),
  pages: path.join(DATA_DIR, 'pages.json'),
  layers: path.join(DATA_DIR, 'layers.json'),
  elements: path.join(DATA_DIR, 'elements.json'),
  templates: path.join(DATA_DIR, 'templates.json'),
  preferences: path.join(DATA_DIR, 'preferences.json'),
} as const;

type FileKey = keyof typeof FILES;

const writeQueues = new Map<string, Promise<unknown>>();

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function initStorage() {
  ensureDir(DATA_DIR);
  ensureDir(BACKUPS_DIR);

  const defaults: Record<FileKey, unknown> = {
    users: [],
    sessions: [],
    projects: [],
    pages: [],
    layers: [],
    elements: [],
    templates: STARTER_TEMPLATES,
    preferences: [],
  };

  (Object.keys(FILES) as FileKey[]).forEach((key) => {
    const filePath = FILES[key];
    if (!fs.existsSync(filePath)) {
      atomicWriteSync(filePath, defaults[key]);
    }
  });

  // Keep starter templates fresh if empty or missing new template entries
  const existingTemplates = readJsonSync<PlanTemplate[]>(FILES.templates, []);
  if (existingTemplates.length < STARTER_TEMPLATES.length) {
    atomicWriteSync(FILES.templates, STARTER_TEMPLATES);
  }
}

function atomicWriteSync(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath));
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Storage write outside data directory is forbidden.');
  }
  const tmpName = `.${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const tmpPath = path.join(path.dirname(filePath), tmpName);
  const serialized = JSON.stringify(data, null, 2);
  fs.writeFileSync(tmpPath, serialized, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function readJsonSync<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    // Attempt recovery from corrupt JSON by saving aside and returning fallback
    try {
      const corruptPath = `${filePath}.corrupt-${Date.now()}`;
      if (fs.existsSync(filePath)) {
        fs.copyFileSync(filePath, corruptPath);
      }
    } catch {
      // ignore secondary recovery error
    }
    return fallback;
  }
}

function withLock<T>(key: string, fn: () => T): Promise<T> {
  const prev = writeQueues.get(key) ?? Promise.resolve();
  const next = prev.then(() => fn(), () => fn());
  writeQueues.set(key, next);
  return next;
}

export function getUsers(): StoredUser[] {
  return readJsonSync<StoredUser[]>(FILES.users, []);
}

export function saveUsers(users: StoredUser[]): Promise<void> {
  return withLock('users', () => {
    atomicWriteSync(FILES.users, users);
  });
}

export function getSessions(): StoredSession[] {
  return readJsonSync<StoredSession[]>(FILES.sessions, []);
}

export function saveSessions(sessions: StoredSession[]): Promise<void> {
  return withLock('sessions', () => {
    atomicWriteSync(FILES.sessions, sessions);
  });
}

export function getProjects(): ProjectSummary[] {
  return readJsonSync<ProjectSummary[]>(FILES.projects, []);
}

export function saveProjects(projects: ProjectSummary[]): Promise<void> {
  return withLock('projects', () => {
    atomicWriteSync(FILES.projects, projects);
  });
}

export function getPages(): FloorPlanPage[] {
  return readJsonSync<FloorPlanPage[]>(FILES.pages, []);
}

export function savePages(pages: FloorPlanPage[]): Promise<void> {
  return withLock('pages', () => {
    atomicWriteSync(FILES.pages, pages);
  });
}

export function getLayers(): Layer[] {
  return readJsonSync<Layer[]>(FILES.layers, []);
}

export function saveLayers(layers: Layer[]): Promise<void> {
  return withLock('layers', () => {
    atomicWriteSync(FILES.layers, layers);
  });
}

export function getElements(): FloorPlanElement[] {
  return readJsonSync<FloorPlanElement[]>(FILES.elements, []);
}

export function saveElements(elements: FloorPlanElement[]): Promise<void> {
  return withLock('elements', () => {
    atomicWriteSync(FILES.elements, elements);
  });
}

export function getTemplates(): PlanTemplate[] {
  return readJsonSync<PlanTemplate[]>(FILES.templates, STARTER_TEMPLATES);
}

export function getPreferencesList(): EditorPreferences[] {
  return readJsonSync<EditorPreferences[]>(FILES.preferences, []);
}

export function savePreferencesList(prefs: EditorPreferences[]): Promise<void> {
  return withLock('preferences', () => {
    atomicWriteSync(FILES.preferences, prefs);
  });
}

export function getDefaultPreferences(userId: string): EditorPreferences {
  return {
    userId,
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
}

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function createProjectBackup(
  projectId: string,
  reason: string,
  snapshot: {
    project: ProjectSummary;
    pages: FloorPlanPage[];
    layers: Layer[];
    elements: FloorPlanElement[];
  }
): BackupEntry {
  ensureDir(BACKUPS_DIR);
  const safeId = sanitizeId(projectId);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${safeId}_${stamp}.json`;
  const target = path.resolve(BACKUPS_DIR, filename);
  if (!target.startsWith(BACKUPS_DIR + path.sep)) {
    throw new Error('Invalid backup target path.');
  }

  const payload = {
    projectId: safeId,
    createdAt: new Date().toISOString(),
    reason,
    elementCount: snapshot.elements.length,
    snapshot,
  };
  atomicWriteSync(target, payload);

  // Retain at most 12 recent backups per project
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.startsWith(`${safeId}_`) && f.endsWith('.json'))
    .sort()
    .reverse();

  for (const old of files.slice(12)) {
    const oldPath = path.resolve(BACKUPS_DIR, old);
    if (oldPath.startsWith(BACKUPS_DIR + path.sep)) {
      fs.unlinkSync(oldPath);
    }
  }

  return {
    filename,
    projectId: safeId,
    createdAt: payload.createdAt,
    elementCount: payload.elementCount,
    reason,
  };
}

export function listProjectBackups(projectId: string): BackupEntry[] {
  ensureDir(BACKUPS_DIR);
  const safeId = sanitizeId(projectId);
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.startsWith(`${safeId}_`) && f.endsWith('.json'))
    .sort()
    .reverse();

  const entries: BackupEntry[] = [];
  for (const filename of files) {
    const fullPath = path.resolve(BACKUPS_DIR, filename);
    if (!fullPath.startsWith(BACKUPS_DIR + path.sep)) continue;
    const data = readJsonSync<{
      projectId: string;
      createdAt: string;
      elementCount: number;
      reason: string;
    } | null>(fullPath, null);
    if (data) {
      entries.push({
        filename,
        projectId: data.projectId,
        createdAt: data.createdAt,
        elementCount: data.elementCount ?? 0,
        reason: data.reason ?? 'Snapshot',
      });
    }
  }
  return entries;
}

export function readProjectBackup(projectId: string, filename: string) {
  const safeId = sanitizeId(projectId);
  const baseName = path.basename(filename);
  if (!baseName.startsWith(`${safeId}_`) || !baseName.endsWith('.json')) {
    return null;
  }
  const fullPath = path.resolve(BACKUPS_DIR, baseName);
  if (!fullPath.startsWith(BACKUPS_DIR + path.sep)) {
    return null;
  }
  return readJsonSync<{
    projectId: string;
    createdAt: string;
    reason: string;
    snapshot: {
      project: ProjectSummary;
      pages: FloorPlanPage[];
      layers: Layer[];
      elements: FloorPlanElement[];
    };
  } | null>(fullPath, null);
}

export function deleteProjectBackups(projectId: string) {
  ensureDir(BACKUPS_DIR);
  const safeId = sanitizeId(projectId);
  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.startsWith(`${safeId}_`) && f.endsWith('.json'));
  for (const f of files) {
    const fullPath = path.resolve(BACKUPS_DIR, f);
    if (fullPath.startsWith(BACKUPS_DIR + path.sep)) {
      fs.unlinkSync(fullPath);
    }
  }
}

export function computeTotalAreaPx(elements: FloorPlanElement[]): number {
  return elements.reduce((sum, el) => {
    if (el.type === 'room') {
      return sum + Math.abs(el.width * el.height);
    }
    return sum;
  }, 0);
}
