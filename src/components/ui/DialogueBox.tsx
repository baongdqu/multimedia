import { useEffect, useState } from 'react';
import { Award, ChevronRight, HelpCircle, Info, MessageSquare, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { playUISound } from '../../hooks/useAudioManager';

export function DialogueBox() {
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const closeDialogue = useGameStore((s) => s.closeDialogue);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const addDrlPoints = useGameStore((s) => s.addDrlPoints);

  const [lineIndex, setLineIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // Reset pagination & quiz answer whenever a new dialogue opens
  useEffect(() => {
    setLineIndex(0);
    setSelectedOption(null);
  }, [activeDialogue]);

  // Global E (interact) & Escape (close) shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Escape' && useGameStore.getState().activeDialogue) {
        closeDialogue();
        return;
      }

      if (e.code === 'KeyE') {
        const state = useGameStore.getState();
        if (state.activeDialogue) {
          if (lineIndex < state.activeDialogue.lines.length - 1) {
            setLineIndex((i) => i + 1);
          } else {
            closeDialogue();
          }
        } else if (state.nearbyPrompt) {
          state.nearbyPrompt.action();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeDialogue, lineIndex]);

  // Show proximity prompt when no dialogue is open
  if (!activeDialogue) {
    if (!nearbyPrompt) return null;
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
        <button
          type="button"
          onClick={() => { playUISound('interact', '/audio/ui/click.mp3').catch(() => {}); nearbyPrompt.action(); }}
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-sky-400/50 bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:bg-sky-600"
        >
          <kbd className="rounded bg-sky-500 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-950">
            E
          </kbd>
          <span>{nearbyPrompt.label}</span>
        </button>
      </div>
    );
  }

  const totalLines = activeDialogue.lines.length;
  const isLastLine = lineIndex >= totalLines - 1;
  const isNpc = activeDialogue.type === 'npc';
  const quiz = activeDialogue.quiz;

  const handleSelectQuiz = (idx: number) => {
    if (!quiz || selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === quiz.correctIndex) {
      addDrlPoints(quiz.rewardDrl);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-sky-400/35 bg-slate-900/95 p-5 text-white shadow-2xl backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isNpc ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
              }`}
            >
              {isNpc ? <MessageSquare className="h-5 w-5" /> : <Info className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{activeDialogue.title}</h3>
              {activeDialogue.subtitle && (
                <p className="text-[11px] text-slate-400">{activeDialogue.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeDialogue.questReward && (
              <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300">
                <Award className="h-3.5 w-3.5" />
                +{activeDialogue.questReward} ĐRL
              </span>
            )}
            <button
              type="button"
              onClick={closeDialogue}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Đóng hộp thoại"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-200">
          {activeDialogue.lines[lineIndex]}
        </p>

        {activeDialogue.details && activeDialogue.details.length > 0 && (
          <ul className="mt-3 space-y-1.5 rounded-xl bg-slate-800/70 p-3 text-xs text-slate-300">
            {activeDialogue.details.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Mini-Game UIT Quiz on last page of NPC dialogue */}
        {quiz && isLastLine && (
          <div className="mt-3 rounded-xl border border-sky-400/25 bg-slate-800/80 p-3">
            <div className="flex items-center justify-between text-xs font-bold text-sky-300">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="h-4 w-4" />
                Mini-game Hỏi đáp UIT
              </span>
              <span className="text-amber-300">+{quiz.rewardDrl} ĐRL</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-200">{quiz.question}</p>
            <div className="mt-2 grid gap-1.5">
              {quiz.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isChosen = selectedOption === idx;
                const isCorrect = idx === quiz.correctIndex;
                let btnStyle = 'border-white/10 bg-slate-900/80 text-slate-200 hover:bg-sky-600/40';
                if (answered) {
                  if (isCorrect) {
                    btnStyle = 'border-emerald-400 bg-emerald-600/30 text-emerald-200';
                  } else if (isChosen) {
                    btnStyle = 'border-rose-400 bg-rose-600/30 text-rose-200';
                  } else {
                    btnStyle = 'border-white/5 bg-slate-900/40 text-slate-500';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectQuiz(idx)}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${btnStyle}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOption !== null && (
              <p
                className={`mt-2 text-xs font-semibold ${
                  selectedOption === quiz.correctIndex ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {selectedOption === quiz.correctIndex
                  ? `Chính xác! Bạn nhận được +${quiz.rewardDrl} ĐRL.`
                  : `Chưa đúng rồi! Đáp án đúng là: "${quiz.options[quiz.correctIndex]}"`}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-slate-400">
            {totalLines > 1
              ? `Trang ${lineIndex + 1}/${totalLines} • Nhấn E hoặc Esc`
              : 'Nhấn E hoặc Esc để đóng'}
          </span>

          <div className="flex gap-2">
            {!isLastLine ? (
              <button
                type="button"
                onClick={() => { playUISound('next', '/audio/ui/click.mp3').catch(() => {}); setLineIndex((i) => i + 1); }}
                className="flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white transition hover:bg-sky-500"
              >
                <span>Tiếp theo</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { playUISound('close', '/audio/ui/click.mp3').catch(() => {}); closeDialogue(); }}
                className="rounded-lg bg-slate-700 px-3 py-1.5 font-semibold text-white transition hover:bg-slate-600"
              >
                Đóng
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
