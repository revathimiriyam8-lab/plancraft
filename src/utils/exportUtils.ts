import type {
  FloorPlanElement,
  FloorPlanPage,
  Layer,
  ProjectSummary,
  UnitSystem,
} from '../types/plan.ts';
import { formatArea } from './geometry.ts';

export interface ExportOptions {
  project: ProjectSummary;
  page: FloorPlanPage;
  layers: Layer[];
  elements: FloorPlanElement[];
  svgElement: SVGSVGElement;
  includeTitleBlock: boolean;
  includeGrid: boolean;
  unit: UnitSystem;
}

function buildStandaloneSvgString(options: ExportOptions): { svgText: string; width: number; height: number } {
  const { project, page, elements, svgElement, includeTitleBlock, includeGrid, unit } = options;
  const clone = svgElement.cloneNode(true) as SVGSVGElement;

  // Remove interactive overlays, selection handles, marquee, snap guides
  clone.querySelectorAll('[data-export-ignore="true"]').forEach((n) => n.remove());
  if (!includeGrid) {
    clone.querySelectorAll('[data-grid-layer="true"]').forEach((n) => n.remove());
  }

  const footerH = includeTitleBlock ? 88 : 0;
  const pad = 24;
  const width = page.width + pad * 2;
  const height = page.height + pad * 2 + footerH;

  const contentGroup = clone.querySelector('[data-plan-root="true"]');
  const innerMarkup = contentGroup ? contentGroup.innerHTML : clone.innerHTML;

  const totalArea = elements
    .filter((el) => el.pageId === page.id && el.type === 'room')
    .reduce((sum, el) => sum + (el.type === 'room' ? Math.abs(el.width * el.height) : 0), 0);

  const safeProjectName = escapeXml(project.name);
  const safePageName = escapeXml(page.name);
  const safeScale = escapeXml(project.scale);
  const safeDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const safeArea = escapeXml(formatArea(totalArea, unit));

  const titleBlock = includeTitleBlock
    ? `
    <g transform="translate(${pad}, ${page.height + pad + 12})">
      <rect x="0" y="0" width="${page.width}" height="68" fill="#F5F2EB" stroke="#282A29" stroke-width="1.2" />
      <line x1="${page.width * 0.48}" y1="0" x2="${page.width * 0.48}" y2="68" stroke="#282A29" stroke-width="1" />
      <line x1="${page.width * 0.72}" y1="0" x2="${page.width * 0.72}" y2="68" stroke="#282A29" stroke-width="1" />
      <line x1="${page.width * 0.86}" y1="0" x2="${page.width * 0.86}" y2="68" stroke="#282A29" stroke-width="1" />
      <text x="20" y="27" font-family="Manrope, sans-serif" font-size="11" font-weight="600" fill="#66625A">PLANCRAFT ARCHITECTURAL DRAWING</text>
      <text x="20" y="50" font-family="Manrope, sans-serif" font-size="18" font-weight="600" fill="#282A29">${safeProjectName}</text>
      <text x="${page.width * 0.48 + 16}" y="27" font-family="Manrope, sans-serif" font-size="11" font-weight="600" fill="#66625A">LEVEL / SHEET</text>
      <text x="${page.width * 0.48 + 16}" y="49" font-family="Manrope, sans-serif" font-size="14" font-weight="600" fill="#282A29">${safePageName}</text>
      <text x="${page.width * 0.72 + 16}" y="27" font-family="Manrope, sans-serif" font-size="11" font-weight="600" fill="#66625A">FLOOR AREA</text>
      <text x="${page.width * 0.72 + 16}" y="49" font-family="Manrope, sans-serif" font-size="14" font-weight="600" fill="#282A29">${safeArea}</text>
      <text x="${page.width * 0.86 + 16}" y="27" font-family="Manrope, sans-serif" font-size="11" font-weight="600" fill="#66625A">SCALE / DATE</text>
      <text x="${page.width * 0.86 + 16}" y="49" font-family="Manrope, sans-serif" font-size="13" font-weight="600" fill="#282A29">${safeScale} · ${safeDate}</text>
    </g>`
    : '';

  const gridDef = includeGrid
    ? `
    <defs>
      <pattern id="pc-export-grid" width="${project.gridSpacing}" height="${project.gridSpacing}" patternUnits="userSpaceOnUse">
        <path d="M ${project.gridSpacing} 0 L 0 0 0 ${project.gridSpacing}" fill="none" stroke="#E2DCD0" stroke-width="0.6"/>
      </pattern>
    </defs>`
    : '';

  const gridRect = includeGrid
    ? `<rect x="0" y="0" width="${page.width}" height="${page.height}" fill="url(#pc-export-grid)" />`
    : '';

  const svgText = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${gridDef}
  <rect x="0" y="0" width="${width}" height="${height}" fill="#EAE6DC" />
  <g transform="translate(${pad}, ${pad})">
    <rect x="0" y="0" width="${page.width}" height="${page.height}" fill="${page.backgroundColor || '#FBF9F5'}" stroke="#282A29" stroke-width="1.2" />
    ${gridRect}
    ${innerMarkup}
  </g>
  ${titleBlock}
</svg>`;

  return { svgText, width, height };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'plancraft_plan';
}

export function exportAsSvg(options: ExportOptions) {
  const { svgText } = buildStandaloneSvgString(options);
  const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(options.project.name)}_${safeFileSlug(options.page.name)}.svg`);
}

async function svgToCanvas(svgText: string, width: number, height: number, scale = 2): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
