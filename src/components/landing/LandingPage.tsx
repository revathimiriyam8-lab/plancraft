import { useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  Export,
  FrameCorners,
  GridFour,
  Ruler,
  Stack,
  X,
} from '@phosphor-icons/react';
import type { PlanTemplate } from '../../types/plan.ts';
import { BrandMark } from '../ui/BrandMark.tsx';
import { PlanThumbnail } from '../ui/PlanThumbnail.tsx';
import { RevealBlock } from '../ui/RevealBlock.tsx';
import { TaglineReveal } from './TaglineReveal.tsx';

interface LandingPageProps {
  templates: PlanTemplate[];
  isSignedIn: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  onTryGuestTemplate: (template?: PlanTemplate) => void;
  onOpenLegal: (kind: 'privacy' | 'terms') => void;
}

const BENEFITS = [
  {
    icon: FrameCorners,
    title: 'Precision wall and room drafting',
    detail: 'Draw connected wall runs, snap perpendicular angles, adjust thickness, and calculate floor area automatically in feet or meters.',
    span: 'md:col-span-2',
  },
  {
    icon: Stack,
    title: 'Independent layer control',
    detail: 'Hide, lock, or adjust opacity for walls, rooms, doors, windows, furniture, and dimensions without disturbing other geometry.',
    span: 'md:col-span-1',
  },
  {
    icon: Ruler,
    title: 'Live measurement tools',
    detail: 'Display rulers, snapping grids, and extension dimension lines that always stay linked to editable coordinates.',
    span: 'md:col-span-1',
  },
  {
    icon: Export,
    title: 'Vector and print exports',
    detail: 'Download clean SVG drawings, crisp PNG sheets, PDF documents with title blocks, or portable JSON project files.',
    span: 'md:col-span-2',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Start from a scale grid or template',
    detail: 'Choose an empty drafting sheet or begin with a residential home, corner studio, apartment loft, office suite, or retail gallery layout.',
  },
  {
    num: '02',
    title: 'Draft structure and furnish rooms',
    detail: 'Sketch exterior and interior walls, snap doors and windows directly onto segments, define room finishes, and place furniture from the catalog.',
  },
  {
    num: '03',
    title: 'Measure, save, and export sheets',
    detail: 'Verify exact distances with dimension lines, organize layers, keep version snapshots on disk, and download SVG, PNG, or PDF plans.',
  },
];

const FAQS = [
  {
    q: 'Do I need external CAD software or plugins to run PlanCraft?',
    a: 'No. Every drawing, snapping, measurement, layer, and export tool runs directly inside your browser using crisp vector SVG geometry.',
  },
  {
    q: 'How are my floor plans saved?',
    a: 'Signed in accounts save editable geometry, pages, layers, and preferences as structured local JSON files with automatic backups and browser recovery drafts.',
  },
  {
    q: 'Can I switch between imperial feet and metric meters?',
    a: 'Yes. Toggle feet and inches or meters at any time from the editor toolbar, project inspector, or settings menu. All labels and areas update immediately.',
  },
  {
    q: 'How do doors and windows align with walls?',
    a: 'When you move or place a door or window near a wall segment, PlanCraft projects it onto the centerline and matches the wall rotation automatically.',
  },
  {
    q: 'Are exports flat images or true vector drawings?',
    a: 'SVG exports preserve clean editable vector geometry and optional title blocks. You can also export high resolution PNG images, PDF sheets, and JSON project files.',
  },
  {
    q: 'Can I test the editor before creating an account?',
    a: 'Yes. Open any starter template directly in the studio to draw, measure, furnish, and export locally. Create an account when you want multi project storage and backups.',
  },
  {
    q: 'Does PlanCraft work on tablet and smaller screens?',
    a: 'The studio is designed for desktop precision first, and automatically adapts into slide out tool and inspector drawers so you can review and edit plans on tablets or phones.',
  },
];

export function LandingPage({
