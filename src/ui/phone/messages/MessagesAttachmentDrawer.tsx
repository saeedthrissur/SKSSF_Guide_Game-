import React from 'react';
import { FileText, Image as ImageIcon, MapPin, X } from 'lucide-react';
import type {
  PhoneGalleryItem,
  SharedGameFilePayload,
  WorldAudioRecording,
} from '../phoneTypes';

const SAMPLE_TEXTBOOK_FILES: readonly SharedGameFilePayload[] = [
  {
    id: 'tb_fiqh',
    category: 'textbook',
    titleMl: 'ഫിഖ്ഹ് & ആദാബ് പഠനക്കുറിപ്പ്',
    subtitleMl: 'മദ്രസ പാഠപുസ്തകം · അധ്യായം 1–4',
  },
  {
    id: 'tb_history',
    category: 'textbook',
    titleMl: 'സമസ്ത & മലബാർ വിജ്ഞാന ചരിത്രം',
    subtitleMl: 'SKSSF പഠന കൂട്ടായ്മ റഫറൻസ്',
  },
  {
    id: 'vn_dua_travel',
    category: 'voice_note',
    titleMl: 'യാത്രാ ദിക്ർ & അർത്ഥം (ശബ്ദക്കുറിപ്പ്)',
    subtitleMl: 'تَشْكِيلْ + മലയാളം അർത്ഥം',
  },
];

export interface MessagesAttachmentDrawerProps {
  plusTab: 'gallery' | 'files' | 'location';
  onChangeTab: (tab: 'gallery' | 'files' | 'location') => void;
  onClose: () => void;
  galleryItems: PhoneGalleryItem[];
  onSendGalleryItem: (item: PhoneGalleryItem) => void;
  earnedCertificatesMl: string[];
  worldAudioFiles: WorldAudioRecording[];
  onSendFile: (file: SharedGameFilePayload) => void;
  currentLocationMl: string;
  playerX: number;
  playerZ: number;
  locationQuery: string;
  onChangeLocationQuery: (q: string) => void;
  searchablePlaces: Array<{ id: string; labelMl: string; subMl: string; x: number; z: number }>;
  onSendLocation: (labelMl: string, x: number, z: number) => void;
}

export const MessagesAttachmentDrawer: React.FC<MessagesAttachmentDrawerProps> = ({
  plusTab,
  onChangeTab,
  onClose,
  galleryItems,
  onSendGalleryItem,
  earnedCertificatesMl,
  worldAudioFiles,
  onSendFile,
  currentLocationMl,
  playerX,
  playerZ,
  locationQuery,
  onChangeLocationQuery,
  searchablePlaces,
  onSendLocation,
}) => {
  return (
    <div className="border-t border-slate-700 bg-slate-900 p-2.5 max-h-52 overflow-y-auto space-y-2 shrink-0">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {(
            [
              { id: 'gallery', label: 'ചിത്രം / വീഡിയോ', icon: ImageIcon },
              { id: 'files', label: 'ഫയൽ', icon: FileText },
              { id: 'location', label: 'ലൊക്കേഷൻ', icon: MapPin },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                  plusTab === t.id ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {plusTab === 'gallery' && (
        <div className="space-y-1.5">
          {galleryItems.length === 0 ? (
            <div className="text-[11px] text-slate-400 py-2">
              ഗാലറിയിൽ ചിത്രങ്ങളില്ല. ക്യാമറ ആപ്പിൽ 3D ദൃശ്യം എടുക്കൂ!
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {galleryItems.slice(0, 9).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSendGalleryItem(item)}
                  className="rounded-lg overflow-hidden border border-slate-700 hover:border-emerald-400 bg-slate-950 text-left cursor-pointer"
                >
                  <img src={item.dataUrl} alt={item.captionMl} className="w-full h-14 object-cover" />
                  <div className="px-1 py-0.5 text-[8.5px] font-bold text-slate-300 truncate">
                    {item.album === 'camera' ? 'ക്യാമറ' : 'ചാറ്റ്'} · {item.kind === 'video' ? 'വീഡിയോ' : 'ചിത്രം'}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {plusTab === 'files' && (
        <div className="space-y-1.5">
          {earnedCertificatesMl.map((cert, i) => (
            <button
              key={`cert_${i}`}
              type="button"
              onClick={() =>
                onSendFile({
                  id: `cert_${i}`,
                  category: 'certificate',
                  titleMl: cert,
                  subtitleMl: 'SKSSF ഗൈഡ് ഗെയിം സർട്ടിഫിക്കറ്റ്',
                })
              }
              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-amber-200 cursor-pointer"
            >
              🏆 {cert}
            </button>
          ))}
          {worldAudioFiles.map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() =>
                onSendFile({
                  id: rec.id,
                  category: 'world_audio',
                  titleMl: rec.titleMl,
                  subtitleMl: `3D ലോക ശബ്ദം · 0:${String(rec.durationSec).padStart(2, '0')}`,
                })
              }
              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-sky-200 cursor-pointer"
            >
              🎧 {rec.titleMl}
            </button>
          ))}
          {SAMPLE_TEXTBOOK_FILES.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => onSendFile(tb)}
              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-emerald-200 cursor-pointer"
            >
              📘 {tb.titleMl}
            </button>
          ))}
        </div>
      )}

      {plusTab === 'location' && (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onSendLocation(`എന്റെ ഇപ്പോഴത്തെ സ്ഥലം (${currentLocationMl})`, playerX, playerZ)}
            className="w-full text-left px-2.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[11px] font-black text-emerald-200 cursor-pointer"
          >
            📍 ഇപ്പോഴത്തെ 3D ലൊക്കേഷൻ പിൻ അയക്കൂ ({currentLocationMl})
          </button>
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => onChangeLocationQuery(e.target.value)}
            placeholder="മലബാർ സ്ഥലങ്ങൾ തിരയൂ..."
            className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-[11px] text-white"
          />
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {searchablePlaces.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSendLocation(p.labelMl, p.x, p.z)}
                className="w-full text-left px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10.5px] font-bold text-slate-200 cursor-pointer"
              >
                📍 {p.labelMl}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
