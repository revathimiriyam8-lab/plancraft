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
