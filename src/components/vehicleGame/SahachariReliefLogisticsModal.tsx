import React, { useState } from 'react';
import { CheckCircle2, Compass, Package, Play, ShieldAlert, X } from 'lucide-react';
import type { FreeRoamInstitutionMission } from './careerCampaignConfig';

export interface SahachariKitPackingModalProps {
  open: boolean;
  medicineCollected: boolean;
  onCompletePacking: (packedBoxes: number) => void;
  onClose: () => void;
}

const RELIEF_ITEMS = [
  { id: 'medicine', labelMl: 'ആശുപത്രി മെഡിക്കൽ കിറ്റ് (മരുന്നുകൾ)', icon: '💊' },
  { id: 'food', labelMl: 'ഭക്ഷ്യ പാക്കറ്റുകൾ (അരി & ഉണക്കഭക്ഷണം)', icon: '🍱' },
  { id: 'water', labelMl: 'ശുദ്ധമായ കുടിവെള്ള കുപ്പികൾ', icon: '💧' },
  { id: 'blankets', labelMl: 'വസ്ത്രങ്ങളും ബ്ലാങ്കറ്റുകളും', icon: '🧺' },
] as const;

export const SahachariKitPackingModal: React.FC<SahachariKitPackingModalProps> = ({
  open,
  medicineCollected,
  onCompletePacking,
  onClose,
}) => {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const allChecked = RELIEF_ITEMS.every((it) => checked[it.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-emerald-400/50 bg-slate-900 text-white p-5 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-emerald-400">
              സഹചാരി / വിഖായ റിലീഫ് സെന്റർ
            </p>
            <h3 className="text-base sm:text-lg font-black leading-tight mt-0.5">
              പ്രളയ ദുരിതാശ്വാസ കിറ്റ് പാക്കിംഗ്
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 inline-flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!medicineCollected && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-950/40 p-3 flex items-start gap-2 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <span>
              ആശുപത്രിയിൽ നിന്നുള്ള മെഡിക്കൽ കിറ്റ് ഇനിയും ശേഖരിച്ചിട്ടില്ല — എങ്കിലും സഹചാരി സ്റ്റോക്കിൽ നിന്ന്
              അടിസ്ഥാന കിറ്റുകൾ പാക്ക് ചെയ്യാം.
            </span>
          </div>
        )}

        <p className="text-xs text-slate-300 leading-relaxed">
          ഓരോ വസ്തുവും തൊട്ട് കോംപാക്റ്റ് റിലീഫ് ബോക്സുകളിലേക്ക് പാക്ക് ചെയ്യൂ. തുടർന്ന് ഇവ ജീപ്പിൽ കയറ്റി
          ഹെലിപാഡിലും ബോട്ട് ജെട്ടിയിലും എത്തിക്കണം.
        </p>

        <div className="space-y-2">
          {RELIEF_ITEMS.map((item) => {
            const done = Boolean(checked[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                }
                className={`w-full min-h-[46px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  done
                    ? 'border-emerald-500 bg-emerald-950/70 text-emerald-100'
                    : 'border-slate-700 bg-slate-800/80 hover:border-emerald-400 text-slate-100'
                }`}
              >
                <span className="text-xs sm:text-sm font-bold flex items-center gap-2">
                  <span>{item.icon}</span>
                  <span>{item.labelMl}</span>
                </span>
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    done ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!allChecked}
          onClick={() => {
            onCompletePacking(10);
            setChecked({});
          }}
          className={`w-full min-h-[46px] rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 transition-colors ${
            allChecked
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>10 റിലീഫ് ബോക്സുകൾ ജീപ്പിൽ കയറ്റൂ</span>
        </button>
      </div>
    </div>
  );
};

export interface FreeRoamMissionPromptModalProps {
  mission: FreeRoamInstitutionMission | null;
  onAccept: (mission: FreeRoamInstitutionMission) => void;
  onIgnore: () => void;
}

export const FreeRoamMissionPromptModal: React.FC<FreeRoamMissionPromptModalProps> = ({
  mission,
  onAccept,
  onIgnore,
}) => {
  if (!mission) return null;

  return (
    <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-3 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-sky-400/50 bg-slate-950/95 text-white p-4 shadow-2xl space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-sky-400">
              {mission.institutionMl} · ഓപ്ഷണൽ മിഷൻ
            </p>
            <h4 className="text-sm sm:text-base font-black leading-snug mt-0.5">
              {mission.titleMl}
            </h4>
          </div>
          <span className="text-xs font-bold text-amber-300 tabular-nums shrink-0">
            +{mission.rewardXp} XP
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">{mission.descriptionMl}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAccept(mission)}
            className="min-h-[42px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>മിഷൻ തുടങ്ങൂ</span>
          </button>
          <button
            type="button"
            onClick={onIgnore}
            className="min-h-[42px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>ഫ്രീ റോം തുടരാം</span>
          </button>
        </div>
      </div>
    </div>
  );
};
