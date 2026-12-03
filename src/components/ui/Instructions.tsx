import { Compass } from 'lucide-react';

export function Instructions() {
  return (
    <div className="pointer-events-none fixed top-4 left-4 z-20 hidden sm:block">
      <div className="pointer-events-auto rounded-xl border border-white/15 bg-slate-900/75 px-4 py-3 text-white shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-sky-400" />
          <h2 className="text-sm font-bold tracking-wide">UIT 3D Campus</h2>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-300">
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">WASD</kbd> Di chuyển</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">Shift</kbd> Chạy nhanh</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">Space</kbd> Nhảy</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">V</kbd> Đổi Camera</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">E</kbd> Tương tác</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">F</kbd> Lên/Xuống xe</span>
          <span><kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px]">H</kbd> Khóa hướng nhìn</span>
          <span className="text-slate-400">Giữ chuột xoay góc nhìn</span>
        </div>
      </div>
    </div>
  );
}
