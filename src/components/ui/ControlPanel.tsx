import { useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  Clock,
  CloudRain,
  Lock,
  MapPin,
  Moon,
  Sun,
  Sunset,
  Unlock,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TimeOfDay, useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

const TIME_OPTIONS: { value: TimeOfDay; label: string; Icon: typeof Sun }[] = [
  { value: 'day', label: 'Ngày', Icon: Sun },
  { value: 'sunset', label: 'Hoàng hôn', Icon: Sunset },
  { value: 'night', label: 'Đêm', Icon: Moon },
];

function formatClock(totalMinutes: number): string {
  const mins = Math.floor(totalMinutes) % 1440;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function ControlPanel() {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const cameraLockHeading = useGameStore((s) => s.cameraLockHeading);
  const toggleCameraLockHeading = useGameStore((s) => s.toggleCameraLockHeading);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
  const gameMinutes = useGameStore((s) => s.gameMinutes);
  const autoTime = useGameStore((s) => s.autoTime);
  const toggleAutoTime = useGameStore((s) => s.toggleAutoTime);
  const isRaining = useGameStore((s) => s.isRaining);
  const toggleRain = useGameStore((s) => s.toggleRain);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const [coords, setCoords] = useState({ x: 0, y: 0, z: 65 });
  const [fps, setFps] = useState(60);
  const [crowdTotal, setCrowdTotal] = useState(64);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const state = useGameStore.getState();
      const p = state.playerPosition;
      setCoords({
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        z: Math.round(p.z * 10) / 10,
      });
      setCrowdTotal(state.activeCrowdCount.value + 8);
    }, 200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let frames = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      frames += 1;
      const elapsed = now - lastTime;
      if (elapsed >= 500) {
        setFps(Math.round((frames * 1000) / elapsed));
        frames = 0;
        lastTime = now;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="pointer-events-none fixed top-4 right-4 z-20 flex flex-col items-end gap-2">
      {/* Top Toolbar: Clock + Weather + Time of Day + Audio + Camera */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
        {/* In-Game Clock (click to toggle auto cycle) */}
        <button
          type="button"
          onClick={() => { playUISound('clock', '/audio/ui/click.mp3').catch(() => {}); toggleAutoTime(); }}
          title={autoTime ? 'Đồng hồ tự động (Click để tạm dừng)' : 'Đồng hồ đang dừng (Click để bật lại)'}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-semibold shadow-lg backdrop-blur-md transition active:scale-95 ${
            autoTime
              ? 'border-sky-400/35 bg-slate-900/80 text-sky-200 hover:bg-slate-800'
              : 'border-white/15 bg-slate-900/80 text-slate-400 hover:bg-slate-800'
          }`}
        >
          <Clock className="h-3.5 w-3.5 text-sky-400" />
          <span>{formatClock(gameMinutes)}</span>
        </button>

        {/* Rain Toggle */}
        <button
          type="button"
          onClick={() => { playUISound('rain', '/audio/ui/click.mp3').catch(() => {}); toggleRain(); }}
          title={isRaining ? 'Tắt mưa' : 'Bật mưa'}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition active:scale-95 ${
            isRaining
              ? 'border-cyan-400/50 bg-cyan-600/80 text-white hover:bg-cyan-500'
              : 'border-white/15 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <CloudRain className="h-4 w-4" />
          <span className="hidden sm:inline">Mưa</span>
        </button>

        {/* Day / Sunset / Night Switcher */}
        <div className="flex items-center rounded-xl border border-white/15 bg-slate-900/80 p-1 shadow-lg backdrop-blur-md">
          {TIME_OPTIONS.map(({ value, label, Icon }) => {
            const active = timeOfDay === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => { playUISound('time', '/audio/ui/click.mp3').catch(() => {}); setTimeOfDay(value); }}
                title={`Chế độ ${label}`}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Audio Toggle */}
        <button
          type="button"
          onClick={() => { playUISound('mute', '/audio/ui/click.mp3').catch(() => {}); toggleMute(); }}
          title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition active:scale-95 ${
            isMuted
              ? 'border-white/15 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
              : 'border-emerald-400/40 bg-emerald-600/80 text-white hover:bg-emerald-500'
          }`}
        >
          {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4" />}
          <span className="hidden sm:inline">{isMuted ? 'Tắt tiếng' : 'Âm thanh'}</span>
        </button>

        {/* Camera Heading Lock Toggle (H) */}
        <button
          type="button"
          onClick={() => { playUISound('camera', '/audio/ui/click.mp3').catch(() => {}); toggleCameraLockHeading(); }}
          title="Khóa hướng nhìn theo hướng di chuyển (Phím H)"
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition active:scale-95 ${
            cameraLockHeading
              ? 'border-amber-400/50 bg-amber-500/85 text-slate-950 hover:bg-amber-400'
              : 'border-white/15 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
          }`}
        >
          {cameraLockHeading ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Khóa hướng [H]</span>
        </button>

        {/* Camera Mode Toggle */}
        <button
          type="button"
          onClick={() => { playUISound('camera', '/audio/ui/click.mp3').catch(() => {}); toggleCameraMode(); }}
          className="flex items-center gap-2 rounded-xl border border-sky-400/30 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-sky-600/80 active:scale-95"
        >
          <Camera className="h-4 w-4 text-sky-400" />
          <span>
            {cameraMode === 'third-person'
              ? 'Góc nhìn: Thứ 3 [V]'
              : cameraMode === 'first-person'
                ? 'Góc nhìn: Thứ 1 [V]'
                : 'Góc nhìn: Flycam [V]'}
          </span>
        </button>
      </div>

      {/* Live Crowd + FPS + Coordinates Badge */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div
          title="Tổng số sinh viên / giảng viên / bảo vệ đang có mặt tại UIT"
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-300 shadow backdrop-blur-md"
        >
          <Users className="h-3.5 w-3.5 text-amber-400" />
          <span>{crowdTotal} người</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-sky-300 shadow backdrop-blur-md">
          <Activity className="h-3.5 w-3.5 text-sky-400" />
          <span>{fps} FPS</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/75 px-3 py-1.5 font-mono text-[11px] text-slate-300 shadow backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5 text-emerald-400" />
          <span>
            X: {coords.x.toFixed(1)} | Y: {coords.y.toFixed(1)} | Z: {coords.z.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}
