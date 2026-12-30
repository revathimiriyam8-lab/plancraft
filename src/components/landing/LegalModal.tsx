import { X } from '@phosphor-icons/react';

export function LegalModal({
  kind,
  onClose,
}: {
  kind: 'privacy' | 'terms' | null;
  onClose: () => void;
}) {
  if (!kind) return null;

  const isPrivacy = kind === 'privacy';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Privacy policy' : 'Terms of use'}
      className="fixed inset-0 z-[80] bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 md:p-8 max-h-[85vh] overflow-y-auto studio-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="caption-3 text-[#964933] mb-1">PlanCraft documentation</p>
            <h2 className="heading-5 text-[#282A29]">
              {isPrivacy ? 'Privacy policy' : 'Terms of use'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg border border-[#D4CEC0] flex items-center justify-center text-[#4D4B46] hover:bg-[#EFECE3]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex flex-col gap-4 body-6 text-[#4D4B46]">
          {isPrivacy ? (
            <>
              <p>
                PlanCraft stores account details, floor plan projects, layer settings, and backup snapshots locally on the application server as JSON files. No drawing data is transmitted to external analytics providers or advertising networks.
              </p>
              <p>
                Passwords are protected using salted cryptographic hashing before being saved. Session cookies are marked HTTP only so browser scripts cannot inspect your session token.
              </p>
              <p>
                When using the editor without signing in, temporary drafts are stored inside your browser local storage so you can continue working offline and export your drawing as SVG, PNG, PDF, or JSON.
              </p>
            </>
          ) : (
            <>
              <p>
                Floor plans created inside PlanCraft are conceptual design drawings. Before construction, permitting, or structural changes, always verify dimensions, clearances, and building codes with a licensed architect or engineer.
              </p>
              <p>
                You retain ownership of all floor plans, custom geometry, and exported documents created within your workspace. You can export and remove your project files at any time.
              </p>
              <p>
                Keep periodic exported JSON backups of important projects to protect against accidental local deletion or browser storage resets.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#282A29] text-[#FBF9F5] button-sm hover:bg-[#1B1C1B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
