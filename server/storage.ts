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

