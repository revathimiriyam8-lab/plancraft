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
  templates,
  isSignedIn,
  onOpenAuth,
  onOpenDashboard,
  onTryGuestTemplate,
  onOpenLegal,
}: LandingPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewLayers, setPreviewLayers] = useState({
    rooms: true,
    walls: true,
    doors: true,
    windows: true,
    furniture: true,
  });

  const activeTemplate = templates[previewIdx] ?? templates[0];
  const filteredPreviewElements = activeTemplate
    ? activeTemplate.elements.filter((el) => {
        if (el.type === 'room') return previewLayers.rooms;
        if (el.type === 'wall') return previewLayers.walls;
        if (el.type === 'door') return previewLayers.doors;
        if (el.type === 'window') return previewLayers.windows;
        if (el.type === 'furniture') return previewLayers.furniture;
        return false;
      })
    : [];

  const primaryAction = () => {
    if (isSignedIn) {
      onOpenDashboard();
    } else {
      onTryGuestTemplate(activeTemplate);
    }
  };

  const navItems = [
    { label: 'Features', href: '#features' },
    { label: 'Workflow', href: '#workflow' },
    { label: 'Templates', href: '#templates' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <div className="min-h-screen bg-[#EAE6DC] text-[#282A29] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-[#282A29] focus:text-[#FBF9F5] focus:px-4 focus:py-2 focus:rounded-lg button-sm"
      >
        Skip to content
      </a>

      {/* Floating Compact Header */}
      <header className="fixed top-4 left-0 right-0 z-50 px-4 flex justify-center pointer-events-none">
        <div className="pointer-events-auto flex items-center justify-between gap-6 md:gap-8 px-4 py-2 rounded-2xl bg-[#FBF9F5]/85 backdrop-blur-md border border-[#D4CEC0] max-w-4xl w-full md:w-auto">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2 title-4 font-semibold text-[#282A29] whitespace-nowrap shrink-0"
          >
            <BrandMark size={22} />
            <span>PlanCraft</span>
          </a>

          {/* Zone 2: Nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="title-4 text-[#4D4B46] hover:text-[#282A29] transition-colors duration-300 ease-editorial whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Single primary action + mobile menu button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={isSignedIn ? onOpenDashboard : () => onOpenAuth('login')}
              className="px-3 py-2 rounded-lg bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] active:scale-[0.98] transition-all duration-300 ease-editorial button-sm whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Open workspace' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-[#D4CEC0] bg-[#FBF9F5] text-[#282A29] transition-transform duration-300 ease-editorial"
            >
              <span className="relative w-4 h-4 flex items-center justify-center">
                <span
                  className={`absolute h-[1.5px] w-4 bg-[#282A29] transition-transform duration-500 ease-editorial ${
                    menuOpen ? 'rotate-45 translate-y-0' : '-translate-y-1.5'
                  }`}
                />
                <span
