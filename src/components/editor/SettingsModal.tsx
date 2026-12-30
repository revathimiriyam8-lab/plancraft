import { X } from '@phosphor-icons/react';
import type { EditorPreferences } from '../../types/plan.ts';

interface SettingsModalProps {
  open: boolean;
  preferences: EditorPreferences;
  scale: string;
  onChange: (next: Partial<EditorPreferences>) => void;
  onScaleChange: (scale: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  preferences,
  scale,
  onChange,
  onScaleChange,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Editor settings"
      className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="heading-6 text-[#282A29]">Drafting settings</h2>
            <p className="caption-5 text-[#66625A]">Units, scale, grid spacing, and snapping</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg hover:bg-[#EAE6DC]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block caption-3 text-[#4D4B46] mb-1">Units</label>
            <select
              value={preferences.unit}
              onChange={(e) => onChange({ unit: e.target.value as 'ft' | 'm' })}
              className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
            >
              <option value="ft">Feet & inches</option>
              <option value="m">Meters</option>
            </select>
          </div>
          <div>
            <label className="block caption-3 text-[#4D4B46] mb-1">Drawing scale</label>
            <select
              value={scale}
              onChange={(e) => onScaleChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6"
            >
              {['1:50', '1:75', '1:100', '1:150', '1:200'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block caption-3 text-[#4D4B46] mb-1">Grid spacing (px)</label>
            <input
              type="number"
              min={10}
