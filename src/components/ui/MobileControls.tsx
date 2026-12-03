import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpFromLine, Hand } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

export function MobileControls() {
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const activeDialogue = useGameStore((s) => s.activeDialogue);

  const setMove = (forward: number, right: number) => {
    const input = useGameStore.getState().mobileInput;
    input.forward = forward;
    input.right = right;
  };

  const setJump = (jump: boolean) => {
    useGameStore.getState().mobileInput.jump = jump;
  };

  const setSprint = (sprint: boolean) => {
    useGameStore.getState().mobileInput.sprint = sprint;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between px-4 md:hidden">
      {/* Virtual D-Pad (Bottom-Left) */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-slate-900/70 p-2 backdrop-blur-md">
        <div />
        <button
          type="button"
          onPointerDown={() => setMove(1, 0)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          onPointerCancel={() => setMove(0, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-white active:bg-sky-500"
          aria-label="Tiến"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />

        <button
          type="button"
          onPointerDown={() => setMove(0, -1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          onPointerCancel={() => setMove(0, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-white active:bg-sky-500"
          aria-label="Trái"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onPointerDown={() => setMove(-1, 0)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          onPointerCancel={() => setMove(0, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-white active:bg-sky-500"
          aria-label="Lùi"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          onPointerDown={() => setMove(0, 1)}
          onPointerUp={() => setMove(0, 0)}
          onPointerLeave={() => setMove(0, 0)}
          onPointerCancel={() => setMove(0, 0)}
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/90 text-white active:bg-sky-500"
          aria-label="Phải"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Action Buttons: Sprint, Jump, Interact */}
      <div className="pointer-events-auto mb-44 flex flex-col items-end gap-2">
        {nearbyPrompt && !activeDialogue && (
          <button
            type="button"
            onClick={() => { playUISound('interact', '/audio/ui/click.mp3').catch(() => {}); nearbyPrompt.action(); }}
            className="flex h-11 items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-600/90 px-4 text-xs font-bold text-white shadow-lg active:scale-95"
          >
            <Hand className="h-4 w-4" />
            <span>Tương tác</span>
          </button>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => setSprint(true)}
            onPointerUp={() => setSprint(false)}
            onPointerLeave={() => setSprint(false)}
            onPointerCancel={() => setSprint(false)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-[11px] font-bold text-sky-300 shadow-lg backdrop-blur-md active:bg-sky-500 active:text-slate-950"
          >
            Chạy
          </button>
          <button
            type="button"
            onPointerDown={() => setJump(true)}
            onPointerUp={() => setJump(false)}
            onPointerLeave={() => setJump(false)}
            onPointerCancel={() => setJump(false)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-white shadow-lg backdrop-blur-md active:bg-emerald-500"
            aria-label="Nhảy"
          >
            <ArrowUpFromLine className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
