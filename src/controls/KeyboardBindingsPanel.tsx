import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Keyboard, RotateCcw } from 'lucide-react';
import { sound } from '../audio/ui-sfx/sound';
import {
  KEYBINDING_CATEGORIES,
  KEYBINDING_DEFINITIONS,
  KEYBINDINGS_UPDATED_EVENT,
  formatKeyDisplay,
  loadKeyBindings,
  normalizeKeyboardEventKey,
  reassignKeyBinding,
  resetKeyBindings,
  saveKeyBindings,
  type KeyActionId,
  type KeyBindingCategory,
  type KeyBindingsMap,
} from './keybindingsStore';

export interface KeyboardBindingsPanelProps {
  /** 'adaptive' follows app light/dark theme (SettingsHubModal); 'hud_dark' fits the dark in-game overlay */
  surface?: 'adaptive' | 'hud_dark';
  /** Optional toast callback for SettingsHubModal / HUD notifications */
  onNotice?: (message: string) => void;
}

const IGNORED_MODIFIER_ONLY_KEYS = new Set(['meta', 'os', 'capslock', 'numlock', 'scrolllock', 'dead']);

export const KeyboardBindingsPanel: React.FC<KeyboardBindingsPanelProps> = ({
  surface = 'adaptive',
  onNotice,
}) => {
  const [bindings, setBindings] = useState<KeyBindingsMap>(() => loadKeyBindings());
  const [activeCategory, setActiveCategory] = useState<KeyBindingCategory>('steering');
  const [listeningActionId, setListeningActionId] = useState<KeyActionId | null>(null);
  const [banner, setBanner] = useState<{ kind: 'info' | 'swap' | 'ok'; text: string } | null>(null);

  useEffect(() => {
    const syncFromStore = () => setBindings(loadKeyBindings());
    window.addEventListener(KEYBINDINGS_UPDATED_EVENT, syncFromStore);
    return () => window.removeEventListener(KEYBINDINGS_UPDATED_EVENT, syncFromStore);
  }, []);

  // Capture-phase key listener while listening for a new binding so game shortcuts don't fire
  useEffect(() => {
    if (!listeningActionId) return;

    const handleCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') {
        e.stopImmediatePropagation();
      }

      const key = normalizeKeyboardEventKey(e);
      if (!key || IGNORED_MODIFIER_ONLY_KEYS.has(key)) return;

      if (key === 'escape') {
        setListeningActionId(null);
        setBanner(null);
        return;
      }

      const current = loadKeyBindings();
      const { nextMap, swappedWith, previousKey } = reassignKeyBinding(
        current,
        listeningActionId,
        key
      );
      setBindings(nextMap);
      saveKeyBindings(nextMap);
      sound.playPop();
      setListeningActionId(null);

      const newLabel = formatKeyDisplay(key);
      if (swappedWith) {
        const msg = `'${newLabel}' കീ '${swappedWith.labelMl}'-ൽ നിന്ന് മാറ്റി '${formatKeyDisplay(
          previousKey
        )}' കീയുമായി കൈമാറി (Swapped).`;
        setBanner({ kind: 'swap', text: msg });
        onNotice?.(msg);
      } else {
        const msg = `കീ '${newLabel}' സേവ് ചെയ്തു.`;
        setBanner({ kind: 'ok', text: msg });
      }
    };

    window.addEventListener('keydown', handleCaptureKey, { capture: true });
    return () => window.removeEventListener('keydown', handleCaptureKey, { capture: true });
  }, [listeningActionId, onNotice]);

  const visibleDefs = useMemo(
    () => KEYBINDING_DEFINITIONS.filter((d) => d.category === activeCategory),
    [activeCategory]
  );

  const isHudDark = surface === 'hud_dark';

  return (
    <div className="space-y-2.5">
      {/* Compact Instruction + Category Tabs */}
      <p
        className={`text-[11px] font-semibold leading-snug ${
          isHudDark ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
        }`}
      >
        ഡെസ്ക്ടോപ്പ് / ലാപ്ടോപ്പ് കീബോർഡിൽ ഓരോ ആക്ഷനും ഇഷ്ടമുള്ള കീ തിരഞ്ഞെടുക്കാം. ഓൺ-സ്ക്രീൻ ബട്ടണുകൾ മറച്ചാലും ഈ കീകൾ പ്രവർത്തിക്കും.
      </p>

      {/* 4 Clean Category Tabs (No Long-Scrolling Clutter) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {KEYBINDING_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setListeningActionId(null);
                setActiveCategory(cat.id);
              }}
              className={`min-h-[34px] px-2 rounded-xl border text-[11px] font-black transition-colors cursor-pointer truncate ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-600'
                  : isHudDark
                  ? 'bg-slate-800/90 text-slate-200 border-slate-700 hover:border-emerald-500/60'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              {cat.shortMl}
            </button>
          );
        })}
      </div>

      {/* Live Listening Prompt */}
      {listeningActionId && (
        <div
          className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs font-black ${
            isHudDark
              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
              : 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-950 dark:text-amber-100'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <Keyboard className="w-4 h-4 shrink-0 animate-pulse" />
            <span className="truncate">ഏതെങ്കിലും കീ അമർത്തുക... (Press any key · Esc = ക്യാൻസൽ)</span>
          </span>
          <button
            type="button"
            onClick={() => setListeningActionId(null)}
            className="px-2 py-0.5 rounded-lg bg-slate-900/80 text-white text-[10px] font-black cursor-pointer shrink-0"
          >
            ക്യാൻസൽ
          </button>
        </div>
      )}

      {/* Duplicate Key Swap / Saved Feedback Banner */}
      {banner && !listeningActionId && (
        <div
          className={`rounded-xl border px-3 py-2 flex items-start gap-2 text-[11px] font-bold leading-snug ${
            banner.kind === 'swap'
              ? isHudDark
                ? 'bg-amber-500/15 border-amber-400/70 text-amber-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100'
              : isHudDark
              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100'
          }`}
        >
          {banner.kind === 'swap' ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
          ) : (
            <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Action Rows for Selected Category */}
      <div className="space-y-1.5 max-h-[270px] overflow-y-auto pr-0.5">
        {visibleDefs.map((def) => {
          const entry = bindings[def.id] ?? { key: def.defaultKey, enabled: true };
          const isListening = listeningActionId === def.id;
          return (
            <div
              key={def.id}
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                isHudDark
                  ? 'bg-slate-950/85 border-slate-800'
                  : 'bg-slate-50/90 dark:bg-slate-800/75 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-xs font-black truncate ${
                    !entry.enabled
                      ? 'text-slate-400 dark:text-slate-500 line-through'
                      : isHudDark
                      ? 'text-slate-100'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {def.labelMl}
                </p>
                <p
                  className={`text-[10px] font-semibold truncate ${
                    isHudDark ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {def.labelEn}
                  {def.defaultArrowFallback && entry.key === def.defaultKey
                    ? ` · ${formatKeyDisplay(def.defaultArrowFallback)}`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setBanner(null);
                    setListeningActionId(isListening ? null : def.id);
                  }}
                  aria-label={`${def.labelMl} കീ മാറ്റുക`}
                  className={`min-w-[64px] min-h-[32px] px-2.5 rounded-lg text-[11px] font-black border transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-amber-400 text-slate-950 border-amber-200 animate-pulse'
                      : isHudDark
                      ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border-slate-600'
                      : 'bg-white dark:bg-slate-900 hover:border-emerald-500 text-emerald-800 dark:text-emerald-300 border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {isListening ? 'കീ...' : formatKeyDisplay(entry.key)}
                </button>

                <button
                  type="button"
                  aria-pressed={entry.enabled}
                  aria-label={`${def.labelMl} ${entry.enabled ? 'ഓൺ' : 'ഓഫ്'}`}
                  onClick={() => {
                    sound.playClick();
                    const next: KeyBindingsMap = {
                      ...bindings,
                      [def.id]: { ...entry, enabled: !entry.enabled },
                    };
                    setBindings(next);
                    saveKeyBindings(next);
                  }}
                  className={`min-h-[32px] px-2 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                    entry.enabled
                      ? isHudDark
                        ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/60'
                        : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                      : isHudDark
                      ? 'bg-slate-900 text-slate-500 border-slate-700'
                      : 'bg-slate-200/80 dark:bg-slate-900 text-slate-500 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {entry.enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reset to Default Keys Button */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          setListeningActionId(null);
          const fresh = resetKeyBindings();
          setBindings(fresh);
          const msg = 'എല്ലാ കീബോർഡ് കീകളും ഡിഫോൾട്ടിലേക്ക് റീസെറ്റ് ചെയ്തു.';
          setBanner({ kind: 'ok', text: msg });
          onNotice?.(msg);
        }}
        className={`w-full min-h-[38px] rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
          isHudDark
            ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
            : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100'
        }`}
      >
        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
        <span>ഡിഫോൾട്ട് കീകൾ റീസെറ്റ് (Reset to Default Keys)</span>
      </button>
    </div>
  );
};
