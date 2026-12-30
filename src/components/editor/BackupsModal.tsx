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
