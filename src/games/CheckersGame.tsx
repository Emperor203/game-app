import { useState, useRef, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { peerSync } from '../utils/peerSync';

type Piece = 0 | 1 | 2 | 3 | 4; // 1: White, 2: Black, 3: White King, 4: Black King

interface Move {
  from: [number, number];
  to: [number, number];
  capture?: [number, number];
}

function createInitialBoard(): Piece[][] {
  const b: Piece[][] = Array.from({ length: 8 }, () => Array(8).fill(0) as Piece[]);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = 2;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  return b;
}

function ownerOf(p: Piece): 0 | 1 | 2 {
  if (p === 1 || p === 3) return 1;
  if (p === 2 || p === 4) return 2;
  return 0;
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// Get capture moves for a single piece at (r, c) following Russian Checkers rules
function getCapturesForPiece(board: Piece[][], r: number, c: number): Move[] {
  const p = board[r][c];
  const player = ownerOf(p);
  if (!player) return [];
  const isKing = p === 3 || p === 4;
  const captures: Move[] = [];
  const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  for (const [dr, dc] of dirs) {
    if (!isKing) {
      const mr = r + dr;
      const mc = c + dc;
      const jr = r + dr * 2;
      const jc = c + dc * 2;
      if (inBounds(jr, jc)) {
        const midOwner = ownerOf(board[mr][mc]);
        if (midOwner !== 0 && midOwner !== player && board[jr][jc] === 0) {
          captures.push({ from: [r, c], to: [jr, jc], capture: [mr, mc] });
        }
      }
    } else {
      // Russian King (Дамка): slides any distance, jumps 1 enemy, lands on any empty square behind it
      let nr = r + dr;
      let nc = c + dc;
      let enemyPos: [number, number] | null = null;
      while (inBounds(nr, nc)) {
        const cellOwner = ownerOf(board[nr][nc]);
        if (cellOwner === player) break;
        if (cellOwner !== 0) {
          if (enemyPos) break; // two pieces in a row
          enemyPos = [nr, nc];
        } else if (enemyPos) {
          captures.push({ from: [r, c], to: [nr, nc], capture: enemyPos });
        }
        nr += dr;
        nc += dc;
      }
    }
  }
  return captures;
}

function getNormalMovesForPiece(board: Piece[][], r: number, c: number): Move[] {
  const p = board[r][c];
  const player = ownerOf(p);
  if (!player) return [];
  const isKing = p === 3 || p === 4;
  const moves: Move[] = [];

  if (!isKing) {
    const dirs = player === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc] === 0) {
        moves.push({ from: [r, c], to: [nr, nc] });
      }
    }
  } else {
    for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc) && board[nr][nc] === 0) {
        moves.push({ from: [r, c], to: [nr, nc] });
        nr += dr;
        nc += dc;
      }
    }
  }
  return moves;
}

function getMovesForPlayer(board: Piece[][], player: 1 | 2, forcedFrom: [number, number] | null): Move[] {
  if (forcedFrom) {
    return getCapturesForPiece(board, forcedFrom[0], forcedFrom[1]);
  }
  const captures: Move[] = [];
  const normals: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (ownerOf(board[r][c]) !== player) continue;
      captures.push(...getCapturesForPiece(board, r, c));
      normals.push(...getNormalMovesForPiece(board, r, c));
    }
  }
  return captures.length > 0 ? captures : normals;
}

function applyMove(board: Piece[][], move: Move): Piece[][] {
  const next = board.map((r) => [...r]);
  let piece = next[move.from[0]][move.from[1]];
  next[move.from[0]][move.from[1]] = 0;
  if (move.capture) {
    next[move.capture[0]][move.capture[1]] = 0;
  }
  // Immediate promotion to King in Russian Checkers
  if (piece === 1 && move.to[0] === 0) piece = 3;
  if (piece === 2 && move.to[0] === 7) piece = 4;
  next[move.to[0]][move.to[1]] = piece;
  return next;
}

type Difficulty = 'easy' | 'medium' | 'hard';

