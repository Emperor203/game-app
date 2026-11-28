import { useState, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { peerSync } from '../utils/peerSync';

const SIZE = 11;
type Stone = 0 | 1 | 2; // 1: Green/Player1, 2: Red/Bot or Player2

function checkWinner(board: Stone[][]): Stone {
  const dirs = [
    [0, 1], [1, 0], [1, 1], [1, -1],
  ];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const s = board[r][c];
      if (!s) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 5; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === s) {
            count++;
          } else break;
        }
        if (count >= 5) return s;
      }
    }
  }
  return 0;
}

type Difficulty = 'easy' | 'medium' | 'hard';

function pickAiMove(board: Stone[][], difficulty: Difficulty): [number, number] | null {
  const candidates: { r: number; c: number; score: number }[] = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];

  const evalLine = (r: number, c: number, who: Stone) => {
    let total = 0;
    for (const [dr, dc] of dirs) {
      let cnt = 1;
      for (const sign of [-1, 1]) {
        for (let k = 1; k < 5; k++) {
          const nr = r + dr * k * sign;
          const nc = c + dc * k * sign;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === who) cnt++;
          else break;
        }
      }
      if (cnt >= 5) total += 100000;
      else if (cnt === 4) total += 5000;
      else if (cnt === 3) total += 400;
      else if (cnt === 2) total += 40;
    }
    return total;
  };

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] !== 0) continue;
      const atk = evalLine(r, c, 2);
      const def = evalLine(r, c, 1) * (difficulty === 'easy' ? 0.35 : difficulty === 'medium' ? 0.85 : 1.05);
      const center = 10 - (Math.abs(r - 5) + Math.abs(c - 5));
      const noise = difficulty === 'easy' ? Math.random() * 80 : difficulty === 'medium' ? Math.random() * 12 : Math.random();
      candidates.push({ r, c, score: atk + def + center + noise });
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  return [candidates[0].r, candidates[0].c];
}

export function DotsGame({ onBack }: { onBack: () => void }) {
  const isOnline = peerSync.connected;
  const myStone: 1 | 2 = peerSync.isHost ? 1 : 2;
  const [mode, setMode] = useState<'ai' | 'pvp'>(isOnline ? 'pvp' : 'ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [board, setBoard] = useState<Stone[][]>(() =>
    Array.from({ length: SIZE }, () => Array(SIZE).fill(0) as Stone[])
  );
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<Stone>(0);

  useEffect(() => {
    if (!isOnline) return;
    return peerSync.subscribeMessages((msg) => {
      if (msg.type === 'MOVE' && msg.gameId === 'dots') {
        const { r, c, stone } = msg.payload as { r: number; c: number; stone: 1 | 2 };
        setBoard((prev) => {
          const next = prev.map((row) => [...row]);
          next[r][c] = stone;
          const w = checkWinner(next);
          if (w) {
            setWinner(w);
            if (w === myStone) sfx.win();
            else sfx.lose();
          } else {
            sfx.move();
            setTurn(stone === 1 ? 2 : 1);
          }
          return next;
        });
      } else if (msg.type === 'RESTART' && msg.gameId === 'dots') {
        setBoard(Array.from({ length: SIZE }, () => Array(SIZE).fill(0) as Stone[]));
        setTurn(1);
        setWinner(0);
      }
    });
  }, [isOnline, myStone]);

  const reset = (nextMode = mode, broadcast = true) => {
    setMode(nextMode);
    setBoard(Array.from({ length: SIZE }, () => Array(SIZE).fill(0) as Stone[]));
    setTurn(1);
    setWinner(0);
    if (isOnline && broadcast) {
      peerSync.send({ type: 'RESTART', gameId: 'dots' });
    }
  };

  const handleCell = (r: number, c: number) => {
    if (winner || board[r][c] !== 0) return;
    if (isOnline && turn !== myStone) return;
    if (!isOnline && mode === 'ai' && turn === 2) return;

    const next = board.map((row) => [...row]);
    next[r][c] = turn;
    sfx.move();
    setBoard(next);

    if (isOnline) {
      peerSync.send({ type: 'MOVE', gameId: 'dots', payload: { r, c, stone: turn } });
    }

    const w = checkWinner(next);
    if (w) {
      setWinner(w);
      sfx.win();
      return;
    }

    if (isOnline || mode === 'pvp') {
      setTurn(turn === 1 ? 2 : 1);
    } else {
      setTurn(2);
      setTimeout(() => {
        const move = pickAiMove(next, difficulty);
        if (!move) return;
        const aiBoard = next.map((row) => [...row]);
        aiBoard[move[0]][move[1]] = 2;
        sfx.move();
        setBoard(aiBoard);
        const w2 = checkWinner(aiBoard);
        if (w2) {
          setWinner(w2);
          sfx.lose();
        } else {
          setTurn(1);
        }
      }, 300);
    }
  };

  return (
    <GameShell
      title="Точки (5 в ряд)"
      accentColor="#28BD66"
      onBack={onBack}
      onRestart={() => reset(mode)}
      rightBadge={mode === 'ai' ? 'Против бота' : 'На двоих'}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-3 max-w-md mx-auto w-full gap-3">
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl">
          <button
            onClick={() => { sfx.click(); reset('ai'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'ai' ? 'bg-[#28BD66] text-white' : 'text-slate-400'}`}
          >
            Против бота
          </button>
          <button
            onClick={() => { sfx.click(); reset('pvp'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'pvp' ? 'bg-[#28BD66] text-white' : 'text-slate-400'}`}
          >
            Вдвоём на 1 экране
          </button>
        </div>

        {mode === 'ai' && (
          <div className="grid grid-cols-3 gap-1.5 w-full bg-[#0F1E33] p-1 rounded-xl">
            {([['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => { sfx.click(); setDifficulty(key); }}
                className={`py-1 rounded-lg text-[11px] font-bold transition ${
                  difficulty === key ? 'bg-emerald-500 text-white' : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div
          className={`w-full rounded-xl py-2 text-center text-sm font-black ${
            winner === 1
              ? 'bg-emerald-500'
              : winner === 2
              ? 'bg-rose-500'
              : 'bg-[#1B3152]'
          }`}
        >
          {winner === 1
            ? 'Победа Жёлтых!'
            : winner === 2
            ? mode === 'ai' ? 'Бот победил!' : 'Победа Красных!'
            : turn === 1
            ? 'Ход Жёлтых (5 в ряд)'
            : mode === 'ai' ? 'Бот думает...' : 'Ход Красных (5 в ряд)'}
        </div>

        <div className="w-full aspect-square bg-[#1E5631] p-2 rounded-2xl border-4 border-[#133820] grid grid-cols-11 gap-0.5 shadow-xl">
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCell(r, c)}
                className="bg-[#28BD66]/30 hover:bg-[#28BD66]/50 rounded-sm flex items-center justify-center relative"
              >
                {cell === 1 && (
                  <span className="w-[78%] h-[78%] rounded-full bg-yellow-400 border-2 border-slate-900 shadow" />
                )}
                {cell === 2 && (
                  <span className="w-[78%] h-[78%] rounded-full bg-rose-500 border-2 border-slate-900 shadow" />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </GameShell>
  );
}
