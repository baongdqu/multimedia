import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gauge, Navigation, RotateCcw, Target, Zap } from 'lucide-react';
import { UIT_QUESTS } from '../../data/uitData';
import { useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

export function QuestTracker() {
  const drlPoints = useGameStore((s) => s.drlPoints);
  const currentQuestIndex = useGameStore((s) => s.currentQuestIndex);
  const completedQuestIds = useGameStore((s) => s.completedQuestIds);
  const isDriving = useGameStore((s) => s.isDriving);
  const resetProgress = useGameStore((s) => s.resetProgress);

  const [staminaPct, setStaminaPct] = useState(100);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [questDistance, setQuestDistance] = useState<number | null>(null);

  const activeQuest = UIT_QUESTS[currentQuestIndex] ?? null;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const state = useGameStore.getState();
      setStaminaPct(Math.round(state.stamina.value));
      setSpeedKmh(Math.round(state.vehicleSpeed.value * 3.6));

      if (activeQuest) {
        const p = state.playerPosition;
        const dist = Math.hypot(
          p.x - activeQuest.targetPosition[0],
          p.z - activeQuest.targetPosition[2]
        );
        setQuestDistance(Math.round(dist));
      } else {
        setQuestDistance(null);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [activeQuest]);

  return (
    <div className="pointer-events-none fixed top-40 left-4 z-20 hidden w-72 flex-col gap-2 sm:flex">
      {/* ĐRL Points & Stamina Card */}
      <div className="pointer-events-auto rounded-xl border border-white/15 bg-slate-900/80 p-3 text-white shadow-xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300">Điểm Rèn Luyện: {drlPoints} ĐRL</span>
          </div>
          <span className="text-[11px] text-slate-400">
            {completedQuestIds.length}/{UIT_QUESTS.length} NV
          </span>
        </div>

        {/* Stamina Bar */}
        <div className="mt-2.5 flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                staminaPct > 25 ? 'bg-emerald-400' : 'bg-rose-500'
              }`}
              style={{ width: `${staminaPct}%` }}
            />
          </div>
          <span className="w-8 text-right font-mono text-[10px] text-slate-300">{staminaPct}%</span>
        </div>

        {/* Speedometer while riding motorbike */}
        {isDriving && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1.5 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-sky-300">
              <Gauge className="h-4 w-4" />
              Đang lái xe máy UIT
            </span>
            <span className="font-mono font-bold text-white">{speedKmh} km/h</span>
          </div>
        )}
      </div>

      {/* Active Quest Tracker */}
      <div className="pointer-events-auto rounded-xl border border-sky-400/25 bg-slate-900/80 p-3 text-white shadow-xl backdrop-blur-md">
        {activeQuest ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Target className="h-4 w-4 shrink-0 text-amber-400" />
                {activeQuest.title}
              </span>
              <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                +{activeQuest.rewardDrl} ĐRL
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              {activeQuest.objective}
            </p>
            {questDistance !== null && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                <Navigation className="h-3.5 w-3.5" />
                <span>Cách điểm GPS: {questDistance}m</span>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Đã hoàn thành tất cả 5 nhiệm vụ!</span>
            </div>
            <button
              type="button"
              onClick={() => { playUISound('reset', '/audio/ui/click.mp3').catch(() => {}); resetProgress(); }}
              title="Chơi lại chuỗi nhiệm vụ"
              className="rounded-lg bg-slate-800 p-1.5 text-slate-300 transition hover:bg-slate-700 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
