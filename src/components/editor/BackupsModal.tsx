import { useEffect, useState } from 'react';
import { ClockCounterClockwise, X } from '@phosphor-icons/react';
import type { BackupEntry } from '../../types/plan.ts';
import { api } from '../../api/client.ts';

interface BackupsModalProps {
  open: boolean;
  projectId: string;
  isGuest: boolean;
  onRestore: (filename: string) => Promise<void>;
  onCreateSnapshot: () => Promise<void>;
  onClose: () => void;
}

export function BackupsModal({
  open,
  projectId,
  isGuest,
  onRestore,
  onCreateSnapshot,
  onClose,
}: BackupsModalProps) {
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);

  const load = async () => {
    if (isGuest) return;
    setLoading(true);
    try {
      const res = await api.getBackups(projectId);
      setBackups(res.backups);
    } catch {
      setBackups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && !isGuest) {
      load();
    }
  }, [open, projectId, isGuest]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Version backups"
      className="fixed inset-0 z-50 bg-[#171817]/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#FBF9F5] border border-[#D4CEC0] p-6 flex flex-col gap-4 max-h-[85vh]"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ClockCounterClockwise size={20} />
            <div>
              <h2 className="heading-6 text-[#282A29]">Snapshot history</h2>
              <p className="caption-5 text-[#66625A]">Restore an earlier saved version of this plan</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backups"
            className="p-1.5 rounded-lg hover:bg-[#EAE6DC]"
          >
            <X size={16} />
          </button>
        </div>

        {isGuest ? (
          <div className="p-6 rounded-xl bg-[#F5F2EB] border border-[#E2DCD0] text-center body-6 text-[#4D4B46]">
            Sign in to an account to save rolling server snapshots in local JSON storage. Guest plans auto save inside your browser.
          </div>
        ) : (
          <>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={working}
                onClick={async () => {
                  setWorking(true);
                  await onCreateSnapshot();
                  await load();
                  setWorking(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#282A29] text-[#FBF9F5] button-xsm hover:bg-[#1B1C1B]"
              >
                {working ? 'Saving...' : 'Create snapshot now'}
              </button>
            </div>

            <div className="overflow-y-auto studio-scroll flex flex-col gap-2 max-h-72">
              {loading ? (
                <div className="h-16 rounded-lg skeleton-block" />
              ) : backups.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#F5F2EB] border border-[#E2DCD0] text-center body-6 text-[#66625A]">
                  No snapshots saved yet. Click Save with backup or create a snapshot above.
                </div>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.filename}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F2EB] border border-[#E2DCD0]"
                  >
                    <div>
                      <p className="body-4 text-[#282A29]">{b.reason}</p>
                      <p className="caption-5 text-[#66625A] tabular-nums">
                        {new Date(b.createdAt).toLocaleString()} · {b.elementCount} elements
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={working}
                      onClick={async () => {
                        setWorking(true);
                        await onRestore(b.filename);
                        setWorking(false);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#FBF9F5] border border-[#D4CEC0] hover:bg-[#EAE6DC] button-xsm"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
