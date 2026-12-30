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
              max={60}
              step={5}
              value={preferences.gridSpacing}
              onChange={(e) =>
                onChange({ gridSpacing: Math.max(10, Math.min(60, Number(e.target.value) || 20)) })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6 tabular-nums"
            />
          </div>
          <div>
            <label className="block caption-3 text-[#4D4B46] mb-1">Default wall (px)</label>
            <input
              type="number"
              min={4}
              max={24}
              value={preferences.defaultWallThickness}
              onChange={(e) =>
                onChange({
                  defaultWallThickness: Math.max(4, Math.min(24, Number(e.target.value) || 10)),
                })
              }
              className="w-full px-3 py-2 rounded-lg bg-[#F5F2EB] border border-[#D4CEC0] body-6 tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block caption-3 text-[#4D4B46] mb-1">Grid style</label>
          <div className="flex gap-1 p-1 rounded-lg bg-[#EAE6DC]">
            {(['lines', 'dots'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => onChange({ gridStyle: style })}
                className={`flex-1 py-1.5 rounded-md button-xsm capitalize ${
                  preferences.gridStyle === style ? 'bg-[#FBF9F5] text-[#282A29]' : 'text-[#5B554B]'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { key: 'showGrid' as const, label: 'Show grid' },
            { key: 'showRulers' as const, label: 'Show rulers' },
            { key: 'snapToGrid' as const, label: 'Snap to grid' },
            { key: 'snapToWalls' as const, label: 'Snap to walls' },
            { key: 'showDimensions' as const, label: 'Show dimensions' },
            { key: 'showAreaLabels' as const, label: 'Show room areas' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F5F2EB] border border-[#E2DCD0] cursor-pointer caption-1"
            >
              <input
                type="checkbox"
                checked={preferences[item.key]}
                onChange={(e) => onChange({ [item.key]: e.target.checked })}
                className="accent-[#9E4F38] w-4 h-4"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#282A29] text-[#FBF9F5] button-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
