import type {
  BackupEntry,
  EditorPreferences,
  FloorPlanElement,
  FloorPlanPage,
  FullProject,
  Layer,
  PlanTemplate,
  ProjectSummary,
  UserProfile,
} from '../types/plan.ts';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'PlanCraft',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // keep default
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getTemplates: () => request<{ templates: PlanTemplate[] }>('/api/templates'),
  me: () => request<{ user: UserProfile | null }>('/api/auth/me'),
  register: (payload: { name: string; email: string; studioName?: string; password: string }) =>
    request<{ user: UserProfile }>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: UserProfile }>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: { name: string; studioName: string; role: string; currentPassword?: string; newPassword?: string }) =>
    request<{ user: UserProfile }>('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  getPreferences: () => request<{ preferences: EditorPreferences }>('/api/preferences'),
  updatePreferences: (prefs: Partial<EditorPreferences>) =>
    request<{ preferences: EditorPreferences }>('/api/preferences', { method: 'PUT', body: JSON.stringify(prefs) }),

  getProjects: () => request<{ projects: ProjectSummary[] }>('/api/projects'),
  createProject: (payload: { name?: string; category?: string; unit?: 'ft' | 'm'; templateId?: string }) =>
    request<FullProject>('/api/projects', { method: 'POST', body: JSON.stringify(payload) }),
  getProject: (id: string) => request<FullProject>(`/api/projects/${id}`),
  updateProject: (id: string, payload: Partial<ProjectSummary>) =>
    request<{ project: ProjectSummary }>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProject: (id: string) => request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),
  duplicateProject: (id: string) => request<FullProject>(`/api/projects/${id}/duplicate`, { method: 'POST' }),
  importProject: (json: unknown) =>
    request<FullProject>('/api/projects/import', { method: 'POST', body: JSON.stringify(json) }),

  saveProjectState: (
    id: string,
    payload: {
      pages: FloorPlanPage[];
      layers: Layer[];
      elements: FloorPlanElement[];
      name?: string;
      unit?: 'ft' | 'm';
      scale?: string;
      gridSpacing?: number;
      defaultWallThickness?: number;
      createBackup?: boolean;
      reason?: string;
    }
  ) => request<{ project: ProjectSummary; savedAt: string }>(`/api/projects/${id}/state`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),

  getBackups: (id: string) => request<{ backups: BackupEntry[] }>(`/api/projects/${id}/backups`),
  restoreBackup: (id: string, filename: string) =>
    request<FullProject>(`/api/projects/${id}/restore`, { method: 'POST', body: JSON.stringify({ filename }) }),
};
