import { useState, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';

const SIZE = 8;

interface PieceShape {
  id: string;
  cells: [number, number][];
  color: string;
}

const SHAPES: { cells: [number, number][]; color: string }[] = [
  { cells: [[0, 0]], color: '#38BDF8' },
  { cells: [[0, 0], [0, 1]], color: '#FACC15' },
  { cells: [[0, 0], [1, 0]], color: '#FACC15' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#4ADE80' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: '#4ADE80' },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#F472B6' },
  { cells: [[0, 0], [1, 0], [1, 1]], color: '#FB923C' },
  { cells: [[0, 0], [0, 1], [1, 1]], color: '#A78BFA' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: '#F87171' },
  { cells: [[0, 0], [0, 1], [1, 0], [2, 0]], color: '#2DD4BF' },
];

function randomTray(): (PieceShape | null)[] {
  return [0, 1, 2].map((idx) => {
    const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    return { id: `${Date.now()}-${idx}-${Math.random()}`, ...s };
  });
}

function getPieceBounds(piece: PieceShape) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of piece.cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

function canPlace(grid: (string | null)[][], piece: PieceShape, r: number, c: number): boolean {
  for (const [dr, dc] of piece.cells) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || grid[nr][nc] !== null) return false;
  }
  return true;
}

function hasAnyValidMove(grid: (string | null)[][], tray: (PieceShape | null)[]): boolean {
  for (const piece of tray) {
    if (!piece) continue;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(grid, piece, r, c)) return true;
      }
    }
  }
  return false;
}

