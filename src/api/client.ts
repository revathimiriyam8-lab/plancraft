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
