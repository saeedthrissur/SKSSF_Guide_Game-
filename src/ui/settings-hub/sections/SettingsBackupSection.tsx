import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Dices,
  Download,
  KeyRound,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { sound } from '../../../audio/ui-sfx/sound';
import {
  downloadEncryptedBackupFile,
  exportProgressBackupCodeAsync,
  generateCryptoBackupPassword,
  importProgressBackupCodeAsync,
  isValidNewBackupPassword,
  previewProgressBackupAsync,
  type BackupPreviewResult,
} from '../../../utils/gameStorage';
import {
  hasUnbackedUpProgress,
  performFullSiteDataHardReset,
} from '../../../storage/nuclear-cache-reset/siteDataReset';
import { resetLiveNotificationBusMemory } from '../../../utils/liveNotificationBus';
import { copyTextToClipboard } from '../../../utils/shareLink';
import { SettingsAccordionSection } from './SettingsPrimitives';

interface SettingsBackupSectionProps {
  displayName: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  syncRestoredBackupLock: () => void;
  onRestoredBackup?: () => void;
  onResetGameProgressOnly?: () => void;
  onDeleteAllProfileData?: () => void;
}

export const SettingsBackupSection: React.FC<SettingsBackupSectionProps> = ({
  displayName,
  isOpen,
  onToggle,
  onClose,
  syncRestoredBackupLock,
  onRestoredBackup,
  onResetGameProgressOnly,
  onDeleteAllProfileData,
}) => {
  const [backupPwd, setBackupPwd] = useState(() => generateCryptoBackupPassword(10));
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [restorePwd, setRestorePwd] = useState('');
  const [pendingRestoreRaw, setPendingRestoreRaw] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<BackupPreviewResult | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmResetGame, setConfirmResetGame] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [wipingAllNow, setWipingAllNow] = useState(false);
  const needsBackupReminder = hasUnbackedUpProgress();

  return (
    <SettingsAccordionSection
      id="backup"
      title="ബാക്കപ്പ്, റീസെറ്റ് & കാഷെ (Backup & Reset)"
      subtitle="സേവ് ഫയൽ (.skbkp), തിരിച്ചെടുക്കുക, റീസെറ്റ്, Full Wipe"
      Icon={KeyRound}
      badgeText={needsBackupReminder ? 'സേവ് ചെയ്യൂ' : undefined}
      badgeWarn={needsBackupReminder}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <p className="rounded-xl bg-emerald-950 text-emerald-50 px-3 py-2 text-[11px] font-bold leading-relaxed">
        നിങ്ങളുടെ ഗെയിം പുരോഗതി സുരക്ഷിതമായി ഫോണിൽ സേവ് ചെയ്യാനും (`.skbkp` ഫയൽ) പുതിയ ഫോണിൽ പഴയ സേവ് തിരിച്ചെടുക്കാനും ഈ 10-അക്ക പാസ്‌വേഡ് ഉപയോഗിക്കാം.
      </p>

      {/* Export — ഗെയിം സേവ് ചെയ്യുക */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
        <p className="text-xs font-black text-emerald-950 dark:text-emerald-200">
          💾 ഗെയിം സേവ് ചെയ്യുക (Save Game)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={backupPwd}
            onChange={(e) => setBackupPwd(e.target.value.slice(0, 32))}
            aria-label="10-അക്ക സേവ് പാസ്‌വേഡ്"
            className="flex-1 min-w-[140px] min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-black text-emerald-950 dark:text-emerald-200"
          />
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setBackupPwd(generateCryptoBackupPassword(10));
              setCopiedPwd(false);
            }}
            className="min-h-[42px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>പുതിയ പാസ്‌വേഡ്</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              sound.playClick();
              const ok = await copyTextToClipboard(backupPwd);
              if (ok) {
                setCopiedPwd(true);
                window.setTimeout(() => setCopiedPwd(false), 1800);
              }
            }}
            className="min-h-[42px] px-3 rounded-xl bg-slate-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedPwd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPwd ? 'കോപ്പി!' : 'കോപ്പി'}</span>
          </button>
        </div>

        <button
          type="button"
          disabled={backupBusy || !isValidNewBackupPassword(backupPwd)}
          onClick={async () => {
            sound.unlockAudio();
            setBackupBusy(true);
            const owner = (displayName || 'SKSSF പഠിതാവ്').slice(0, 50);
            const res = await exportProgressBackupCodeAsync(owner, backupPwd.trim());
            setBackupBusy(false);
            if (!res.ok || !res.code) {
              sound.playError();
              setBackupNotice({ ok: false, text: res.error || 'ഗെയിം സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല.' });
              return;
            }
            const dl = downloadEncryptedBackupFile(res.code, res.ownerName || owner);
            if (dl) {
              sound.playSuccess(2);
              setBackupNotice({
                ok: true,
                text: `ഗെയിം സേവ് ഫയൽ (.skbkp) ഡൗൺലോഡ് ചെയ്തു. പാസ്‌വേഡ് (${backupPwd}) സുരക്ഷിതമായി സൂക്ഷിക്കുക.`,
              });
            } else {
              await copyTextToClipboard(res.code);
              sound.playSuccess(2);
              setBackupNotice({
                ok: true,
                text: 'ഗെയിം സേവ് കോഡ് കോപ്പി ചെയ്തു. പാസ്‌വേഡ് സുരക്ഷിതമായി സൂക്ഷിക്കുക.',
              });
            }
          }}
          className="w-full min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{backupBusy ? 'ഗെയിം സേവ് ചെയ്യുന്നു...' : 'ഗെയിം സേവ് ചെയ്യുക (.skbkp ഡൗൺലോഡ്)'}</span>
        </button>
      </div>

      {needsBackupReminder && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 px-3 py-2 text-[11px] font-bold text-amber-950 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>പുതിയ പുരോഗതി ബാക്കപ്പ് ചെയ്തിട്ടില്ല! സുരക്ഷയ്ക്കായി ഒരു `.skbkp` ഫയൽ സേവ് ചെയ്തുവെക്കൂ.</span>
        </div>
      )}

      {/* Import / Restore */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2.5">
        <p className="text-xs font-black text-slate-800 dark:text-slate-100">
          📂 സേവ് ചെയ്ത ഗെയിം തിരിച്ചെടുക്കുക (പഴയ സേവ് തിരിച്ചെടുക്കുക)
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={restorePwd}
            onChange={(e) => {
              setRestorePwd(e.target.value.slice(0, 32));
              setRestorePreview(null);
              setPendingRestoreRaw(null);
            }}
            placeholder="സേവ് ചെയ്ത 10-അക്ക പാസ്‌വേഡ് നൽകുക"
            className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-xs font-bold text-slate-900 dark:text-slate-100"
          />
          <label className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
            <Upload className="w-4 h-4 shrink-0" />
            <span>പഴയ സേവ് ഫയൽ പരിശോധിക്കൂ</span>
            <input
              type="file"
              accept=".skbkp,.txt,text/plain"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (!restorePwd.trim()) {
                  sound.playError();
                  setBackupNotice({ ok: false, text: 'ആദ്യം ബാക്കപ്പ് പാസ്‌വേഡ് നൽകുക.' });
                  return;
                }
                setBackupBusy(true);
                const text = await file.text();
                const preview = await previewProgressBackupAsync(text, restorePwd.trim());
                setBackupBusy(false);
                if (preview.ok) {
                  sound.playClick();
                  setPendingRestoreRaw(text);
                  setRestorePreview(preview);
                  setBackupNotice(null);
                } else {
                  setPendingRestoreRaw(null);
                  setRestorePreview(null);
                  sound.playError();
                  setBackupNotice({
                    ok: false,
                    text: preview.error || 'ഫയൽ പരിശോധിക്കാൻ കഴിഞ്ഞില്ല.',
                  });
                }
              }}
            />
          </label>
        </div>

        {restorePreview && restorePreview.ok && pendingRestoreRaw && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-400 p-3 space-y-2">
            <p className="text-xs font-black text-emerald-950 dark:text-emerald-200">
              ✓ ബാക്കപ്പ് പരിശോധിച്ചു — ഉറപ്പുവരുത്തൂ:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-black text-slate-800 dark:text-slate-100">
              <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                🪪 {restorePreview.ownerName}
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                ⭐ {restorePreview.xp ?? 0} XP
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                📘 {restorePreview.completedLessons ?? 0} പാഠങ്ങൾ
              </div>
              <div className="rounded-lg bg-white/80 dark:bg-slate-900 px-2 py-1">
                🏅 {restorePreview.badgesCount ?? 0} ബാഡ്ജുകൾ
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={backupBusy}
                onClick={async () => {
                  setBackupBusy(true);
                  const res = await importProgressBackupCodeAsync(pendingRestoreRaw, restorePwd.trim());
                  setBackupBusy(false);
                  if (res.ok) {
                    sound.playUnlock();
                    syncRestoredBackupLock();
                    onRestoredBackup?.();
                    setPendingRestoreRaw(null);
                    setRestorePreview(null);
                    setBackupNotice({
                      ok: true,
                      text: `${res.restoredName} — ${res.restoredLessons ?? 0} പാഠങ്ങളും മുഴുവൻ സെറ്റിംഗ്സും റീസ്റ്റോർ ചെയ്തു!`,
                    });
                  } else {
                    sound.playError();
                    setBackupNotice({
                      ok: false,
                      text: res.error || 'ഫയൽ റീസ്റ്റോർ ചെയ്യാൻ കഴിഞ്ഞില്ല.',
                    });
                  }
                }}
                className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
              >
                ✓ ഇപ്പോൾ റീസ്റ്റോർ ചെയ്യൂ
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRestoreRaw(null);
                  setRestorePreview(null);
                }}
                className="min-h-[38px] px-3 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
              >
                റദ്ദാക്കാം
              </button>
            </div>
          </div>
        )}
      </div>

      {backupNotice && (
        <p
          className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${
            backupNotice.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {backupNotice.text}
        </p>
      )}

      {/* Reset Game Progress Only */}
      {onResetGameProgressOnly && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 space-y-2.5">
          <div className="space-y-0.5">
            <p className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>ഗെയിം പുരോഗതി മാത്രം റീസെറ്റ് ചെയ്യൂ (പ്രൊഫൈൽ നിലനിൽക്കും)</span>
            </p>
            <p className="text-[11px] font-semibold text-amber-900/90 dark:text-amber-300/90 leading-snug">
              നിങ്ങളുടെ പേരും പ്രൊഫൈലും ഡിലീറ്റ് ആകാതെ എല്ലാ പാഠങ്ങളും ഗെയിമുകളും ആദ്യം മുതൽ വീണ്ടും കളിക്കാം.
            </p>
          </div>
          {!confirmResetGame ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setConfirmResetGame(true);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              ഗെയിം മാത്രം റീസെറ്റ് ചെയ്യാം
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-amber-950 dark:text-amber-200">
                ഉറപ്പാണോ? നിങ്ങളുടെ പ്രൊഫൈൽ നിലനിൽക്കും, പക്ഷേ പാഠങ്ങളും XP-യും ആദ്യം മുതൽ തുടങ്ങും.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    onResetGameProgressOnly();
                    onClose();
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
                >
                  അതെ, ഗെയിം റീസെറ്റ് ചെയ്യാം
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetGame(false)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-200 text-slate-800 text-xs font-black cursor-pointer"
                >
                  റദ്ദാക്കാം
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Deep Factory Wipe & Cache Purger */}
      <div className="rounded-xl border-2 border-rose-400 dark:border-rose-700 bg-rose-50/85 dark:bg-rose-950/40 p-3.5 space-y-2.5">
        <div className="space-y-0.5">
          <p className="text-xs font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Full Wipe &amp; Clear Cache (പുതിയ അപ്‌ഡേറ്റിനായി എല്ലാം ഡിലീറ്റ് ചെയ്യുക)</span>
          </p>
          <p className="text-[11px] font-semibold text-rose-800/90 dark:text-rose-300/90 leading-snug">
            പഴയ കാഷ്, Service Worker, IndexedDB, പ്രൊഫൈൽ, നോട്ടിഫിക്കേഷനുകൾ, സെറ്റിംഗ്സ് എന്നിവ പൂർണ്ണമായും മായ്ച്ച് പുതിയ അപ്‌ഡേറ്റ് ക്ലീനായി ലോഡ് ചെയ്യും.
          </p>
        </div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setConfirmDelete(true);
            }}
            className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white border border-rose-500 text-xs font-black cursor-pointer shadow-sm"
          >
            🗑️ Full Wipe &amp; Clear Cache (പുതിയ അപ്‌ഡേറ്റിനായി എല്ലാം ഡിലീറ്റ് ചെയ്യുക)
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-rose-900 dark:text-rose-200">
              ഉറപ്പാണോ? .skbkp ബാക്കപ്പ് ഇല്ലാതെ പ്രൊഫൈലും പുരോഗതിയും തിരികെ ലഭിക്കില്ല. എല്ലാ കാഷും മായ്ച്ച് ആപ്പ് റീലോഡ് ആകും.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={wipingAllNow}
                onClick={async () => {
                  setWipingAllNow(true);
                  sound.playError();
                  await performFullSiteDataHardReset(() => {
                    resetLiveNotificationBusMemory();
                    onDeleteAllProfileData?.();
                  });
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {wipingAllNow ? 'മായ്ക്കുന്നു... കാത്തിരിക്കൂ' : '✓ അതെ, എല്ലാം ഡിലീറ്റ് ചെയ്ത് റീലോഡ് ചെയ്യൂ'}
              </button>
              <button
                type="button"
                disabled={wipingAllNow}
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer"
              >
                റദ്ദാക്കാം
              </button>
            </div>
          </div>
        )}
      </div>
    </SettingsAccordionSection>
  );
};
