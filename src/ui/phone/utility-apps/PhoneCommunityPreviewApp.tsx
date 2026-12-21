import React from 'react';
import { Users } from 'lucide-react';

export const PhoneCommunityPreviewApp: React.FC = () => {
  const posts = [
    {
      author: 'സൽമാൻ മലബാർ (പഠന കൂട്ടായ്മ)',
      time: '10 മിനിറ്റ് മുമ്പ്',
      body: 'അൽബിർ പ്രീ-സ്കൂൾ പൂന്തോട്ട ശുചീകരണം പൂർത്തിയായി! പുതിയ പഠിതാക്കൾക്ക് സ്വാഗതം.',
    },
    {
      author: 'റാഷിദ് പൊന്മല (സഹചാരി സേവനം)',
      time: '45 മിനിറ്റ് മുമ്പ്',
      body: 'കുന്നുമ്മൽ ഭാഗത്ത് സഹചാരി പല്ലിയേറ്റീവ് വാൻ സേവനം ഇന്ന് സൗജന്യമായി ലഭ്യമാണ്.',
    },
    {
      author: 'ഇർഫാൻ കുന്നുമ്മൽ',
      time: '2 മണിക്കൂർ മുമ്പ്',
      body: 'ഇൻഡസ്ട്രിയൽ ഏരിയ വഴിയുള്ള പുതിയ ബസ് ടൈംടേബിൾ ഫോണിൽ അപ്ഡേറ്റ് ചെയ്തിട്ടുണ്ട്.',
    },
  ];
  return (
    <div className="flex flex-col h-full bg-slate-950 text-white p-3 space-y-2.5 overflow-y-auto">
      <div>
        <h3 className="text-sm font-black flex items-center gap-1.5">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>പഠന കൂട്ടായ്മ പ്രിവ്യൂ</span>
        </h3>
        <p className="text-[10px] text-slate-400">മലബാർ പഠന കൂട്ടായ്മയിലെ പുതിയ വിവരങ്ങൾ</p>
      </div>
      <div className="space-y-2">
        {posts.map((p, idx) => (
          <div key={idx} className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-black text-emerald-300">{p.author}</span>
              <span className="text-slate-400">{p.time}</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{p.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