export function CheckersGame({ onBack }: { onBack: () => void }) {
  const isOnline = peerSync.connected;
  const myColor: 1 | 2 = peerSync.isHost ? 1 : 2;
  const [mode, setMode] = useState<'ai' | 'pvp'>(isOnline ? 'pvp' : 'ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [board, setBoard] = useState<Piece[][]>(() => createInitialBoard());
  const [turn, setTurn] = useState<1 | 2>(1);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [chainFrom, setChainFrom] = useState<[number, number] | null>(null);
  const [winner, setWinner] = useState<0 | 1 | 2>(0);
  const [dragFrom, setDragFrom] = useState<[number, number] | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const clearAiTimer = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAiTimer();
  }, []);

  useEffect(() => {
    if (!isOnline) return;
    return peerSync.subscribeMessages((msg) => {
      if (msg.type === 'MOVE' && msg.gameId === 'checkers') {
        const { nextBoard, nextTurn, win } = msg.payload as {
          nextBoard: Piece[][];
          nextTurn: 1 | 2;
          win: 0 | 1 | 2;
        };
        setBoard(nextBoard);
        setTurn(nextTurn);
        setChainFrom(null);
        setSelected(null);
        if (win) {
          setWinner(win);
          if (win === myColor) sfx.win();
          else sfx.lose();
        } else {
          sfx.move();
        }
      } else if (msg.type === 'RESTART' && msg.gameId === 'checkers') {
        setBoard(createInitialBoard());
        setTurn(1);
        setSelected(null);
        setChainFrom(null);
        setWinner(0);
      }
    });
  }, [isOnline, myColor]);

  const reset = (nextMode = mode) => {
    clearAiTimer();
    setMode(nextMode);
    setBoard(createInitialBoard());
    setTurn(1);
    setSelected(null);
    setChainFrom(null);
    setDragFrom(null);
    setDragPos(null);
    setWinner(0);
    if (isOnline) {
      peerSync.send({ type: 'RESTART', gameId: 'checkers' });
    }
  };

  const validMoves = getMovesForPlayer(board, turn, chainFrom);
  const mustCapture = validMoves.some((m) => !!m.capture);
  const selectedMoves = selected
    ? validMoves.filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])
    : [];

  const runAiStep = (currentBoard: Piece[][], forcedFrom: [number, number] | null) => {
    clearAiTimer();
    aiTimerRef.current = window.setTimeout(() => {
      const aiMoves = getMovesForPlayer(currentBoard, 2, forcedFrom);
      if (aiMoves.length === 0) {
        setWinner(1);
        sfx.win();
        return;
      }

      let chosen = aiMoves[Math.floor(Math.random() * aiMoves.length)];
      if (difficulty !== 'easy') {
        let bestScore = -9999;
        for (const m of aiMoves) {
          const nextB = applyMove(currentBoard, m);
          let sc = m.capture ? 30 : 0;
          if (m.to[0] === 7) sc += 25; // King promotion
          sc += m.to[0] * 1.5; // Advance forward
          if (difficulty === 'hard') {
            // Avoid moves that allow immediate enemy capture
            const oppCaptures = getMovesForPlayer(nextB, 1, null).filter((om) => !!om.capture).length;
            sc -= oppCaptures * 22;
            const chainMore = m.capture ? getCapturesForPiece(nextB, m.to[0], m.to[1]).length : 0;
            sc += chainMore * 20;
          }
          sc += Math.random() * (difficulty === 'medium' ? 8 : 1.5);
          if (sc > bestScore) {
            bestScore = sc;
            chosen = m;
          }
        }
      }
      const afterAi = applyMove(currentBoard, chosen);
      if (chosen.capture) sfx.hit();
      else sfx.move();
      setBoard(afterAi);

      // Check if AI must continue capturing with the same piece
      if (chosen.capture) {
        const moreCaptures = getCapturesForPiece(afterAi, chosen.to[0], chosen.to[1]);
        if (moreCaptures.length > 0) {
          runAiStep(afterAi, chosen.to);
          return;
        }
      }

      const pMoves = getMovesForPlayer(afterAi, 1, null);
      if (pMoves.length === 0) {
        setWinner(2);
        sfx.lose();
      } else {
        setTurn(1);
        setChainFrom(null);
        setSelected(null);
      }
    }, 420);
  };

  const handleCell = (r: number, c: number) => {
    if (winner) return;
    if (isOnline && turn !== myColor) return;
    if (!isOnline && mode === 'ai' && turn === 2) return;

    const targetMove = selectedMoves.find((m) => m.to[0] === r && m.to[1] === c);
    if (targetMove) {
      const nextBoard = applyMove(board, targetMove);
      if (targetMove.capture) sfx.hit();
      else sfx.move();
      setBoard(nextBoard);

      // Multi-jump check in Russian Checkers!
      if (targetMove.capture) {
        const moreCaptures = getCapturesForPiece(nextBoard, targetMove.to[0], targetMove.to[1]);
        if (moreCaptures.length > 0) {
          setChainFrom(targetMove.to);
          setSelected(targetMove.to);
          if (isOnline) {
            peerSync.send({ type: 'MOVE', gameId: 'checkers', payload: { nextBoard, nextTurn: turn, win: 0 } });
          }
          return; // Keep same player's turn!
        }
      }

      setChainFrom(null);
      setSelected(null);
      const nextTurn: 1 | 2 = turn === 1 ? 2 : 1;
      const nextMoves = getMovesForPlayer(nextBoard, nextTurn, null);
      if (nextMoves.length === 0) {
        setWinner(turn);
        if (isOnline) {
          peerSync.send({ type: 'MOVE', gameId: 'checkers', payload: { nextBoard, nextTurn, win: turn } });
        }
        if (turn === 1 || (isOnline && turn === myColor)) sfx.win();
        else sfx.lose();
        return;
      }

      setTurn(nextTurn);
      if (isOnline) {
        peerSync.send({ type: 'MOVE', gameId: 'checkers', payload: { nextBoard, nextTurn, win: 0 } });
      } else if (mode === 'ai' && nextTurn === 2) {
        runAiStep(nextBoard, null);
      }
      return;
    }

    // If locked in a multi-jump chain, only allow selecting that piece
    if (chainFrom) {
      if (r === chainFrom[0] && c === chainFrom[1]) {
        setSelected(chainFrom);
      }
      return;
    }

    if (ownerOf(board[r][c]) === turn) {
      sfx.click();
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const handlePointerDownCell = (r: number, c: number, e: React.PointerEvent) => {
    if (winner) return;
    if (isOnline && turn !== myColor) return;
    if (!isOnline && mode === 'ai' && turn === 2) return;
    if (chainFrom && (r !== chainFrom[0] || c !== chainFrom[1])) return;
    if (ownerOf(board[r][c]) !== turn) return;

    sfx.click();
    setSelected([r, c]);
    setDragFrom([r, c]);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    if (!dragFrom) return;
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleBoardPointerUp = (e: React.PointerEvent) => {
    if (!dragFrom || !boardRef.current) {
      setDragFrom(null);
      setDragPos(null);
      return;
    }
    const rect = boardRef.current.getBoundingClientRect();
    const col = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    const row = Math.floor(((e.clientY - rect.top) / rect.height) * 8);

    setDragFrom(null);
    setDragPos(null);

    if (row >= 0 && row < 8 && col >= 0 && col < 8) {
      if (row !== dragFrom[0] || col !== dragFrom[1]) {
        const move = validMoves.find(
          (m) => m.from[0] === dragFrom[0] && m.from[1] === dragFrom[1] && m.to[0] === row && m.to[1] === col
        );
        if (move) {
          handleCell(row, col);
        }
      }
    }
  };

  return (
    <GameShell
      title="Русские шашки"
      accentColor="#F28E26"
      onBack={() => { clearAiTimer(); onBack(); }}
      onRestart={() => reset(mode)}
      rightBadge={mode === 'ai' ? 'Против бота' : 'На двоих'}
    >
      <div
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleBoardPointerUp}
        onPointerCancel={handleBoardPointerUp}
        className="flex-1 flex flex-col items-center justify-center p-3 max-w-md mx-auto w-full gap-3 touch-none select-none"
      >
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl">
          <button
            onClick={() => { sfx.click(); reset('ai'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'ai' ? 'bg-[#F28E26] text-white' : 'text-slate-400'}`}
          >
            Против бота
          </button>
          <button
            onClick={() => { sfx.click(); reset('pvp'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'pvp' ? 'bg-[#F28E26] text-white' : 'text-slate-400'}`}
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
                  difficulty === key ? 'bg-amber-500 text-slate-900' : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div
          className={`w-full rounded-xl py-2 text-center text-sm font-black ${
            winner === 1 ? 'bg-emerald-500' : winner === 2 ? 'bg-rose-500' : 'bg-[#1B3152]'
          }`}
        >
          {winner === 1
            ? 'Победа Белых!'
            : winner === 2
            ? mode === 'ai' ? 'Бот победил!' : 'Победа Чёрных!'
            : chainFrom
            ? 'Бейте следующую шашку!'
            : turn === 1
            ? mustCapture ? 'Ход Белых (Обязательный бой!)' : 'Ход Белых'
            : mode === 'ai'
            ? 'Бот ходит...'
            : mustCapture ? 'Ход Чёрных (Обязательный бой!)' : 'Ход Чёрных'}
        </div>

        <div
          ref={boardRef}
          className="w-full aspect-square rounded-2xl overflow-hidden border-4 border-[#7C3F0D] grid grid-cols-8 grid-rows-8 shadow-2xl touch-none"
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isDragged = dragFrom?.[0] === r && dragFrom?.[1] === c;
              const isTarget = selectedMoves.some((m) => m.to[0] === r && m.to[1] === c);
              const canMoveThis =
                ownerOf(cell) === turn &&
                validMoves.some((m) => m.from[0] === r && m.from[1] === c);

              return (
                <button
                  key={`${r}-${c}`}
                  onPointerDown={(e) => handlePointerDownCell(r, c, e)}
                  onClick={() => handleCell(r, c)}
                  className={`aspect-square w-full h-full flex items-center justify-center relative ${
                    isDark ? 'bg-[#9A531C]' : 'bg-[#F3D5A5]'
                  } ${isSel ? 'ring-4 ring-inset ring-yellow-300' : ''}`}
                >
                  {isTarget && (
                    <span className="w-4 h-4 rounded-full bg-emerald-400/90 ring-2 ring-white animate-pulse z-10" />
                  )}
                  {cell !== 0 && !isDragged && (
                    <span
                      className={`w-[78%] aspect-square rounded-full border-2 flex items-center justify-center font-black text-sm shadow-md ${
                        ownerOf(cell) === 1
                          ? 'bg-[#FFFDF7] border-slate-400 text-amber-600'
                          : 'bg-[#1E293B] border-slate-600 text-amber-400'
                      } ${mustCapture && canMoveThis && !isSel ? 'ring-2 ring-amber-300' : ''}`}
                    >
                      {(cell === 3 || cell === 4) && '♛'}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {dragFrom && dragPos && board[dragFrom[0]][dragFrom[1]] !== 0 && (
          <div
            className="fixed z-50 pointer-events-none w-11 h-11 rounded-full border-2 flex items-center justify-center font-black text-base shadow-2xl"
            style={{
              left: dragPos.x,
              top: dragPos.y,
              transform: 'translate(-50%, -50%) scale(1.15)',
              backgroundColor: ownerOf(board[dragFrom[0]][dragFrom[1]]) === 1 ? '#FFFDF7' : '#1E293B',
              borderColor: ownerOf(board[dragFrom[0]][dragFrom[1]]) === 1 ? '#94A3B8' : '#475569',
              color: ownerOf(board[dragFrom[0]][dragFrom[1]]) === 1 ? '#D97706' : '#FBBF24',
            }}
          >
            {(board[dragFrom[0]][dragFrom[1]] === 3 || board[dragFrom[0]][dragFrom[1]] === 4) && '♛'}
          </div>
        )}
      </div>
    </GameShell>
  );
}
