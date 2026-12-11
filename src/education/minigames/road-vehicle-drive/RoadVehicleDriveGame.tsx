import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { sound } from '../../../audio/ui-sfx/sound';
import { narrator } from '../../../audio/malayalam-narrator/narrator';
import { useGameFullscreen } from '../../../components/GameFullscreenShell';
import { GameShatterLives } from '../../../components/GameLivesHud';
import { GameBrakePedal, GameGasPedal, InStageFailOverlay, MiniOfficialFlagSvg } from '../shared/sceneUiControls';
import type { RoadVehicleConfig } from '../scene-configs/types';

/* ============================================================================
 * ENGINE 2: ANIMATED ROAD VEHICLE DRIVING GAME (CAR / BUS / VAN / BIKE / TRUCK / AMBULANCE)
 *   - Tall, spacious scenic highway (scales even larger in full-screen!)
 *   - 100% reliable CSS left-% driving animation (never freezes on mobile or desktop!)
 *   - Detailed sculpted Kerala Car, Tour Bus, Viqaya Ambulance, Relief Van/Truck & Bicycle
 *   - 1-tap drive directly to next stop OR tap the glowing roadside stop itself!
 * ========================================================================== */
const DetailedVehicleSvg: React.FC<{
  vehicleType: RoadVehicleConfig['vehicleType'];
  driving: boolean;
  evening: boolean;
}> = ({ vehicleType, driving, evening }) => {
  const wheelAnim = driving ? { rotate: 360 } : { rotate: 0 };
  const wheelTrans = driving
    ? { duration: 0.45, repeat: Infinity, ease: 'linear' as const }
    : { duration: 0.25 };

  if (vehicleType === 'bicycle') {
    return (
      <svg viewBox="0 0 180 115" className="w-full h-auto drop-shadow-lg" aria-label="വിദ്യാർത്ഥി സൈക്കിൾ">
        <ellipse cx="90" cy="106" rx="64" ry="6" fill="#0F172A" opacity="0.28" />
        {/* Upright SKSSF Flag streaming BACKWARD (left) as bicycle moves forward */}
        <line x1="54" y1="8" x2="54" y2="68" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="54" cy="7" r="3" fill="#FACC15" />
        <MiniOfficialFlagSvg
          x={8}
          y={9}
          width={46}
          height={28}
          variant="skssf"
          flyDirection="left"
          windSpeed={driving ? 'fast' : 'idle'}
        />
        {/* Rider */}
        <circle cx="94" cy="30" r="11" fill="#FDE68A" stroke="#78350F" strokeWidth="2" />
        <path d="M84 26 Q94 14 104 26 Z" fill="#FFFFFF" stroke="#065F46" strokeWidth="1.5" />
        <path d="M86 42 L104 42 L100 68 L82 68 Z" fill="#059669" stroke="#064E3B" strokeWidth="2" />
        <line x1="100" y1="48" x2="122" y2="54" stroke="#FDE68A" strokeWidth="5" strokeLinecap="round" />
        {/* Frame */}
        <line x1="48" y1="84" x2="88" y2="62" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
        <line x1="88" y1="62" x2="132" y2="84" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
        <line x1="88" y1="62" x2="80" y2="84" stroke="#0369A1" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="48" y1="84" x2="80" y2="84" stroke="#0369A1" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="120" y1="48" x2="132" y2="84" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
        <line x1="114" y1="48" x2="128" y2="48" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
        {/* Spoked Wheels */}
        {[48, 132].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 84)`}>
            <circle cx="0" cy="0" r="20" fill="none" stroke="#0F172A" strokeWidth="5" />
            <circle cx="0" cy="0" r="15" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
            <motion.g animate={wheelAnim} transition={wheelTrans} style={{ transformOrigin: '0px 0px' }}>
              <line x1="0" y1="-18" x2="0" y2="18" stroke="#94A3B8" strokeWidth="2" />
              <line x1="-18" y1="0" x2="18" y2="0" stroke="#94A3B8" strokeWidth="2" />
            </motion.g>
            <circle cx="0" cy="0" r="4" fill="#FACC15" />
          </g>
        ))}
      </svg>
    );
  }

  if (vehicleType === 'bus') {
    return (
      <svg viewBox="0 0 220 120" className="w-full h-auto drop-shadow-xl" aria-label="SKSSF യാത്രാ ബസ്">
        <ellipse cx="105" cy="111" rx="88" ry="7" fill="#0F172A" opacity="0.3" />
        {/* Headlight glow */}
        <polygon points="196,76 220,64 220,98 196,88" fill="#FEF08A" opacity={evening ? 0.65 : 0.35} />
        {/* Upright SKSSF Flag streaming BACKWARD (left) as bus drives forward */}
        <line x1="176" y1="5" x2="176" y2="38" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="176" cy="4.5" r="3" fill="#FACC15" />
        <MiniOfficialFlagSvg
          x={130}
          y={6}
          width={46}
          height={28}
          variant="skssf"
          flyDirection="left"
          windSpeed={driving ? 'fast' : 'idle'}
        />
        {/* Bus Body */}
        <rect x="14" y="34" width="184" height="62" rx="12" fill="#FFFFFF" stroke="#065F46" strokeWidth="3" />
        <rect x="16" y="74" width="180" height="10" fill="#0284C7" />
        <rect x="16" y="84" width="180" height="11" rx="3" fill="#059669" />
        {/* Roof AC Pod */}
        <rect x="64" y="26" width="64" height="9" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
        {/* Windows */}
        {[24, 58, 92, 126].map((wx) => (
          <rect key={wx} x={wx} y="43" width="28" height="22" rx="4" fill="#BAE6FD" stroke="#0369A1" strokeWidth="2" />
        ))}
        <path d="M162 43 L188 43 Q194 43 194 50 L194 67 L162 67 Z" fill="#7DD3FC" stroke="#0369A1" strokeWidth="2" />
        {/* Headlight & Tail light */}
        <rect x="192" y="76" width="8" height="12" rx="2" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        <rect x="12" y="76" width="6" height="12" rx="2" fill="#EF4444" />
        {/* Wheels */}
        {[54, 158].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 96)`}>
            <circle cx="0" cy="0" r="15" fill="#0F172A" stroke="#334155" strokeWidth="3" />
            <circle cx="0" cy="0" r="8" fill="#E2E8F0" />
            <motion.g animate={wheelAnim} transition={wheelTrans} style={{ transformOrigin: '0px 0px' }}>
              <line x1="0" y1="-8" x2="0" y2="8" stroke="#475569" strokeWidth="2.5" />
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#475569" strokeWidth="2.5" />
            </motion.g>
            <circle cx="0" cy="0" r="3.5" fill="#059669" />
          </g>
        ))}
      </svg>
    );
  }

  if (vehicleType === 'ambulance' || vehicleType === 'van' || vehicleType === 'truck') {
    const isAmb = vehicleType === 'ambulance';
    const isTruck = vehicleType === 'truck';
    const bodyFill = isAmb ? '#FFFFFF' : isTruck ? '#F59E0B' : '#ECFDF5';
    const strokeCol = isAmb ? '#0F766E' : isTruck ? '#92400E' : '#065F46';
    return (
      <svg viewBox="0 0 215 120" className="w-full h-auto drop-shadow-xl" aria-label="സേവന വാഹനം">
        <ellipse cx="102" cy="111" rx="82" ry="7" fill="#0F172A" opacity="0.3" />
        <polygon points="190,74 215,60 215,96 190,86" fill="#FEF08A" opacity={evening ? 0.7 : 0.38} />
        {/* Upright SKSSF Flag streaming BACKWARD (left) as van/ambulance drives forward */}
        <line x1="168" y1="5" x2="168" y2="54" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
        <circle cx="168" cy="4.5" r="3" fill="#FACC15" />
        <MiniOfficialFlagSvg
          x={122}
          y={6}
          width={46}
          height={28}
          variant="skssf"
          flyDirection="left"
          windSpeed={driving ? 'fast' : 'idle'}
        />
        {/* Flashing Beacon for Ambulance */}
        {isAmb && (
          <motion.rect
            x="92"
            y="24"
            width="24"
            height="10"
            rx="4"
            fill="#EF4444"
            animate={{ opacity: [1, 0.35, 1] }}
            transition={{ duration: 0.45, repeat: Infinity }}
          />
        )}
        {/* Body */}
        <path
          d="M16 92 L16 40 Q16 32 26 32 L130 32 Q144 32 152 44 L168 60 L186 64 Q194 66 194 76 L194 92 Q194 97 186 97 L24 97 Q16 97 16 92 Z"
          fill={bodyFill}
          stroke={strokeCol}
          strokeWidth="3"
        />
        {/* Stripes */}
        <rect x="18" y="75" width="174" height="9" fill="#0284C7" />
        <rect x="18" y="84" width="174" height="11" fill="#16A34A" />
        {/* Cabin windshield */}
        <path d="M132 40 L146 40 L163 60 L132 60 Z" fill="#7DD3FC" stroke="#0369A1" strokeWidth="2" />
        {/* Side window or Medical Cross */}
        {isAmb ? (
          <g>
            <rect x="64" y="47" width="28" height="8" rx="2" fill="#DC2626" />
            <rect x="74" y="37" width="8" height="28" rx="2" fill="#DC2626" />
          </g>
        ) : (
          <rect x="28" y="42" width="90" height="24" rx="5" fill="#E0F2FE" stroke={strokeCol} strokeWidth="2" />
        )}
        <rect x="188" y="73" width="8" height="12" rx="2" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        <rect x="13" y="73" width="6" height="12" rx="2" fill="#EF4444" />
        {/* Spinning Wheels */}
        {[56, 152].map((cx) => (
          <g key={cx} transform={`translate(${cx}, 97)`}>
            <circle cx="0" cy="0" r="15" fill="#0F172A" stroke="#334155" strokeWidth="3" />
            <circle cx="0" cy="0" r="8" fill="#E2E8F0" />
            <motion.g animate={wheelAnim} transition={wheelTrans} style={{ transformOrigin: '0px 0px' }}>
              <line x1="0" y1="-8" x2="0" y2="8" stroke="#475569" strokeWidth="2.5" />
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#475569" strokeWidth="2.5" />
            </motion.g>
            <circle cx="0" cy="0" r="3.5" fill="#059669" />
          </g>
        ))}
      </svg>
    );
  }

  // DEFAULT ('car' & 'scooter'): GLOSSY KERALA SKSSF CAR / SEDAN (Unmistakable, bright, crisp!)
  return (
    <svg viewBox="0 0 220 120" className="w-full h-auto drop-shadow-xl" aria-label="SKSSF കാർ">
      <defs>
        <linearGradient id="carBodyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="carGlassGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="104" cy="110" rx="84" ry="7" fill="#0F172A" opacity="0.34" />

      {/* Bright Headlight Cone */}
      <polygon
        points="192,75 220,58 220,99 192,89"
        fill="#FEF08A"
        opacity={evening ? 0.72 : 0.35}
      />

      {/* Straight Upright Flagpole on Hood + Official SKSSF Flag streaming BACKWARD (left) */}
      <line x1="172" y1="5" x2="172" y2="62" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
      <circle cx="172" cy="4.5" r="3.5" fill="#FACC15" />
      <MiniOfficialFlagSvg
        x={126}
        y={6}
        width={46}
        height={28}
        variant="skssf"
        flyDirection="left"
        windSpeed={driving ? 'fast' : 'idle'}
      />

      {/* Sculpted Car Cabin & Hood */}
      <path
        d="M16 88 L18 68 Q20 60 32 58 L52 38 Q62 30 78 30 L124 30 Q138 30 148 40 L166 58 L188 62 Q198 64 198 76 L198 88 Q198 96 188 96 L26 96 Q16 96 16 88 Z"
        fill="url(#carBodyGrad)"
        stroke="#022C22"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Glossy Roof Highlight */}
      <path d="M68 35 L130 35" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

      {/* White & Sky-Blue SKSSF Racing Stripe along Doors */}
      <rect x="20" y="75" width="175" height="6" rx="2" fill="#FFFFFF" opacity="0.95" />
      <rect x="20" y="81" width="175" height="5" rx="2" fill="#0EA5E9" />

      {/* Rear & Front Side Windows + Sloped Windshield */}
      <path d="M56 58 L70 39 L96 39 L96 58 Z" fill="url(#carGlassGrad)" stroke="#064E3B" strokeWidth="2" />
      <path d="M102 39 L132 39 L154 58 L102 58 Z" fill="url(#carGlassGrad)" stroke="#064E3B" strokeWidth="2" />
      {/* Window shine */}
      <line x1="112" y1="42" x2="120" y2="55" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.65" strokeLinecap="round" />

      {/* Door seam & chrome handles */}
      <line x1="99" y1="58" x2="99" y2="93" stroke="#064E3B" strokeWidth="1.8" opacity="0.6" />
      <rect x="74" y="65" width="12" height="3.5" rx="1.5" fill="#FDE68A" />
      <rect x="112" y="65" width="12" height="3.5" rx="1.5" fill="#FDE68A" />

      {/* Side mirror */}
      <ellipse cx="152" cy="59" rx="5.5" ry="3.5" fill="#047857" stroke="#022C22" strokeWidth="1.5" />

      {/* Glowing Headlight & Red Taillight & Chrome Bumpers */}
      <rect x="188" y="69" width="11" height="12" rx="3" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
      <rect x="15" y="69" width="8" height="12" rx="2" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.5" />
      <rect x="184" y="88" width="16" height="6" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
      <rect x="14" y="88" width="15" height="6" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />

      {/* Wheel Arches + Alloy Spinning Wheels */}
      {[56, 152].map((cx) => (
        <g key={cx}>
          <path d={`M${cx - 21} 96 A 21 21 0 0 1 ${cx + 21} 96`} fill="#022C22" />
          <g transform={`translate(${cx}, 96)`}>
            <circle cx="0" cy="0" r="16" fill="#0F172A" stroke="#334155" strokeWidth="3" />
            <circle cx="0" cy="0" r="9.5" fill="#F1F5F9" />
            <motion.g animate={wheelAnim} transition={wheelTrans} style={{ transformOrigin: '0px 0px' }}>
              <line x1="0" y1="-9" x2="0" y2="9" stroke="#334155" strokeWidth="2.5" />
              <line x1="-9" y1="0" x2="9" y2="0" stroke="#334155" strokeWidth="2.5" />
              <line x1="-6.5" y1="-6.5" x2="6.5" y2="6.5" stroke="#64748B" strokeWidth="2" />
              <line x1="6.5" y1="-6.5" x2="-6.5" y2="6.5" stroke="#64748B" strokeWidth="2" />
            </motion.g>
            <circle cx="0" cy="0" r="3.8" fill="#059669" />
          </g>
        </g>
      ))}
    </svg>
  );
};

