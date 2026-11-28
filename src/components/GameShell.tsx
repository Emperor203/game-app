import { ArrowLeft, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { sfx } from '../utils/sound';

interface GameShellProps {
  title: string;
  accentColor: string;
  onBack: () => void;
  onRestart?: () => void;
  rightBadge?: ReactNode;
  children: ReactNode;
}

export function GameShell({
  title,
  accentColor,
  onBack,
  onRestart,
  rightBadge,
  children,
}: GameShellProps) {
  const [muted, setMuted] = useState(sfx.muted);

  const toggleMute = () => {
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
    if (!sfx.muted) sfx.click();
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#13233A] text-white">
      {/* Top Bar */}
      <header
        className="flex items-center justify-between px-3 py-2.5 border-b border-white/10 shrink-0"
        style={{ backgroundColor: '#0F1E33' }}
      >
        <button
          onClick={() => { sfx.click(); onBack(); }}
          className="w-10 h-10 rounded-xl bg-[#1B3152] flex items-center justify-center hover:bg-[#24416B] active:scale-95 transition"
          aria-label="Назад"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accentColor }} />
            <h1 className="text-base font-black tracking-wide uppercase">{title}</h1>
          </div>
          {rightBadge && <div className="text-[11px] text-sky-300/80 font-semibold">{rightBadge}</div>}
        </div>

        <div className="flex items-center gap-1.5">
          {onRestart && (
            <button
              onClick={() => { sfx.click(); onRestart(); }}
              className="w-10 h-10 rounded-xl bg-[#1B3152] flex items-center justify-center hover:bg-[#24416B] active:scale-95 transition"
              title="Начать заново"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={toggleMute}
            className="w-10 h-10 rounded-xl bg-[#1B3152] flex items-center justify-center hover:bg-[#24416B] active:scale-95 transition"
            title={muted ? 'Включить звук' : 'Выключить звук'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Game Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col">
        {children}
      </main>
    </div>
  );
}
