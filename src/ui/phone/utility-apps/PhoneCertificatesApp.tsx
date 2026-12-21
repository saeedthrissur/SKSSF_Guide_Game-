import React from 'react';
import { Award } from 'lucide-react';

export const PhoneCertificatesApp: React.FC<{
  playerNameMl: string;
  earnedCertificatesMl: string[];
}> = ({ playerNameMl, earnedCertificatesMl }) => {
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div>
        <h3 className="text-sm font-black">സർട്ടിഫിക്കറ്റ് വാലറ്റ്</h3>
        <p className="text-[10px] text-amber-300 font-bold">പഠിതാവ്: {playerNameMl}</p>
      </div>
      <div className="space-y-2">
        {earnedCertificatesMl.map((cert, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950/60 border-2 border-amber-400/60 p-3 space-y-1.5 shadow"
          >
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="text-xs font-black text-white">{cert}</div>
            </div>
            <div className="text-[10px] text-emerald-200">
              SKSSF ഗൈഡ് ഗെയിം — {playerNameMl}-ന് നൽകിയ ഔദ്യോഗിക പ്രശംസാപത്രം. (മെസ്സേജിൽ ഫയലായി പങ്കുവെക്കാം)
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