export const RoadVehicleDriveGame: React.FC<{
  config: RoadVehicleConfig;
  onWin: () => void;
  resetSignal: number;
}> = ({ config, onWin, resetSignal }) => {
  const isFullscreen = useGameFullscreen();
  // Realistic single-approaching-stop state:
  // Initially ONLY the vehicle is visible on the open road (stopX = null).
  // Player presses Accelerator to cruise; after brief open road, Stop #1 approaches smoothly from right (114%)
  // into the glowing Brake Zone beside the vehicle (22%..56%). Player presses Brake + Action button,
  // then Accelerates again so the completed stop glides cleanly off the left (-18%) before Stop #2 appears!
  const [driving, setDriving] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [stopX, setStopX] = useState<number | null>(null);
  const [roadOffset, setRoadOffset] = useState(0);
  const [bgOffset, setBgOffset] = useState(0);
  const [servedStops, setServedStops] = useState<number[]>([]);
  const [missedStops, setMissedStops] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [routeEnded, setRouteEnded] = useState(false);
  const [msg, setMsg] = useState(
    'വലതുവശത്തെ പച്ച പെഡൽ (»») അമർത്തി വണ്ടി ഓടിക്കൂ! സ്റ്റോപ്പ് അടുത്തെത്തുമ്പോൾ ഇടതുവശത്തെ ചുവന്ന ബ്രേക്ക് അമർത്തി നിർത്തൂ!'
  );

  // Smooth 60fps requestAnimationFrame driving physics refs (zero jitter, seamless acceleration & stop!)
  const openRoadSecRef = useRef(0.95);
  const speedRef = useRef(0);
  const stopXRef = useRef<number | null>(null);
  const roadOffsetRef = useRef(0);
  const bgOffsetRef = useRef(0);
  const stateRef = useRef({
    driving: false,
    currentIdx: 0,
    servedStops: [] as number[],
    missedStops: [] as number[],
    routeEnded: false,
  });

  stateRef.current = {
    driving,
    currentIdx,
    servedStops,
    missedStops,
    routeEnded,
  };

  const resetGame = () => {
    setDriving(false);
    setCurrentIdx(0);
    stopXRef.current = null;
    openRoadSecRef.current = 0.9;
    speedRef.current = 0;
    roadOffsetRef.current = 0;
    bgOffsetRef.current = 0;
    setStopX(null);
    setRoadOffset(0);
    setBgOffset(0);
    setServedStops([]);
    setMissedStops([]);
    setScore(0);
    setRouteEnded(false);
    setMsg(
      'വലതുവശത്തെ പച്ച പെഡൽ (»») അമർത്തി വണ്ടി ഓടിക്കൂ! സ്റ്റോപ്പ് അടുത്തെത്തുമ്പോൾ ഇടതുവശത്തെ ചുവന്ന ബ്രേക്ക് അമർത്തി നിർത്തൂ!'
    );
  };

  useEffect(() => {
    resetGame();
  }, [resetSignal, config.title]);

  const activeStop = currentIdx < config.stops.length ? config.stops[currentIdx] : null;
  const isCurrentServed = servedStops.includes(currentIdx);
  const isCurrentMissed = missedStops.includes(currentIdx);
  const inStopZone = stopX !== null && stopX >= 22 && stopX <= 56;
  const canServeNow = !driving && inStopZone && !isCurrentServed && !isCurrentMissed && !routeEnded;
  const won = routeEnded && servedStops.length === config.stops.length && missedStops.length === 0;
  const failed = routeEnded && !won;

  // Silky-smooth 60fps requestAnimationFrame driving physics loop (synchronized road, scenery & stops!)
  useEffect(() => {
    if (routeEnded) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;
      if (s.routeEnded) return;

      // Smooth acceleration (0 -> 1 in ~0.35s) and crisp smooth braking (1 -> 0 in ~0.12s)
      const targetSpeed = s.driving ? 1 : 0;
      const accelRate = s.driving ? 3.2 : 9.0;
      if (speedRef.current < targetSpeed) {
        speedRef.current = Math.min(targetSpeed, speedRef.current + accelRate * dt);
      } else if (speedRef.current > targetSpeed) {
        speedRef.current = Math.max(targetSpeed, speedRef.current - accelRate * dt);
      }

      const spd = speedRef.current;
      if (spd > 0.002) {
        // Synchronized road dashes & distant hills scroll smoothly with zero snapping!
        roadOffsetRef.current = (roadOffsetRef.current + 260 * spd * dt) % 88;
        bgOffsetRef.current = (bgOffsetRef.current + 6.5 * spd * dt) % 50;
        setRoadOffset(roadOffsetRef.current);
        setBgOffset(bgOffsetRef.current);

        // Phase 1: Cruising on open road before next stop enters view
        if (stopXRef.current === null) {
          openRoadSecRef.current -= spd * dt;
          if (openRoadSecRef.current <= 0) {
            openRoadSecRef.current = 0;
            stopXRef.current = 112;
            setStopX(112);
            const upcoming = config.stops[s.currentIdx];
            if (upcoming) {
              setMsg(`👀 മുന്നിൽ “${upcoming.emoji} ${upcoming.label}” വരുന്നു! അടുത്തെത്തുമ്പോൾ ചുവന്ന ബ്രേക്ക് അമർത്തൂ!`);
            }
          }
        } else {
          // Phase 2: Current stop glides smoothly leftward at 31%/sec
          const nextX = stopXRef.current - 31 * spd * dt;

          // Check if player drove right past the stop WITHOUT braking & serving!
          if (
            nextX < 14 &&
            !s.servedStops.includes(s.currentIdx) &&
            !s.missedStops.includes(s.currentIdx)
          ) {
            const missedStop = config.stops[s.currentIdx];
            sound.playError();
            setMissedStops((prev) => (prev.includes(s.currentIdx) ? prev : [...prev, s.currentIdx]));
            setScore((sc) => Math.max(0, sc - 50));
            setMsg(
              `⚠️ അയ്യോ! “${missedStop?.label}” നിർത്താതെ കടന്നുപോയി (-50 മാർക്ക്)! അടുത്ത സ്റ്റോപ്പിൽ ശ്രദ്ധിച്ച് ബ്രേക്ക് അമർത്തൂ!`
            );
          }

          if (nextX <= -16) {
            const nextIdx = s.currentIdx + 1;
            stopXRef.current = null;
            setStopX(null);
            if (nextIdx >= config.stops.length) {
              speedRef.current = 0;
              setDriving(false);
              setRouteEnded(true);
              const allOk = s.servedStops.length === config.stops.length && s.missedStops.length === 0;
              if (allOk) {
                onWin();
              } else {
                sound.playError();
              }
              return;
            } else {
              setCurrentIdx(nextIdx);
              openRoadSecRef.current = 1.05;
              setMsg('🛣️ വാഹനം തുറന്ന റോഡിലൂടെ മുന്നോട്ട് പോകുന്നു... അടുത്ത സ്റ്റോപ്പ് ഉടൻ വരും!');
            }
          } else {
            stopXRef.current = nextX;
            setStopX(nextX);
          }
        }
      }

      if (s.driving || speedRef.current > 0.002) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    if (driving || speedRef.current > 0.002) {
      rafId = window.requestAnimationFrame(step);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [driving, routeEnded, config.stops, onWin]);

  const handleAccelerate = () => {
    sound.unlockAudio();
    if (routeEnded) return;
    if (canServeNow && activeStop) {
      sound.playPop();
      setMsg(`💡 ആദ്യം “${activeStop.actionLabel ?? config.serveLabel}” അമർത്തൂ — അല്ലെങ്കിൽ വീണ്ടും മുന്നോട്ട് അമർത്തിയാൽ സ്റ്റോപ്പ് വിട്ടുപോകും!`);
      // Still allow accelerating if user wants, or click again — let's actually start driving immediately so real physics apply!
    }
    if (!driving) {
      sound.playPop();
      setDriving(true);
      if (stopX === null) {
        setMsg('🚗 വാഹനം യാത്ര തുടങ്ങി! മുന്നിൽ സ്റ്റോപ്പ് പ്രത്യക്ഷപ്പെടുമ്പോൾ “🛑 ബ്രേക്ക്” അമർത്തൂ!');
      } else if (isCurrentServed) {
        setMsg('🚗 ഗംഭീരം! വാഹനം വീണ്ടും സ്റ്റാർട്ട് ചെയ്തു — ഈ സ്റ്റോപ്പ് കടന്ന് അടുത്തതിലേക്ക് നീങ്ങുന്നു...');
      }
    }
  };

  const handleBrake = () => {
    sound.unlockAudio();
    if (routeEnded) return;
    if (driving) {
      setDriving(false);
      sound.playClick();
      if (inStopZone && !isCurrentServed && !isCurrentMissed && activeStop) {
        setMsg(`🛑 കൃത്യമായി നിർത്തി! ഇനി നടുവിലെ ${activeStop.emoji} ബട്ടൺ അമർത്തൂ!`);
      } else if (stopX !== null && stopX > 56) {
        setMsg('🛑 ഇത്തിരി നേരത്തെയാണ് നിർത്തിയത്! പച്ച പെഡൽ (»») അമർത്തി അൽപം കൂടി മുന്നോട്ട് പോകൂ!');
      } else {
        setMsg('🛑 വാഹനം നിർത്തി! മുന്നോട്ട് പോകാൻ പച്ച പെഡൽ (»») അമർത്തൂ.');
      }
    }
  };

  const handleServe = () => {
    sound.unlockAudio();
    if (!canServeNow || !activeStop) return;
    const nextServed = [...servedStops, currentIdx];
    setServedStops(nextServed);
    setScore((sc) => sc + 100);
    sound.playSuccess(nextServed.length);
    setMsg(`🎉 ${activeStop.reward}`);
    narrator.speak(activeStop.reward, activeStop.label);
    if (nextServed.length === config.stops.length && missedStops.length === 0) {
      speedRef.current = 0;
      setDriving(false);
      setRouteEnded(true);
      window.setTimeout(() => {
        onWin();
      }, 650);
    }
  };

  const skyClass =
    config.weather === 'evening'
      ? 'from-indigo-950 via-indigo-900 to-sky-900'
      : config.weather === 'rainy'
      ? 'from-slate-700 via-slate-500 to-sky-200'
      : 'from-sky-400 via-sky-200 to-emerald-100';

  const currentActionText = activeStop?.actionLabel ?? config.serveLabel;

  return (
    <div className="space-y-2.5">
      {/* FULL-IMMERSION SCROLLING HIGHWAY STAGE WITH IN-SCREEN COCKPIT CONTROLS */}
      <div
        className={`relative rounded-2xl overflow-hidden border-2 border-emerald-400 bg-gradient-to-b ${skyClass} shadow-inner select-none flex flex-col justify-between transition-all ${
          isFullscreen ? 'min-h-[78dvh]' : 'min-h-[345px] sm:min-h-[395px]'
        }`}
      >
        {/* TOP HUD INSIDE GAME SCREEN */}
        <div className="relative z-20 px-3 pt-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-xl bg-slate-950/85 text-amber-300 text-xs font-extrabold backdrop-blur-xs tabular-nums">
              {config.weather === 'evening' ? '💡' : '✅'} {servedStops.length}/{config.stops.length}
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-950/85 text-emerald-200 text-xs font-extrabold tabular-nums">
              ⭐ {score}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <GameShatterLives lives={Math.max(0, 3 - missedStops.length)} maxLives={3} compact />
          </div>
        </div>

        {/* MIDDLE SCENIC ROAD VIEWPORT */}
        <div className="relative flex-1 min-h-[220px] sm:min-h-[250px] overflow-hidden">
          {/* Moon / Stars / Sun */}
          {config.weather === 'evening' ? (
            <>
              <div className="absolute top-4 right-8 w-11 h-11 rounded-full bg-amber-200 shadow-[0_0_26px_rgba(253,224,71,0.75)] pointer-events-none">
                <div className="w-9 h-9 rounded-full bg-indigo-950 translate-x-3 -translate-y-1" />
              </div>
              {[
                { l: '12%', t: '12%' },
                { l: '32%', t: '8%' },
                { l: '55%', t: '15%' },
                { l: '75%', t: '10%' },
              ].map((st, idx) => (
                <motion.span
                  key={idx}
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  transition={{ duration: 2 + idx * 0.4, repeat: Infinity }}
                  style={{ left: st.l, top: st.t }}
                  className="absolute text-amber-200 text-xs pointer-events-none"
                >
                  ✦
                </motion.span>
              ))}
            </>
          ) : (
            <div
              className={`absolute top-4 right-8 w-11 h-11 rounded-full pointer-events-none ${
                config.weather === 'rainy'
                  ? 'bg-slate-300/80'
                  : 'bg-amber-300 shadow-[0_0_26px_rgba(250,204,21,0.85)]'
              }`}
            />
          )}

          {/* Rain Overlay when Rainy */}
          {config.weather === 'rainy' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
              {[10, 22, 34, 46, 58, 70, 82, 92].map((leftPct, idx) => (
                <motion.div
                  key={leftPct}
                  animate={{ y: [-20, 240] }}
                  transition={{ duration: 0.72, repeat: Infinity, delay: idx * 0.09, ease: 'linear' }}
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-0 w-0.5 h-10 bg-sky-100 rounded-full rotate-12"
                />
              ))}
            </div>
          )}

          {/* Parallax Scrolling Distant City / Kerala Hills (Continuously synchronized with 60fps driving velocity!) */}
          <div
            style={{ transform: `translate3d(-${bgOffset}%, 0, 0)` }}
            className="absolute left-0 bottom-20 sm:bottom-24 w-[200%] h-36 sm:h-44 flex pointer-events-none will-change-transform"
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="w-1/2 h-full shrink-0">
                {config.weather === 'evening' ? (
                  <svg viewBox="0 0 900 200" preserveAspectRatio="none" className="w-full h-full" aria-hidden="true">
                    <rect x="20" y="85" width="75" height="115" rx="4" fill="#0F172A" opacity="0.88" />
                    <rect x="115" y="55" width="90" height="145" rx="4" fill="#1E293B" opacity="0.92" />
                    <rect x="230" y="95" width="70" height="105" rx="4" fill="#0F172A" opacity="0.85" />
                    <rect x="340" y="68" width="92" height="132" rx="4" fill="#1E293B" opacity="0.9" />
                    <rect x="465" y="98" width="88" height="102" rx="4" fill="#064E3B" opacity="0.92" />
                    <path d="M478 98 Q509 52 540 98 Z" fill="#047857" />
                    <rect x="548" y="60" width="14" height="140" fill="#065F46" />
                    <rect x="595" y="74" width="85" height="126" rx="4" fill="#1E293B" opacity="0.9" />
                    <rect x="705" y="54" width="95" height="146" rx="4" fill="#0F172A" opacity="0.92" />
                    <rect x="815" y="84" width="72" height="116" rx="4" fill="#1E293B" opacity="0.88" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 900 200" preserveAspectRatio="none" className="w-full h-full" aria-hidden="true">
                    <path d="M0 200 Q160 100 340 155 T700 125 T900 165 L900 200 Z" fill="#16A34A" opacity="0.88" />
                    <path d="M0 200 Q220 140 480 175 T900 155 L900 200 Z" fill="#22C55E" />
                    {[95, 290, 485, 680, 820].map((tx) => (
                      <g key={tx} transform={`translate(${tx}, 78)`}>
                        <path d="M12 110 Q16 70 18 35" stroke="#78350F" strokeWidth="6" fill="none" strokeLinecap="round" />
                        <path d="M18 35 Q-4 24 -14 38" stroke="#15803D" strokeWidth="5" fill="none" strokeLinecap="round" />
                        <path d="M18 35 Q40 22 50 38" stroke="#15803D" strokeWidth="5" fill="none" strokeLinecap="round" />
                        <path d="M18 35 Q8 12 -6 20" stroke="#16A34A" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                        <path d="M18 35 Q30 12 44 20" stroke="#16A34A" strokeWidth="4.5" fill="none" strokeLinecap="round" />
                      </g>
                    ))}
                  </svg>
                )}
              </div>
            ))}
          </div>

          {/* GLOWING BRAKE / STOP ZONE MARKER BESIDE VEHICLE (Only pulses when a stop is approaching!) */}
          {stopX !== null && !isCurrentServed && !isCurrentMissed && (
            <div
              className={`absolute left-[22%] w-[34%] bottom-20 sm:bottom-24 h-2.5 rounded-full z-10 transition-colors ${
                inStopZone
                  ? 'bg-amber-300 shadow-[0_0_20px_rgba(253,224,71,0.95)] animate-pulse'
                  : 'bg-emerald-300/45 border border-dashed border-white/60'
              }`}
            />
          )}

          {/* SINGLE APPROACHING STOP: STREETLAMP POST (EVENING ONLY) OR GROUND-LEVEL BUILDING (MOSQUE / HOSPITAL / HOME)! */}
          {stopX !== null && activeStop && (
            <div
              style={{ left: `${stopX}%` }}
              className="absolute bottom-20 sm:bottom-24 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
            >
              {/* Soft Golden Light Cone shining onto road ONLY when streetlamp is LIT */}
              {isCurrentServed && config.weather === 'evening' && (
                <div
                  className="pointer-events-none absolute top-11 -z-10 w-40 h-40 opacity-70"
                  style={{
                    background:
                      'radial-gradient(ellipse at top, rgba(254, 240, 138, 0.98) 0%, rgba(250, 204, 21, 0.38) 48%, rgba(250, 204, 21, 0) 78%)',
                  }}
                />
              )}

              <div
                className={`mb-1 px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shadow-md ${
                  isCurrentServed
                    ? 'bg-emerald-600 text-white'
                    : isCurrentMissed
                    ? 'bg-rose-700 text-white'
                    : inStopZone
                    ? 'bg-amber-400 text-slate-950 animate-bounce'
                    : 'bg-slate-900/90 text-amber-200'
                }`}
              >
                {isCurrentServed
                  ? `✅ ${activeStop.label}`
                  : isCurrentMissed
                  ? '❌ വിട്ടുപോയി!'
                  : inStopZone
                  ? driving
                    ? '🛑 നിർത്തൂ!'
                    : '⬇️ ഇപ്പോൾ അമർത്തൂ!'
                  : `${activeStop.emoji} ${activeStop.label}`}
              </div>

              {config.weather === 'evening' ? (
                <>
                  {/* Real Streetlamp Head on Lamp Pole */}
                  <div
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 flex items-center justify-center text-2xl sm:text-3xl shadow-xl transition-all ${
                      isCurrentServed
                        ? 'bg-amber-300 border-yellow-100 text-slate-950 shadow-[0_0_32px_rgba(253,224,71,0.95)] scale-105'
                        : isCurrentMissed
                        ? 'bg-rose-900 border-rose-400 text-white opacity-75'
                        : inStopZone
                        ? 'bg-amber-400 border-white text-slate-950 ring-4 ring-amber-200/80'
                        : 'bg-slate-900/95 border-amber-300/70 text-white'
                    }`}
                  >
                    <span>{isCurrentServed ? '💡' : '🔌'}</span>
                  </div>
                  <div
                    className={`w-2.5 h-12 sm:h-16 rounded-t-xs border-x ${
                      isCurrentServed ? 'bg-amber-100 border-amber-400' : 'bg-slate-400 border-slate-600'
                    }`}
                  />
                </>
              ) : (
                /* GROUND-ANCHORED ARCHITECTURAL BUILDING (Mosque / Hospital / Home sitting FIRMLY on the ground!) */
                <div
                  className={`relative transition-transform ${
                    inStopZone && !isCurrentServed ? 'scale-105' : 'scale-100'
                  }`}
                >
                  <svg
                    viewBox="0 0 116 92"
                    className="w-24 h-20 sm:w-28 sm:h-24 drop-shadow-lg block"
                    aria-hidden="true"
                  >
                    {/* Ground Foundation Step */}
                    <rect x="4" y="84" width="108" height="8" rx="3" fill="#475569" />
                    {activeStop.emoji === '🕌' ? (
                      <>
                        {/* Mosque Building on Ground */}
                        <rect x="16" y="42" width="84" height="42" rx="3" fill="#FEFCE8" stroke="#065F46" strokeWidth="2.5" />
                        <path d="M32 42 Q58 10 84 42 Z" fill={isCurrentServed ? '#10B981' : '#059669'} stroke="#064E3B" strokeWidth="2.5" />
                        <line x1="58" y1="12" x2="58" y2="3" stroke="#F59E0B" strokeWidth="2.5" />
                        <circle cx="58" cy="3" r="3" fill="#FACC15" />
                        {/* Left & Right Minarets */}
                        <rect x="8" y="24" width="10" height="60" fill="#ECFDF5" stroke="#065F46" strokeWidth="2" />
                        <path d="M7 24 Q13 14 19 24 Z" fill="#047857" />
                        <rect x="98" y="24" width="10" height="60" fill="#ECFDF5" stroke="#065F46" strokeWidth="2" />
                        <path d="M97 24 Q103 14 109 24 Z" fill="#047857" />
                        {/* Arched Mosque Door */}
                        <path d="M46 84 L46 60 Q58 48 70 60 L70 84 Z" fill="#065F46" />
                      </>
                    ) : activeStop.emoji === '🏥' ? (
                      <>
                        {/* Ground-Level Hospital Building */}
                        <rect x="12" y="26" width="92" height="58" rx="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
                        <rect x="12" y="20" width="92" height="10" rx="2" fill="#0284C7" />
                        {/* Red Cross Emblem */}
                        <rect x="52" y="34" width="12" height="24" rx="2" fill="#EF4444" />
                        <rect x="46" y="40" width="24" height="12" rx="2" fill="#EF4444" />
                        {/* Windows & Entrance */}
                        <rect x="20" y="38" width="16" height="14" rx="2" fill="#BAE6FD" />
                        <rect x="80" y="38" width="16" height="14" rx="2" fill="#BAE6FD" />
                        <rect x="46" y="64" width="24" height="20" rx="2" fill="#0369A1" />
                      </>
                    ) : (
                      <>
                        {/* Ground-Level Kerala Family Home */}
                        <rect x="16" y="44" width="84" height="40" rx="3" fill="#FFFBEB" stroke="#B45309" strokeWidth="2.5" />
                        {/* Terracotta Sloped Roof */}
                        <polygon points="8,46 58,14 108,46" fill="#C2410C" stroke="#7C2D12" strokeWidth="2.5" />
                        {/* Windows & Front Door */}
                        <rect x="25" y="54" width="16" height="14" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
                        <rect x="75" y="54" width="16" height="14" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
                        <rect x="48" y="56" width="20" height="28" rx="2" fill="#92400E" />
                        <circle cx="63" cy="70" r="2" fill="#FACC15" />
                      </>
                    )}
                    {isCurrentServed && (
                      <circle cx="96" cy="22" r="13" fill="#16A34A" stroke="#FFFFFF" strokeWidth="2.5" />
                    )}
                    {isCurrentServed && (
                      <text x="96" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">
                        ✓
                      </text>
                    )}
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* WIDE PAVED ASPHALT HIGHWAY WITH CONTINUOUS 60FPS SCROLLING DASHES */}
          <div className="absolute inset-x-0 bottom-0 h-20 sm:h-24 bg-slate-800 border-t-4 border-amber-400 overflow-hidden">
            <div className="w-full h-1 bg-white/75 mt-1" />
            <div
              style={{ transform: `translate3d(-${roadOffset}px, 0, 0)` }}
              className="flex items-center gap-10 pt-6 sm:pt-8 px-4 w-[180%] will-change-transform"
            >
              {Array.from({ length: 24 }).map((_, i) => (
                <div key={i} className="w-12 h-2 rounded-full bg-amber-300/95 shrink-0" />
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-1.5 h-1 bg-white/55" />
          </div>

          {/* SILKY-SMOOTH VEHICLE ON THE ROAD (Zero bounce / zero shaking — Flag streams backward!) */}
          <motion.div
            animate={{ y: 0, rotate: driving ? -0.35 : 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className={`absolute left-[14%] sm:left-[18%] bottom-2 sm:bottom-3 z-30 pointer-events-none ${
              isFullscreen ? 'w-44 sm:w-56' : 'w-36 sm:w-48'
            }`}
          >
            <DetailedVehicleSvg
              vehicleType={config.vehicleType}
              driving={driving}
              evening={config.weather === 'evening'}
            />
          </motion.div>
        </div>

        {/* IN-SCREEN DRIVING COCKPIT CONTROLS (ICON-ONLY PEDALS) */}
        <div className="relative z-30 bg-slate-950/92 backdrop-blur-xs border-t-2 border-emerald-500/40 px-3 sm:px-4 py-2">
          <div className="grid grid-cols-3 gap-2.5 items-center max-w-lg mx-auto">
            <GameBrakePedal
              disabled={!driving || routeEnded}
              highlight={driving && inStopZone && !isCurrentServed}
              onClick={handleBrake}
            />

            <motion.button
              type="button"
              disabled={!canServeNow}
              whileTap={canServeNow ? { scale: 0.9, y: 3 } : {}}
              onClick={handleServe}
              aria-label={currentActionText}
              title={currentActionText}
              className={`h-14 sm:h-16 px-2 rounded-2xl border-2 border-b-4 transition-all flex items-center justify-center leading-none ${
                canServeNow
                  ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 border-white border-b-amber-700 ring-4 ring-amber-200/80 shadow-[0_0_24px_rgba(250,204,21,0.85)]'
                  : 'bg-slate-800/90 text-slate-500 border-slate-700 border-b-slate-950 cursor-not-allowed opacity-55'
              }`}
            >
              <motion.span
                animate={canServeNow ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                transition={{ duration: 0.65, repeat: Infinity }}
                className="text-2xl sm:text-3xl"
              >
                {activeStop?.emoji ?? (config.weather === 'evening' ? '💡' : '✨')}
              </motion.span>
            </motion.button>

            <GameGasPedal
              disabled={driving || routeEnded}
              running={driving}
              readyPulse={!driving && !routeEnded && !canServeNow}
              onClick={handleAccelerate}
            />
          </div>
        </div>

        {/* FAILURE OVERLAY INSIDE STAGE WHEN ANY STOP WAS MISSED */}
        {failed && (
          <InStageFailOverlay
            title="⚠️ ചില സ്റ്റോപ്പുകൾ നിർത്താതെ കടന്നുപോയി!"
            reason={`ആകെ ${config.stops.length} സ്റ്റോപ്പുകളിൽ ${missedStops.length} എണ്ണം വിട്ടുപോയി!`}
            scoreText={`⭐ ${score} · ✅ ${servedStops.length}/${config.stops.length}`}
            onRetry={resetGame}
          />
        )}
      </div>

      {/* Icon-Only Stop Indicators Below Stage (Tap any icon to see its label!) */}
      {!isFullscreen && (
        <div className="flex flex-wrap items-center gap-1.5">
          {config.stops.map((s, i) => {
            const done = servedStops.includes(i);
            const missed = missedStops.includes(i);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setMsg(`${s.emoji} ${s.label}`);
                }}
                aria-label={s.label}
                title={s.label}
                className={`text-sm font-extrabold px-2.5 py-1 rounded-lg border ${
                  done
                    ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                    : missed
                    ? 'bg-rose-100 text-rose-900 border-rose-400'
                    : currentIdx === i
                    ? 'bg-amber-100 text-amber-950 border-amber-500'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {done ? '✅' : missed ? '❌' : s.emoji}
              </button>
            );
          })}
          <span className="text-[11px] font-bold text-slate-600 ml-1">
            {msg && msg.length < 40 ? msg : ''}
          </span>
        </div>
      )}
    </div>
  );
};

