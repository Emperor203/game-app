import { useState, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Flag, Bomb, Timer } from 'lucide-react';

const ROWS = 9;
const COLS = 9;
const MINES = 10;

interface CellData {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

function createBoard(): CellData[][] {
  const board: CellData[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
  );

  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (!board[r][c].mine) {
      board[r][c].mine = true;
      placed++;
    }
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc].mine) count++;
        }
      }
      board[r][c].adj = count;
    }
  }
  return board;
}

const NUM_COLORS: Record<number, string> = {
  1: 'text-sky-400',
  2: 'text-emerald-400',
  3: 'text-rose-400',
  4: 'text-purple-400',
  5: 'text-amber-400',
  6: 'text-cyan-400',
};

export function MinesweeperGame({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<CellData[][]>(() => createBoard());
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (status !== 'playing') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  const reset = () => {
    setBoard(createBoard());
    setStatus('idle');
    setSeconds(0);
    setFlagMode(false);
  };

  const revealFlood = (b: CellData[][], sr: number, sc: number) => {
    const stack: [number, number][] = [[sr, sc]];
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      const cell = b[r][c];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adj === 0 && !cell.mine) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !b[nr][nc].revealed) {
              stack.push([nr, nc]);
            }
          }
        }
      }
    }
  };

  const handleCell = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    if (status === 'idle') setStatus('playing');

    const next = board.map((row) => row.map((cell) => ({ ...cell })));
    const target = next[r][c];

    if (flagMode) {
      if (target.revealed) return;
      target.flagged = !target.flagged;
      sfx.click();
      setBoard(next);
      return;
    }

    if (target.flagged || target.revealed) return;

    if (target.mine) {
      for (const row of next) {
        for (const cell of row) {
          if (cell.mine) cell.revealed = true;
        }
      }
      setBoard(next);
      setStatus('lost');
      sfx.hit();
      return;
    }

    revealFlood(next, r, c);
    sfx.move();
    setBoard(next);

    const safeRemaining = next.flat().filter((cell) => !cell.mine && !cell.revealed).length;
    if (safeRemaining === 0) {
      setStatus('won');
      sfx.win();
    }
  };

  const flagsUsed = board.flat().filter((c) => c.flagged).length;

  return (
    <GameShell
      title="Сапёр на скорость"
      accentColor="#F5C027"
      onBack={onBack}
      onRestart={reset}
      rightBadge={`Мины: ${MINES - flagsUsed} | ${seconds} сек`}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-3 max-w-md mx-auto w-full gap-3">
        {/* HUD */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1B3152] text-sm font-black">
            <Timer className="w-4 h-4 text-amber-400" />
            <span>{seconds}с</span>
          </div>

          <button
            onClick={() => { sfx.click(); setFlagMode(!flagMode); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-black transition ${
              flagMode ? 'bg-amber-400 text-slate-900 shadow' : 'bg-[#1B3152] text-slate-200'
            }`}
          >
            <Flag className="w-4 h-4" />
            {flagMode ? 'Режим: Флажок' : 'Режим: Копать'}
          </button>
        </div>

        {(status === 'won' || status === 'lost') && (
          <div className={`w-full rounded-xl py-2 text-center font-black text-sm ${status === 'won' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
            {status === 'won' ? `Победа! Время: ${seconds} сек` : 'Бум! Вы попали на мину'}
          </div>
        )}

        {/* 9x9 Grid */}
        <div className="w-full aspect-square bg-[#0F1E33] p-2 rounded-2xl border-4 border-[#27466E] grid grid-cols-9 gap-1 shadow-2xl">
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className={`rounded-lg flex items-center justify-center font-black text-base transition ${
                  cell.revealed
                    ? cell.mine
                      ? 'bg-rose-500 text-white'
                      : 'bg-[#13233A] border border-white/5'
                    : 'bg-[#294B7A] hover:bg-[#335C94] shadow-[0_3px_0_#162B47] active:translate-y-0.5'
                }`}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Bomb className="w-4 h-4" />
                  ) : cell.adj > 0 ? (
                    <span className={NUM_COLORS[cell.adj] ?? 'text-white'}>{cell.adj}</span>
                  ) : (
                    ''
                  )
                ) : cell.flagged ? (
                  <Flag className="w-4 h-4 text-amber-400" />
                ) : (
                  ''
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </GameShell>
  );
}