export function BlockBlastGame({ onBack }: { onBack: () => void }) {
  const [grid, setGrid] = useState<(string | null)[][]>(() =>
    Array.from({ length: SIZE }, () => Array(SIZE).fill(null))
  );
  const [tray, setTray] = useState<(PieceShape | null)[]>(() => randomTray());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('bb_best') || '0'));
  const [gameOver, setGameOver] = useState(false);

  // Drag & Drop state
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const reset = () => {
    setGrid(Array.from({ length: SIZE }, () => Array(SIZE).fill(null)));
    setTray(randomTray());
    setDraggingIdx(null);
    setDragPos(null);
    setHoverCell(null);
    setScore(0);
    setGameOver(false);
  };

  const placePieceAt = (pieceIdx: number, r: number, c: number) => {
    const piece = tray[pieceIdx];
    if (!piece || !canPlace(grid, piece, r, c)) return false;

    const nextGrid = grid.map((row) => [...row]);
    for (const [dr, dc] of piece.cells) {
      nextGrid[r + dr][c + dc] = piece.color;
    }

    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let rr = 0; rr < SIZE; rr++) {
      if (nextGrid[rr].every((cell) => cell !== null)) fullRows.push(rr);
    }
    for (let cc = 0; cc < SIZE; cc++) {
      if (nextGrid.every((row) => row[cc] !== null)) fullCols.push(cc);
    }

    for (const rr of fullRows) nextGrid[rr] = Array(SIZE).fill(null);
    for (const cc of fullCols) {
      for (let rr = 0; rr < SIZE; rr++) nextGrid[rr][cc] = null;
    }

    const linesCleared = fullRows.length + fullCols.length;
    const earned = piece.cells.length * 10 + linesCleared * linesCleared * 100;
    const nextScore = score + earned;
    setScore(nextScore);
    if (nextScore > best) {
      setBest(nextScore);
      localStorage.setItem('bb_best', String(nextScore));
    }

    if (linesCleared > 0) sfx.score();
    else sfx.move();

    let nextTray = tray.map((p, idx) => (idx === pieceIdx ? null : p));
    if (nextTray.every((p) => p === null)) {
      nextTray = randomTray();
    }

    setGrid(nextGrid);
    setTray(nextTray);

    if (!hasAnyValidMove(nextGrid, nextTray)) {
      setGameOver(true);
      sfx.lose();
    }
    return true;
  };

  const computeGridTarget = (clientX: number, clientY: number, piece: PieceShape): [number, number] | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    // Slight upward offset on touch/cursor so piece sits comfortably above finger/cursor
    const targetY = clientY - 36;
    const targetX = clientX;

    if (
      targetX < rect.left - 16 ||
      targetX > rect.right + 16 ||
      targetY < rect.top - 16 ||
      targetY > rect.bottom + 16
    ) {
      return null;
    }

    const cellW = rect.width / SIZE;
    const cellH = rect.height / SIZE;
    const { rows, cols } = getPieceBounds(piece);

    const centerCol = (targetX - rect.left) / cellW;
    const centerRow = (targetY - rect.top) / cellH;

    const r = Math.round(centerRow - rows / 2);
    const c = Math.round(centerCol - cols / 2);

    if (canPlace(grid, piece, r, c)) {
      return [r, c];
    }
    return null;
  };

  const handlePointerDownPiece = (idx: number, e: React.PointerEvent) => {
    if (gameOver || !tray[idx]) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    sfx.click();
    setDraggingIdx(idx);
    setDragPos({ x: e.clientX, y: e.clientY });
    setHoverCell(computeGridTarget(e.clientX, e.clientY, tray[idx]!));
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingIdx === null || !tray[draggingIdx]) return;
    setDragPos({ x: e.clientX, y: e.clientY });
    setHoverCell(computeGridTarget(e.clientX, e.clientY, tray[draggingIdx]!));
  };

  const handlePointerUp = () => {
    if (draggingIdx === null) return;
    if (hoverCell) {
      placePieceAt(draggingIdx, hoverCell[0], hoverCell[1]);
    }
    setDraggingIdx(null);
    setDragPos(null);
    setHoverCell(null);
  };

  const draggingPiece = draggingIdx !== null ? tray[draggingIdx] : null;

  return (
    <GameShell
      title="Блок Бласт"
      accentColor="#F06595"
      onBack={onBack}
      onRestart={reset}
      rightBadge={`Счёт: ${score} | Рекорд: ${best}`}
    >
      <div
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2 touch-none select-none overflow-hidden"
      >
        <div className="w-full flex justify-between items-center bg-[#1B3152] px-4 py-1.5 rounded-xl shrink-0">
          <div className="text-sm font-black">Очки: <span className="text-pink-300">{score}</span></div>
          <div className="text-xs font-bold text-amber-300">Рекорд: {best}</div>
        </div>

        {gameOver && (
          <div className="w-full rounded-xl py-1.5 bg-rose-500 text-center font-black text-xs shrink-0">
            Нет доступных ходов! Итоговый счёт: {score}
          </div>
        )}

        {/* 8x8 Grid */}
        <div
          ref={gridRef}
          className="w-full max-w-[340px] aspect-square bg-[#0E1B2E] p-2 rounded-2xl border-4 border-[#27466E] grid grid-cols-8 grid-rows-8 gap-1 shadow-2xl shrink-0"
        >
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const isGhost =
                draggingPiece &&
                hoverCell &&
                draggingPiece.cells.some(([dr, dc]) => hoverCell[0] + dr === r && hoverCell[1] + dc === c);

              return (
                <div
                  key={`${r}-${c}`}
                  className="aspect-square rounded-md transition-colors duration-75"
                  style={{
                    backgroundColor: cell ?? (isGhost ? draggingPiece!.color : '#1B3152'),
                    opacity: !cell && isGhost ? 0.55 : 1,
                    boxShadow: cell ? 'inset 0 -3px 0 rgba(0,0,0,0.25)' : undefined,
                  }}
                />
              );
            })
          )}
        </div>

        {/* 3 Piece Tray */}
        <div className="w-full grid grid-cols-3 gap-2 pb-1 shrink-0">
          {tray.map((piece, idx) => {
            const isBeingDragged = draggingIdx === idx;
            const bounds = piece ? getPieceBounds(piece) : null;
            return (
              <div
                key={piece ? piece.id : `empty-${idx}`}
                onPointerDown={(e) => handlePointerDownPiece(idx, e)}
                className={`h-20 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing ${
                  isBeingDragged ? 'opacity-25' : ''
                }`}
              >
                {piece && bounds && (
                  <div className="grid gap-1 pointer-events-none" style={{ gridTemplateColumns: `repeat(${bounds.cols}, 14px)` }}>
                    {Array.from({ length: bounds.rows }).map((_, rr) =>
                      Array.from({ length: bounds.cols }).map((__, cc) => {
                        const has = piece.cells.some(([dr, dc]) => dr === rr && dc === cc);
                        return (
                          <div
                            key={`${rr}-${cc}`}
                            className="w-3.5 h-3.5 rounded-sm"
                            style={{ backgroundColor: has ? piece.color : 'transparent' }}
                          />
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Floating Dragged Piece */}
        {draggingPiece && dragPos && (
          <div
            className="fixed z-50 pointer-events-none"
            style={{
              left: dragPos.x,
              top: dragPos.y - 36,
              transform: 'translate(-50%, -50%) scale(1.15)',
            }}
          >
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${getPieceBounds(draggingPiece).cols}, 30px)` }}>
              {Array.from({ length: getPieceBounds(draggingPiece).rows }).map((_, rr) =>
                Array.from({ length: getPieceBounds(draggingPiece).cols }).map((__, cc) => {
                  const has = draggingPiece.cells.some(([dr, dc]) => dr === rr && dc === cc);
                  return (
                    <div
                      key={`${rr}-${cc}`}
                      className="w-[30px] h-[30px] rounded-md"
                      style={{
                        backgroundColor: has ? draggingPiece.color : 'transparent',
                        boxShadow: has ? '0 4px 12px rgba(0,0,0,0.45), inset 0 -3px 0 rgba(0,0,0,0.25)' : undefined,
                      }}
                    />
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
}
