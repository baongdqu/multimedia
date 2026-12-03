import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Map as MapIcon, Navigation } from 'lucide-react';
import { UIT_LANDMARKS, UIT_QUESTS } from '../../data/uitData';
import { useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

export function Minimap() {
  const campusBounds = useGameStore((s) => s.campusBounds);
  const teleportTo = useGameStore((s) => s.teleportTo);
  const currentQuestIndex = useGameStore((s) => s.currentQuestIndex);
  const isDriving = useGameStore((s) => s.isDriving);

  const [isOpen, setIsOpen] = useState(true);
  const [player2D, setPlayer2D] = useState({ xPct: 50, zPct: 80, deg: 0 });
  const [bike2D, setBike2D] = useState({ xPct: 64, zPct: 68 });

  const spanX = Math.max(1, campusBounds.maxX - campusBounds.minX);
  const spanZ = Math.max(1, campusBounds.maxZ - campusBounds.minZ);

  const toPercent = (x: number, z: number) => ({
    xPct: Math.min(96, Math.max(4, ((x - campusBounds.minX) / spanX) * 100)),
    zPct: Math.min(96, Math.max(4, ((z - campusBounds.minZ) / spanZ) * 100)),
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const state = useGameStore.getState();
      const pos = state.playerPosition;
      const { xPct, zPct } = toPercent(pos.x, pos.z);
      const deg = (-state.cameraYaw * 180) / Math.PI;
      setPlayer2D({ xPct, zPct, deg });

      const vPos = state.vehiclePosition;
      setBike2D(toPercent(vPos.x, vPos.z));
    }, 100);
    return () => window.clearInterval(timer);
  }, [campusBounds]);

  const activeQuest = UIT_QUESTS[currentQuestIndex] ?? null;
  const questGps = activeQuest
    ? toPercent(activeQuest.targetPosition[0], activeQuest.targetPosition[2])
    : null;

  return (
    <div className="pointer-events-auto fixed right-4 bottom-4 z-20 flex flex-col items-end gap-2">
      {/* Fast Travel Panel */}
      <div className="w-64 overflow-hidden rounded-2xl border border-white/15 bg-slate-900/85 text-white shadow-2xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold tracking-wide text-sky-300 transition hover:bg-white/5"
        >
          <span className="flex items-center gap-2">
            <MapIcon className="h-4 w-4 text-sky-400" />
            Bản đồ UIT & Fast Travel
          </span>
          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>

        {isOpen && (
          <div className="space-y-2.5 px-3 pb-3">
            {/* 2D Minimap Radar */}
            <div className="relative h-40 w-full overflow-hidden rounded-xl border border-sky-400/25 bg-slate-950/90">
              {/* Grid lines */}
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
                  backgroundSize: '20% 20%',
                }}
              />

              {/* Compass North indicator */}
              <span className="absolute top-1 left-2 font-mono text-[10px] font-bold text-slate-400">
                N
              </span>

              {/* Landmark Dots */}
              {UIT_LANDMARKS.map((lm) => {
                const { xPct, zPct } = toPercent(lm.position[0], lm.position[2]);
                return (
                  <button
                    key={lm.id}
                    type="button"
                    title={`Dịch chuyển tới ${lm.name}`}
                    onClick={() => { playUISound('fasttravel', '/audio/ui/click.mp3').catch(() => {}); teleportTo(lm.position); }}
                    style={{ left: `${xPct}%`, top: `${zPct}%` }}
                    className="group absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <span className="block h-2.5 w-2.5 rounded-full border border-white/80 bg-cyan-400 shadow transition group-hover:scale-125 group-hover:bg-amber-400" />
                    <span className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900/90 px-1 text-[9px] text-slate-200 opacity-0 transition group-hover:opacity-100">
                      {lm.shortName}
                    </span>
                  </button>
                );
              })}

              {/* Pulsing Active Quest GPS Target */}
              {questGps && (
                <div
                  title={activeQuest?.title}
                  style={{ left: `${questGps.xPct}%`, top: `${questGps.zPct}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span className="absolute -inset-2 animate-ping rounded-full bg-amber-400/60" />
                  <span className="relative block h-3 w-3 rounded-full border-2 border-white bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)]" />
                </div>
              )}

              {/* Parked Motorbike Marker */}
              {!isDriving && (
                <div
                  title="Xe máy UIT [F]"
                  style={{ left: `${bike2D.xPct}%`, top: `${bike2D.zPct}%` }}
                  className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white bg-sky-500 shadow"
                />
              )}

              {/* Real-time Player Arrow */}
              <div
                style={{
                  left: `${player2D.xPct}%`,
                  top: `${player2D.zPct}%`,
                  transform: `translate(-50%, -50%) rotate(${player2D.deg}deg)`,
                }}
                className="pointer-events-none absolute text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]"
              >
                <Navigation className="h-4 w-4 fill-amber-400" />
              </div>
            </div>

            {/* Fast Travel Buttons */}
            <div className="grid grid-cols-2 gap-1.5">
              {UIT_LANDMARKS.map((lm) => (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => { playUISound('fasttravel', '/audio/ui/click.mp3').catch(() => {}); teleportTo(lm.position); }}
                  className="truncate rounded-lg border border-white/10 bg-slate-800/80 px-2 py-1.5 text-left text-[11px] font-medium text-slate-200 transition hover:border-sky-400/50 hover:bg-sky-600/40 hover:text-white active:scale-95"
                >
                  {lm.shortName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
