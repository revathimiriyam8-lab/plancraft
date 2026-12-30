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
