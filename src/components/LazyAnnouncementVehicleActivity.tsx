import React, { Suspense, useState } from 'react';
import { GameLoadingProgressCard } from './GameLoadingProgressCard';
import type { AnnouncementVehicleActivityProps } from './AnnouncementVehicleGame';

export type { AnnouncementVehicleActivityProps };

// Strictly on-demand lazy chunk — keeps Three.js + 3D scenes completely OUT of the initial app shell!
const LazyAnnouncementVehicleGame = React.lazy(() =>
  import('./AnnouncementVehicleGame').then((mod) => ({
    default: mod.AnnouncementVehicleActivity,
  }))
);

export const AnnouncementVehicleActivity: React.FC<AnnouncementVehicleActivityProps> = (props) => {
  const [retryKey, setRetryKey] = useState(0);

  return (
    <Suspense
      fallback={
        <GameLoadingProgressCard
          titleMl="SKSSF മഹല്ല് 3D വേൾഡ്"
          estimatedSeconds={6}
          onRetry={() => setRetryKey((k) => k + 1)}
        />
      }
    >
      <LazyAnnouncementVehicleGame key={retryKey} {...props} />
    </Suspense>
  );
};
