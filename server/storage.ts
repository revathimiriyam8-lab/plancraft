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
