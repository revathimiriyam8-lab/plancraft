import { ArrowLeft } from '@phosphor-icons/react';
import { BrandMark } from '../ui/BrandMark.tsx';

export function NotFoundView({ onBackHome }: { onBackHome: () => void }) {
  return (
    <div className="min-h-screen bg-[#EAE6DC] text-[#282A29] flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-8 text-center">
        <div className="flex justify-center mb-5">
          <BrandMark size={32} />
        </div>
        <p className="caption-3 text-[#964933] mb-2 tabular-nums">404</p>
        <h1 className="heading-4 text-[#282A29] mb-3">Drawing sheet not found</h1>
        <p className="body-6 text-[#4D4B46] mb-6">
          The page or floor plan link you requested does not exist in this workspace.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#282A29] text-[#FBF9F5] hover:bg-[#1B1C1B] button-sm transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Return to PlanCraft</span>
        </button>
      </div>
    </div>
  );
}
