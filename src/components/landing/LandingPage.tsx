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
                  className={`absolute h-[1.5px] w-4 bg-[#282A29] transition-opacity duration-300 ease-editorial ${
                    menuOpen ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <span
                  className={`absolute h-[1.5px] w-4 bg-[#282A29] transition-transform duration-500 ease-editorial ${
                    menuOpen ? '-rotate-45 translate-y-0' : 'translate-y-1.5'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-height Mobile Menu Panel */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-40 md:hidden bg-[#EAE6DC]/95 backdrop-blur-xl flex flex-col justify-between p-6 pt-24"
        >
          <nav className="flex flex-col gap-4">
            {navItems.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="heading-4 text-[#282A29] py-2 border-b border-[#D4CEC0] transition-all duration-500 ease-editorial"
                style={{
                  transitionDelay: `${Math.min(idx * 60, 360)}ms`,
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                primaryAction();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#9E4F38] text-[#FBF9F5] button-md active:scale-[0.98] transition-all duration-300"
            >
              {isSignedIn ? 'Open workspace' : 'Launch floor plan studio'}
            </button>
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('register');
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#FBF9F5] border border-[#D4CEC0] text-[#282A29] button-md"
              >
                Create account
              </button>
            )}
          </div>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section id="top" className="pt-32 md:pt-40 pb-16 px-6 md:px-10">
          <div className="max-w-6xl mx-auto">
            <div className="max-w-[680px]">
              <h1 className="heading-1 hero-heading-gradient mb-6">
                Design Spaces
                <br />
                Build Possibilities
              </h1>
              <p className="body-3 text-[#4D4B46] mb-8 max-w-[620px]">
                Draw walls, measure rooms, align doors and windows, and arrange furniture on a calm architectural canvas built for real geometry and clean vector exports.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={primaryAction}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9E4F38] text-[#FBF9F5] hover:bg-[#87412D] active:scale-[0.98] transition-all duration-300 ease-editorial button-md whitespace-nowrap shrink-0"
                >
                  <span>{isSignedIn ? 'Open your workspace' : 'Open floor plan studio'}</span>
                  <ArrowRight size={18} weight="regular" />
                </button>
              </div>
              <p className="caption-2 text-[#66625A] mt-4">
                No external APIs · Local JSON storage · Export SVG, PNG, and PDF
              </p>
            </div>

            {/* Interactive Product Preview Surface */}
            {activeTemplate && (
              <div className="mt-12 rounded-2xl bg-[#F5F2EB] border border-[#D4CEC0] p-2">
                <div className="rounded-lg overflow-hidden border border-[#DDD7C9] bg-[#FBF9F5]">
                  {/* Studio Preview Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F5F2EB] border-b border-[#DDD7C9]">
                    <div className="flex items-center gap-2 overflow-x-auto">
                      {templates.slice(0, 3).map((tpl, i) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setPreviewIdx(i)}
                          className={`px-3 py-1.5 rounded-md button-xsm whitespace-nowrap shrink-0 transition-colors duration-300 ease-editorial ${
                            previewIdx === i
                              ? 'bg-[#282A29] text-[#FBF9F5]'
                              : 'bg-transparent text-[#4D4B46] hover:bg-[#E4DFD3]'
                          }`}
                        >
                          {tpl.category}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(['rooms', 'walls', 'doors', 'windows', 'furniture'] as const).map((layerKey) => (
                        <button
                          key={layerKey}
                          type="button"
                          onClick={() =>
                            setPreviewLayers((prev) => ({ ...prev, [layerKey]: !prev[layerKey] }))
                          }
                          aria-pressed={previewLayers[layerKey]}
                          className={`px-2.5 py-1 rounded-md caption-4 capitalize transition-colors duration-300 border ${
                            previewLayers[layerKey]
                              ? 'bg-[#FBF9F5] border-[#B9B1A0] text-[#282A29]'
                              : 'bg-transparent border-[#DDD7C9] text-[#7A7264]'
                          }`}
                        >
                          {layerKey}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Vector Blueprint Canvas */}
                  <div className="h-[320px] md:h-[460px] w-full relative">
                    <PlanThumbnail elements={filteredPreviewElements} showGrid />
                  </div>

                  {/* Preview Metadata Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#F5F2EB] border-t border-[#DDD7C9]">
                    <div className="flex items-center gap-2 caption-2 text-[#4D4B46] tabular-nums">
                      <span className="body-4 text-[#282A29]">{activeTemplate.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeTemplate.areaLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="hidden sm:inline">{activeTemplate.roomsSummary}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTryGuestTemplate(activeTemplate)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] button-xsm transition-colors duration-300 whitespace-nowrap shrink-0"
                    >
                      <span>Edit this plan</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Asymmetric Bento Benefits Section */}
        <section id="features" className="py-20 md:py-24 px-6 md:px-10">
          <div className="max-w-6xl mx-auto">
            <RevealBlock>
              <div className="max-w-[680px] mb-12">
                <p className="caption-3 text-[#964933] mb-3">Core studio tools</p>
                <h2 className="heading-3 text-[#282A29] mb-4">
                  Everything needed to draft a complete floor plan
                </h2>
                <p className="body-3 text-[#4D4B46]">
                  Every element stores exact geometry and dimensions so you can move walls, adjust door swings, or reorganize furniture without redrawing from scratch.
                </p>
              </div>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BENEFITS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <RevealBlock key={item.title} delayMs={idx * 60} className={item.span}>
                    <div className="h-full p-6 md:p-8 rounded-2xl bg-[#F5F2EB] border border-[#D4CEC0] flex flex-col justify-between gap-8">
                      <div className="w-10 h-10 rounded-lg bg-[#EAE6DC] border border-[#D4CEC0] flex items-center justify-center text-[#282A29]">
                        <Icon size={20} weight="regular" />
                      </div>
                      <div>
                        <h3 className="heading-6 text-[#282A29] mb-2">{item.title}</h3>
                        <p className="body-6 text-[#4D4B46]">{item.detail}</p>
                      </div>
                    </div>
                  </RevealBlock>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mandatory Word-by-Word Scroll Tagline Reveal */}
        <TaglineReveal />

        {/* Workflow Section */}
        <section id="workflow" className="py-20 md:py-24 px-6 md:px-10">
          <div className="max-w-6xl mx-auto">
            <RevealBlock>
              <div className="max-w-[680px] mb-12">
                <p className="caption-3 text-[#964933] mb-3">Drafting workflow</p>
                <h2 className="heading-3 text-[#282A29]">
                  From blank grid to export ready sheet in three steps
                </h2>
              </div>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((step, idx) => (
                <RevealBlock key={step.num} delayMs={idx * 70}>
                  <div className="p-6 rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] h-full flex flex-col gap-4">
                    <span className="title-1 text-[#964933] tabular-nums">{step.num}</span>
                    <div className="h-px w-full bg-[#E2DCD0]" />
                    <h3 className="title-2 text-[#282A29]">{step.title}</h3>
                    <p className="body-6 text-[#4D4B46]">{step.detail}</p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* Templates Gallery Section */}
        <section id="templates" className="py-20 md:py-24 px-6 md:px-10 bg-[#F5F2EB] border-y border-[#D4CEC0]">
          <div className="max-w-6xl mx-auto">
            <RevealBlock>
              <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
                <div className="max-w-[640px]">
                  <p className="caption-3 text-[#964933] mb-3">Templates gallery</p>
                  <h2 className="heading-3 text-[#282A29] mb-3">
                    Begin with a balanced architectural starting layout
                  </h2>
                  <p className="body-3 text-[#4D4B46]">
                    Open any residential, studio, apartment, office, or commercial plan directly inside the editor and adjust every wall and fixture.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTryGuestTemplate(undefined)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] text-[#282A29] hover:bg-[#EFECE3] transition-colors duration-300 button-sm whitespace-nowrap shrink-0"
                >
                  <GridFour size={16} />
                  <span>Start blank canvas</span>
                </button>
              </div>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates.map((tpl, idx) => (
                <RevealBlock key={tpl.id} delayMs={Math.min(idx * 50, 250)}>
                  <article className="h-full rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-2 flex flex-col">
                    <div className="h-48 rounded-lg overflow-hidden border border-[#E2DCD0]">
                      <PlanThumbnail elements={tpl.elements} />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="caption-4 text-[#66625A] mb-1 tabular-nums">
                          {tpl.category} · {tpl.areaLabel}
                        </p>
                        <h3 className="title-2 text-[#282A29] mb-2">{tpl.name}</h3>
                        <p className="body-6 text-[#4D4B46]">{tpl.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTryGuestTemplate(tpl)}
                        className="inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-[#EAE6DC] hover:bg-[#282A29] hover:text-[#FBF9F5] text-[#282A29] transition-colors duration-300 ease-editorial button-sm"
                      >
                        <span>Open in editor</span>
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 md:py-24 px-6 md:px-10">
          <div className="max-w-3xl mx-auto">
            <RevealBlock>
              <div className="mb-10">
                <p className="caption-3 text-[#964933] mb-3">Frequently asked questions</p>
                <h2 className="heading-3 text-[#282A29]">Practical details about PlanCraft</h2>
              </div>
            </RevealBlock>

            <div className="flex flex-col gap-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl bg-[#FBF9F5] border border-[#D4CEC0] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F5F2EB] transition-colors duration-300"
                    >
                      <span className="title-3 text-[#282A29]">{item.q}</span>
                      <CaretDown
                        size={18}
                        className={`shrink-0 text-[#4D4B46] transition-transform duration-300 ease-editorial ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5">
                        <div className="h-px w-full bg-[#E2DCD0] mb-4" />
                        <p className="body-6 text-[#4D4B46]">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-20 md:py-24 px-6 md:px-10">
          <div className="max-w-5xl mx-auto">
            <RevealBlock>
              <div className="rounded-2xl bg-[#282A29] text-[#FBF9F5] p-8 md:p-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                <div className="max-w-[540px]">
                  <h2 className="heading-3 text-[#FBF9F5] mb-3">
                    Open your next floor plan sheet today
                  </h2>
                  <p className="body-3 text-[#DDD7C9]">
                    Draft layouts in your browser, keep structured project files and backups, and export clean sheets without third party cloud lock in.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={primaryAction}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#B9664D] text-[#FBF9F5] hover:bg-[#A1523B] active:scale-[0.98] transition-all duration-300 button-md whitespace-nowrap"
                  >
                    <span>{isSignedIn ? 'Open workspace' : 'Open floor plan studio'}</span>
                    <ArrowRight size={18} />
                  </button>
                  {!isSignedIn && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#5B554B] text-[#FBF9F5] hover:bg-[#3A3D3B] transition-colors duration-300 button-md whitespace-nowrap"
                    >
                      <span>Create account</span>
                    </button>
                  )}
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="py-12 px-6 md:px-10 border-t border-[#D4CEC0] bg-[#EAE6DC]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandMark size={22} />
            <div>
              <p className="title-4 text-[#282A29] font-semibold">PlanCraft</p>
              <p className="caption-5 text-[#66625A]">Design Spaces. Build Possibilities.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 caption-2 text-[#4D4B46]">
            <a href="#features" className="hover:text-[#282A29] transition-colors">Features</a>
            <a href="#templates" className="hover:text-[#282A29] transition-colors">Templates</a>
            <a href="#faq" className="hover:text-[#282A29] transition-colors">FAQ</a>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#282A29] transition-colors"
            >
              Privacy policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#282A29] transition-colors"
            >
              Terms of use
            </button>
          </div>

          <p className="caption-5 text-[#66625A]">
            © {new Date().getFullYear()} PlanCraft
          </p>
        </div>
      </footer>
    </div>
  );
}
