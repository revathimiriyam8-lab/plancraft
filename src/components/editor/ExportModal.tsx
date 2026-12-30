import { useEffect, useState } from 'react';
import {
  FileCode,
  FileImage,
  FilePdf,
  FileText,
  Printer,
  X,
} from '@phosphor-icons/react';
import type {
  FloorPlanElement,
  FloorPlanPage,
  Layer,
  ProjectSummary,
  UnitSystem,
} from '../../types/plan.ts';
import {
  exportAsJson,
  exportAsPdf,
  exportAsPng,
  exportAsSvg,
  generatePreviewDataUrl,
} from '../../utils/exportUtils.ts';

interface ExportModalProps {
  open: boolean;
  project: ProjectSummary;
  page: FloorPlanPage;
  pages: FloorPlanPage[];
  layers: Layer[];
  elements: FloorPlanElement[];
  unit: UnitSystem;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
  onClose: () => void;
}

export function ExportModal({
  open,
  project,
  page,
  pages,
  layers,
  elements,
  unit,
  svgRef,
  onNotify,
  onClose,
}: ExportModalProps) {
  const [includeTitleBlock, setIncludeTitleBlock] = useState(true);
  const [includeGrid, setIncludeGrid] = useState(true);
  const [pngScale, setPngScale] = useState(2);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !svgRef.current) return;
    let active = true;
    try {
      Promise.resolve(
        generatePreviewDataUrl({
          project,
          page,
          layers,
          elements,
          svgElement: svgRef.current,
          includeTitleBlock,
          includeGrid,
          unit,
        })
      )
        .then((url) => {
          if (active) setPreviewUrl(url);
        })
        .catch(() => {
          if (active) setPreviewUrl('');
        });
    } catch {
      setPreviewUrl('');
    }
    return () => {
      active = false;
    };
  }, [open, project, page, layers, elements, includeTitleBlock, includeGrid, unit, svgRef]);

  if (!open) return null;

  const runExport = async (kind: 'svg' | 'png' | 'pdf' | 'json') => {
    if (kind === 'json') {
      exportAsJson({ project, pages, layers, elements });
      onNotify('success', `Exported ${project.name} as JSON.`);
      return;
    }
    if (!svgRef.current) {
      onNotify('error', 'Drawing surface is not ready for export.');
      return;
    }
    setBusy(kind);
    try {
      const opts = {
        project,
        page,
        layers,
        elements,
        svgElement: svgRef.current,
        includeTitleBlock,
        includeGrid,
        unit,
      };
      if (kind === 'svg') {
        exportAsSvg(opts);
        onNotify('success', `Exported ${page.name} as vector SVG.`);
      } else if (kind === 'png') {
        await exportAsPng(opts, pngScale);
        onNotify('success', `Exported ${page.name} as ${pngScale}x PNG.`);
      } else if (kind === 'pdf') {
        await exportAsPdf(opts);
        onNotify('success', `Exported ${page.name} as PDF sheet.`);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export studio"
      className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto studio-scroll"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="caption-3 text-[#964933] mb-0.5">Export studio</p>
            <h2 className="heading-5 text-[#282A29]">{project.name}</h2>
            <p className="caption-2 text-[#66625A]">Current sheet: {page.name} · Scale {project.scale}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export studio"
            className="p-1.5 rounded-lg hover:bg-[#EAE6DC]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Live Preview */}
        <div className="rounded-xl bg-[#EAE6DC] border border-[#D4CEC0] p-2">
          <div className="rounded-lg overflow-hidden bg-[#EAE6DC] h-64 md:h-80 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`Export preview of ${project.name}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <p className="caption-2 text-[#66625A]">Preparing drawing preview...</p>
            )}
          </div>
        </div>

        {/* Options */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 caption-1 text-[#282A29] cursor-pointer">
              <input
                type="checkbox"
                checked={includeTitleBlock}
                onChange={(e) => setIncludeTitleBlock(e.target.checked)}
                className="accent-[#9E4F38] w-4 h-4"
              />
              <span>Include architectural title block</span>
            </label>
            <label className="flex items-center gap-2 caption-1 text-[#282A29] cursor-pointer">
              <input
                type="checkbox"
                checked={includeGrid}
                onChange={(e) => setIncludeGrid(e.target.checked)}
                className="accent-[#9E4F38] w-4 h-4"
              />
              <span>Show drafting grid</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <span className="caption-4 text-[#66625A]">PNG scale</span>
            <select
              value={pngScale}
              onChange={(e) => setPngScale(Number(e.target.value))}
              className="px-2.5 py-1 rounded-md bg-[#F5F2EB] border border-[#D4CEC0] caption-1 tabular-nums"
            >
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={3}>3x</option>
            </select>
          </div>
        </div>

        {/* Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('svg')}
            className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#F5F2EB] border border-[#D4CEC0] hover:border-[#282A29] transition-colors text-left"
          >
            <FileCode size={22} className="text-[#282A29]" />
            <div>
              <p className="body-4 text-[#282A29]">{busy === 'svg' ? 'Exporting...' : 'Vector SVG'}</p>
              <p className="caption-5 text-[#66625A]">Editable CAD geometry</p>
            </div>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('png')}
            className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#F5F2EB] border border-[#D4CEC0] hover:border-[#282A29] transition-colors text-left"
          >
            <FileImage size={22} className="text-[#282A29]" />
            <div>
              <p className="body-4 text-[#282A29]">{busy === 'png' ? 'Rendering...' : 'PNG image'}</p>
              <p className="caption-5 text-[#66625A]">High resolution sheet</p>
            </div>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('pdf')}
            className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#282A29] border border-[#282A29] hover:bg-[#1B1C1B] text-[#FBF9F5] transition-colors text-left"
          >
            <FilePdf size={22} className="text-[#B9664D]" />
            <div>
              <p className="body-4 text-[#FBF9F5]">{busy === 'pdf' ? 'Generating...' : 'PDF document'}</p>
              <p className="caption-5 text-[#DDD7C9]">Printable landscape sheet</p>
            </div>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('json')}
            className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#F5F2EB] border border-[#D4CEC0] hover:border-[#282A29] transition-colors text-left"
          >
            <FileText size={22} className="text-[#282A29]" />
            <div>
              <p className="body-4 text-[#282A29]">Project JSON</p>
              <p className="caption-5 text-[#66625A]">Re-importable backup</p>
            </div>
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#E2DCD0]">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 caption-1 text-[#4D4B46] hover:text-[#282A29]"
          >
            <Printer size={16} />
            <span>Print current view</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#EAE6DC] text-[#282A29] button-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
