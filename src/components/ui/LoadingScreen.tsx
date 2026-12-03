import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';

export function LoadingScreen() {
  const { active, progress, item } = useProgress();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!active && progress >= 100) {
      setDismissed(true);
      return;
    }

    if (!active && progress === 0) {
      const timer = window.setTimeout(() => {
        setDismissed(true);
      }, 800);
      return () => window.clearTimeout(timer);
    }
  }, [active, progress]);

  if (dismissed || (!active && progress >= 100)) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/95 text-white backdrop-blur-sm transition-opacity duration-500">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600 font-bold text-xl shadow-lg shadow-sky-500/30">
          UIT
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">UIT 3D Campus Simulation</h1>
          <p className="text-xs text-slate-400">Đang tải mô hình khuôn viên UIT-iMap 3D...</p>
        </div>
      </div>

      <div className="w-72 overflow-hidden rounded-full bg-slate-800 p-1">
        <div
          className="h-2.5 rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-200"
          style={{ width: `${Math.min(100, Math.round(progress))}%` }}
        />
      </div>

      <div className="mt-2 flex w-72 justify-between text-xs text-slate-400">
        <span className="max-w-[200px] truncate">{item || 'Khởi tạo scene 3D...'}</span>
        <span className="font-mono font-semibold text-sky-400">{Math.round(progress)}%</span>
      </div>
    </div>
  );
}
