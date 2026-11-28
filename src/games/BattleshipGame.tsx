import { useState, useRef, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Shuffle, Crosshair, Shield, RotateCw, Play } from 'lucide-react';

type Cell = 0 | 1 | 2 | 3; // 0: empty, 1: ship, 2: miss, 3: hit

const SIZE = 10;
const SHIPS = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
const COL_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];

function createEmptyBoard(): Cell[][] {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0) as Cell[]);
}

function canPlaceShip(board: Cell[][], r: number, c: number, len: number, horiz: boolean): boolean {
  for (let i = 0; i < len; i++) {
    const nr = horiz ? r : r + i;
    const nc = horiz ? c + i : c;
    if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) return false;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = nr + dr;
        const cc = nc + dc;
        if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE && board[rr][cc] === 1) {
          return false;
        }
      }
    }
  }
  return true;
}

function placeRandomShips(): Cell[][] {
  const board = createEmptyBoard();
  for (const len of SHIPS) {
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 200) {
      attempts++;
      const horiz = Math.random() > 0.5;
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      if (canPlaceShip(board, r, c, len, horiz)) {
        for (let i = 0; i < len; i++) {
          board[horiz ? r : r + i][horiz ? c + i : c] = 1;
        }
        placed = true;
      }
    }
  }
  return board;
}

function countShipCells(board: Cell[][]): number {
  let count = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell === 1) count++;
    }
  }
  return count;
}

// If the ship at (hr, hc) is completely sunk, mark all surrounding empty cells as miss (2)
function markSunkHaloIfSunk(board: Cell[][], hr: number, hc: number): boolean {
  const visited = new Set<string>();
  const stack: [number, number][] = [[hr, hc]];
  const shipCells: [number, number][] = [];

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const key = `${r}-${c}`;
    if (visited.has(key)) continue;
    visited.add(key);
    shipCells.push([r, c]);

    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        if (board[nr][nc] === 1) return false; // still has unhit part
        if (board[nr][nc] === 3 && !visited.has(`${nr}-${nc}`)) {
          stack.push([nr, nc]);
        }
      }
    }
  }

  for (const [sr, sc] of shipCells) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = sr + dr;
        const nc = sc + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === 0) {
          board[nr][nc] = 2;
        }
      }
    }
  }
  return true;
}

interface ShipRect {
  r: number;
  c: number;
  len: number;
  horiz: boolean;
}

function extractShips(board: Cell[][]): ShipRect[] {
  const visited = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const ships: ShipRect[] = [];
  const isShip = (r: number, c: number) => board[r][c] === 1 || board[r][c] === 3;

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (!isShip(r, c) || visited[r][c]) continue;
      visited[r][c] = true;
      let len = 1;
      let horiz = true;

      if (c + 1 < SIZE && isShip(r, c + 1)) {
        horiz = true;
        while (c + len < SIZE && isShip(r, c + len)) {
          visited[r][c + len] = true;
          len++;
        }
      } else if (r + 1 < SIZE && isShip(r + 1, c)) {
        horiz = false;
        while (r + len < SIZE && isShip(r + len, c)) {
          visited[r + len][c] = true;
          len++;
        }
      }
      ships.push({ r, c, len, horiz });
    }
  }
  return ships;
}

function CoordGrid({
  board,
  onCellClick,
  hideShips = false,
  compact = false,
  gridRef,
  previewCells,
  previewValid = true,
}: {
  board: Cell[][];
  onCellClick?: (r: number, c: number) => void;
  hideShips?: boolean;
  compact?: boolean;
  gridRef?: React.RefObject<HTMLDivElement | null>;
  previewCells?: [number, number][];
  previewValid?: boolean;
}) {
  const ships = hideShips ? [] : extractShips(board);

  return (
    <div className={`bg-[#0E1B2E] p-1.5 rounded-xl border-2 border-[#25456E] mx-auto w-full ${compact ? 'max-w-[235px]' : 'max-w-[300px]'}`}>
      {/* Top Letters */}
      <div className="grid grid-cols-11 gap-0.5 mb-0.5">
        <div />
        {COL_LETTERS.map((ch) => (
          <div key={ch} className="text-center text-[9px] font-black text-sky-300/80 leading-none">
            {ch}
          </div>
        ))}
      </div>

      {/* Rows 1..10 + 10x10 Grid with SVG Warship Overlay */}
      <div className="grid grid-cols-11 gap-0.5 items-stretch">
        {/* Left Numbers Column */}
        <div className="grid grid-rows-10 gap-0.5">
          {board.map((_, r) => (
            <div key={r} className="flex items-center justify-end pr-0.5 text-[9px] font-black text-sky-300/80 leading-none">
              {r + 1}
            </div>
          ))}
        </div>

        {/* 10x10 Water + Ship Overlay */}
        <div ref={gridRef} className="col-span-10 relative">
          <div className="grid grid-cols-10 grid-rows-10 gap-0.5">
            {board.map((row, r) =>
              row.map((cell, c) => {
                const isPreview = previewCells?.some(([pr, pc]) => pr === r && pc === c);
                return (
                  <button
                    key={`${r}-${c}`}
                    disabled={!onCellClick}
                    onClick={() => onCellClick?.(r, c)}
                    className={`aspect-square rounded-[4px] flex items-center justify-center font-black transition relative ${
                      compact ? 'text-[9px]' : 'text-[11px]'
                    } ${
                      isPreview
                        ? previewValid
                          ? 'bg-emerald-400/75 ring-1 ring-emerald-200'
                          : 'bg-rose-500/75 ring-1 ring-rose-200'
                        : cell === 3 && hideShips
                        ? 'bg-rose-500 text-white'
                        : cell === 2
                        ? 'bg-[#1D3557] text-sky-300/60'
                        : onCellClick
                        ? 'bg-[#2998F2]/25 hover:bg-[#2998F2]/50 active:scale-90'
                        : 'bg-[#162944]'
                    }`}
                  >
                    {cell === 3 && hideShips ? '✕' : cell === 2 ? '•' : ''}
                  </button>
                );
              })
            )}
          </div>

          {/* Real Cartoon Warships SVG Overlay (matches menu icon style) */}
          {!hideShips && (
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
              {ships.map((s) => {
                const x = s.c * 10 + 0.5;
                const y = s.r * 10 + 0.5;
                const w = (s.horiz ? s.len : 1) * 10 - 1.0;
                const h = (s.horiz ? 1 : s.len) * 10 - 1.0;
                const cx = x + w / 2;
                const cy = y + h / 2;

                // Draw side-view cartoon warship (like the menu icon!)
                // If vertical, rotate -90 around its center and swap width/height
                const lenPx = s.len * 10 - 1.0;
                const thickPx = 9.0;
                const sx = cx - lenPx / 2;
                const sy = cy - thickPx / 2;
                const transform = s.horiz ? undefined : `rotate(-90 ${cx} ${cy})`;

                return (
                  <g key={`${s.r}-${s.c}`} transform={transform}>
                    {/* Distinct details by ship length (1, 2, 3, 4) */}
                    {s.len === 4 && (
                      <>
                        {/* Twin funnels + radar mast for 4-deck Battleship */}
                        <rect x={cx - 6} y={sy + 0.2} width={2.4} height={2.8} rx={0.4} fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.55" />
                        <rect x={cx - 6} y={sy + 0.2} width={2.4} height={1.0} fill="#EF4444" stroke="#1E293B" strokeWidth="0.45" />
                        <rect x={cx + 3.5} y={sy + 0.2} width={2.4} height={2.8} rx={0.4} fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.55" />
                        <rect x={cx + 3.5} y={sy + 0.2} width={2.4} height={1.0} fill="#EF4444" stroke="#1E293B" strokeWidth="0.45" />
                        <line x1={cx} y1={sy + 0.1} x2={cx} y2={sy + 2.5} stroke="#F8FAFC" strokeWidth="0.6" />
                        <rect x={cx - 8} y={sy + 2.3} width={16} height={2.6} rx={0.7} fill="#CBD5E1" stroke="#1E293B" strokeWidth="0.6" />
                      </>
                    )}
                    {s.len === 3 && (
                      <>
                        {/* Cruiser: 1 funnel + bow turret + bridge */}
                        <rect x={cx - 2.5} y={sy + 0.3} width={2.6} height={2.7} rx={0.4} fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.55" />
                        <rect x={cx - 2.5} y={sy + 0.3} width={2.6} height={1.0} fill="#EF4444" stroke="#1E293B" strokeWidth="0.45" />
                        <rect x={cx - 5.5} y={sy + 2.4} width={10} height={2.5} rx={0.7} fill="#CBD5E1" stroke="#1E293B" strokeWidth="0.6" />
                        <line x1={sx + lenPx - 5} y1={sy + 4.2} x2={sx + lenPx - 1.5} y2={sy + 3.8} stroke="#1E293B" strokeWidth="0.8" strokeLinecap="round" />
                      </>
                    )}
                    {s.len === 2 && (
                      <>
                        {/* Destroyer: compact cabin + small funnel */}
                        <rect x={cx - 1.2} y={sy + 0.5} width={2.2} height={2.5} rx={0.4} fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.55" />
                        <rect x={cx - 1.2} y={sy + 0.5} width={2.2} height={0.9} fill="#F97316" stroke="#1E293B" strokeWidth="0.45" />
                        <rect x={cx - 4} y={sy + 2.5} width={8} height={2.4} rx={0.6} fill="#E2E8F0" stroke="#1E293B" strokeWidth="0.6" />
                      </>
                    )}
                    {s.len === 1 && (
                      <>
                        {/* Patrol boat: cute round cabin + flag/antenna */}
                        <line x1={cx + 1.5} y1={sy + 0.6} x2={cx + 1.5} y2={sy + 3.0} stroke="#F8FAFC" strokeWidth="0.5" />
                        <rect x={cx - 2.2} y={sy + 2.4} width={4.4} height={2.5} rx={0.9} fill="#F8FAFC" stroke="#1E293B" strokeWidth="0.6" />
                      </>
                    )}

                    {/* Side-view Slanted Ship Hull */}
                    <polygon
                      points={`${sx + 0.4},${sy + 4.8} ${sx + lenPx - 0.4},${sy + 4.8} ${sx + lenPx - 1.8},${sy + 8.3} ${sx + 1.8},${sy + 8.3}`}
                      fill={s.len === 4 ? '#64748B' : s.len === 3 ? '#78909C' : s.len === 2 ? '#94A3B8' : '#60A5FA'}
                      stroke="#1E293B"
                      strokeWidth="0.75"
                      strokeLinejoin="round"
                    />
                    {/* Blue Portholes (окошки) */}
                    {Array.from({ length: s.len }).map((_, idx) => (
                      <circle
                        key={idx}
                        cx={sx + 4.5 + idx * 10}
                        cy={sy + 6.5}
                        r={0.95}
                        fill="#38BDF8"
                        stroke="#1E293B"
                        strokeWidth="0.45"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Hit Explosions on Player Ships */}
              {board.map((row, r) =>
                row.map((cell, c) =>
                  cell === 3 ? (
                    <g key={`hit-${r}-${c}`}>
                      <circle cx={c * 10 + 5} cy={r * 10 + 5} r="3.4" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.7" />
                      <path
                        d={`M${c * 10 + 3.4} ${r * 10 + 3.4} L${c * 10 + 6.6} ${r * 10 + 6.6} M${c * 10 + 6.6} ${r * 10 + 3.4} L${c * 10 + 3.4} ${r * 10 + 6.6}`}
                        stroke="#FFFFFF"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                      />
                    </g>
                  ) : null
                )
              )}
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

type Difficulty = 'easy' | 'medium' | 'hard';

export function BattleshipGame({ onBack }: { onBack: () => void }) {
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [phase, setPhase] = useState<'setup' | 'battle'>('setup');
  const [myBoard, setMyBoard] = useState<Cell[][]>(() => createEmptyBoard());
  const [shipIndex, setShipIndex] = useState(0);
  const [horiz, setHoriz] = useState(true);

  const [enemyBoard, setEnemyBoard] = useState<Cell[][]>(() => placeRandomShips());
  const [turn, setTurn] = useState<'player' | 'ai'>('player');
  const [winner, setWinner] = useState<'player' | 'ai' | null>(null);
  const [status, setStatus] = useState('Перетащите корабль на поле или нажмите клетку');
  const [aiQueue, setAiQueue] = useState<[number, number][]>([]);
  const [draggingShip, setDraggingShip] = useState(false);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverStart, setHoverStart] = useState<[number, number] | null>(null);
  const setupGridRef = useRef<HTMLDivElement | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const restart = () => {
    clearTimer();
    setPhase('setup');
    setMyBoard(createEmptyBoard());
    setShipIndex(0);
    setHoriz(true);
    setEnemyBoard(placeRandomShips());
    setTurn('player');
    setWinner(null);
    setAiQueue([]);
    setStatus('Расставьте корабли: выберите клетку');
  };

  const handlePlaceManual = (r: number, c: number) => {
    if (phase !== 'setup' || shipIndex >= SHIPS.length) return;
    const len = SHIPS[shipIndex];
    if (!canPlaceShip(myBoard, r, c, len, horiz)) {
      sfx.hit();
      setStatus('Сюда нельзя! Корабли не должны касаться друг друга');
      return;
    }
    const next = myBoard.map((row) => [...row]);
    for (let i = 0; i < len; i++) {
      next[horiz ? r : r + i][horiz ? c + i : c] = 1;
    }
    sfx.move();
    setMyBoard(next);
    const nextIdx = shipIndex + 1;
    setShipIndex(nextIdx);
    if (nextIdx >= SHIPS.length) {
      setStatus('Все корабли расставлены! Нажмите «В бой!»');
    } else {
      setStatus(`Поставьте корабль длиной ${SHIPS[nextIdx]}`);
    }
  };

  const handleAutoPlace = () => {
    sfx.click();
    setMyBoard(placeRandomShips());
    setShipIndex(SHIPS.length);
    setStatus('Флот расставлен! Нажмите «В бой!»');
  };

  const startBattle = () => {
    if (shipIndex < SHIPS.length) return;
    sfx.score();
    setPhase('battle');
    setStatus('Бой начался! Ваш выстрел');
  };

  const aiShoot = (currentMyBoard: Cell[][], queue: [number, number][]) => {
    clearTimer();
    const nextBoard = currentMyBoard.map((r) => [...r]);
    let target: [number, number] | undefined;
    const nextQueue = [...queue];

    while (nextQueue.length > 0) {
      const candidate = nextQueue.shift()!;
      if (nextBoard[candidate[0]][candidate[1]] === 0 || nextBoard[candidate[0]][candidate[1]] === 1) {
        target = candidate;
        break;
      }
    }

    if (!target) {
      const avail: [number, number][] = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (nextBoard[r][c] === 0 || nextBoard[r][c] === 1) avail.push([r, c]);
        }
      }
      if (avail.length === 0) return;
      if (difficulty === 'hard') {
        const parity = avail.filter(([r, c]) => (r + c) % 2 === 0);
        const pool = parity.length > 0 ? parity : avail;
        target = pool[Math.floor(Math.random() * pool.length)];
      } else {
        target = avail[Math.floor(Math.random() * avail.length)];
      }
    }

    const [tr, tc] = target;
    const coordText = `${COL_LETTERS[tc]}${tr + 1}`;
    if (nextBoard[tr][tc] === 1) {
      nextBoard[tr][tc] = 3;
      const sunk = markSunkHaloIfSunk(nextBoard, tr, tc);
      sfx.hit();
      const neighbors: [number, number][] =
        sunk || difficulty === 'easy'
          ? []
          : ([
              [tr - 1, tc],
              [tr + 1, tc],
              [tr, tc - 1],
              [tr, tc + 1],
            ].filter(([nr, nc]) => nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) as [number, number][]);
      const updatedQueue = sunk ? [] : [...nextQueue, ...neighbors];
      setMyBoard(nextBoard);
      setAiQueue(updatedQueue);

      if (countShipCells(nextBoard) === 0) {
        setWinner('ai');
        setStatus('Бот потопил весь ваш флот!');
        sfx.lose();
        return;
      }
      setStatus(`Бот (${coordText}) ${sunk ? 'потопил корабль' : 'попал'}! Стреляет ещё...`);
      aiTimerRef.current = window.setTimeout(() => aiShoot(nextBoard, updatedQueue), 550);
    } else {
      nextBoard[tr][tc] = 2;
      sfx.move();
      setMyBoard(nextBoard);
      setAiQueue(nextQueue);
      setTurn('player');
      setStatus(`Бот (${coordText}) — мимо. Ваш выстрел!`);
    }
  };

  const handleFire = (r: number, c: number) => {
    if (phase !== 'battle' || winner || turn !== 'player') return;
    if (enemyBoard[r][c] === 2 || enemyBoard[r][c] === 3) return;

    const coordText = `${COL_LETTERS[c]}${r + 1}`;
    const nextEnemy = enemyBoard.map((row) => [...row]);
    if (nextEnemy[r][c] === 1) {
      nextEnemy[r][c] = 3;
      const sunk = markSunkHaloIfSunk(nextEnemy, r, c);
      setEnemyBoard(nextEnemy);
      sfx.hit();

      if (countShipCells(nextEnemy) === 0) {
        setWinner('player');
        setStatus('Победа! Вы потопили все корабли!');
        sfx.win();
        return;
      }
      setStatus(`${coordText}: ${sunk ? 'Потопил! Стреляйте ещё' : 'Попадание! Стреляйте ещё'}`);
    } else {
      nextEnemy[r][c] = 2;
      setEnemyBoard(nextEnemy);
      sfx.move();
      setTurn('ai');
      setStatus(`${coordText}: Мимо! Ход бота...`);
      aiTimerRef.current = window.setTimeout(() => aiShoot(myBoard, aiQueue), 550);
    }
  };

  const currentShipLen = shipIndex < SHIPS.length ? SHIPS[shipIndex] : 0;

  const computeShipTarget = (clientX: number, clientY: number): [number, number] | null => {
    const el = setupGridRef.current;
    if (!el || currentShipLen === 0) return null;
    const rect = el.getBoundingClientRect();
    const targetX = clientX;
    const targetY = clientY - 28;
    if (
      targetX < rect.left - 12 ||
      targetX > rect.right + 12 ||
      targetY < rect.top - 12 ||
      targetY > rect.bottom + 12
    ) {
      return null;
    }
    const cellW = rect.width / SIZE;
    const cellH = rect.height / SIZE;
    const centerC = (targetX - rect.left) / cellW;
    const centerR = (targetY - rect.top) / cellH;
    const r = horiz ? Math.floor(centerR) : Math.round(centerR - currentShipLen / 2);
    const c = horiz ? Math.round(centerC - currentShipLen / 2) : Math.floor(centerC);
    if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
    return [r, c];
  };

  const handleStartShipDrag = (e: React.PointerEvent) => {
    if (phase !== 'setup' || shipIndex >= SHIPS.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    sfx.click();
    setDraggingShip(true);
    setDragPos({ x: e.clientX, y: e.clientY });
    setHoverStart(computeShipTarget(e.clientX, e.clientY));
  };

  const handleShipDragMove = (e: React.PointerEvent) => {
    if (!draggingShip) return;
    setDragPos({ x: e.clientX, y: e.clientY });
    setHoverStart(computeShipTarget(e.clientX, e.clientY));
  };

  const handleShipDragEnd = () => {
    if (!draggingShip) return;
    if (hoverStart) {
      handlePlaceManual(hoverStart[0], hoverStart[1]);
    }
    setDraggingShip(false);
    setDragPos(null);
    setHoverStart(null);
  };

  const previewCells: [number, number][] = [];
  let previewValid = false;
  if (draggingShip && hoverStart && currentShipLen > 0) {
    previewValid = canPlaceShip(myBoard, hoverStart[0], hoverStart[1], currentShipLen, horiz);
    for (let i = 0; i < currentShipLen; i++) {
      const nr = horiz ? hoverStart[0] : hoverStart[0] + i;
      const nc = horiz ? hoverStart[1] + i : hoverStart[1];
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
        previewCells.push([nr, nc]);
      }
    }
  }

  const myLeft = countShipCells(myBoard);
  const enemyLeft = countShipCells(enemyBoard);

  return (
    <GameShell
      title="Морской бой"
      accentColor="#2998F2"
      onBack={() => { clearTimer(); onBack(); }}
      onRestart={restart}
      rightBadge={phase === 'setup' ? 'Расстановка' : `Ваши: ${myLeft} | Враг: ${enemyLeft}`}
    >
      <div
        onPointerMove={handleShipDragMove}
        onPointerUp={handleShipDragEnd}
        onPointerCancel={handleShipDragEnd}
        className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2 touch-none select-none"
      >
        <div
          className={`w-full rounded-xl px-3 py-1.5 text-center font-bold text-xs shadow ${
            winner === 'player'
              ? 'bg-emerald-500 text-white'
              : winner === 'ai'
              ? 'bg-rose-500 text-white'
              : 'bg-[#1B3152] text-sky-100'
          }`}
        >
          {status}
        </div>

        {phase === 'setup' ? (
          <div className="flex-1 flex flex-col items-center justify-center w-full gap-2.5">
            <CoordGrid
              board={myBoard}
              onCellClick={handlePlaceManual}
              gridRef={setupGridRef}
              previewCells={previewCells}
              previewValid={previewValid}
            />

            {/* Ship Placement Controls with Draggable Ship */}
            <div className="w-full max-w-[300px] space-y-2">
              <div className="grid grid-cols-3 gap-1 bg-[#0F1E33] p-1 rounded-xl">
                {([['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']] as const).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => { sfx.click(); setDifficulty(key); }}
                    className={`py-1 rounded-lg text-[11px] font-bold transition ${
                      difficulty === key ? 'bg-[#2998F2] text-white' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {shipIndex < SHIPS.length && (
                <div className="flex items-center justify-between bg-[#1B3152] rounded-xl px-3 py-2 text-xs font-bold gap-2">
                  <div
                    onPointerDown={handleStartShipDrag}
                    className="flex items-center gap-2 cursor-grab active:cursor-grabbing bg-[#0E1B2E] px-2.5 py-1 rounded-lg border border-sky-400/40"
                    title="Зажми и перетащи на поле"
                  >
                    <svg
                      viewBox={`0 0 ${currentShipLen * 24} 22`}
                      style={{ width: `${currentShipLen * 20}px`, height: '20px' }}
                    >
                      <polygon
                        points={`1,11 ${currentShipLen * 24 - 1},11 ${currentShipLen * 24 - 4},20 4,20`}
                        fill={currentShipLen === 4 ? '#64748B' : currentShipLen === 3 ? '#78909C' : currentShipLen === 2 ? '#94A3B8' : '#60A5FA'}
                        stroke="#1E293B"
                        strokeWidth="1.5"
                      />
                      <rect
                        x={currentShipLen * 12 - Math.min(currentShipLen * 5, 14)}
                        y={5}
                        width={Math.min(currentShipLen * 10, 28)}
                        height={6}
                        rx={1.5}
                        fill="#E2E8F0"
                        stroke="#1E293B"
                        strokeWidth="1.2"
                      />
                      <rect
                        x={currentShipLen * 12 - 2.5}
                        y={1}
                        width={5}
                        height={4.5}
                        rx={1}
                        fill="#EF4444"
                        stroke="#1E293B"
                        strokeWidth="1.1"
                      />
                    </svg>
                    <span className="text-sky-200">{currentShipLen}×1</span>
                  </div>

                  <button
                    onClick={() => { sfx.click(); setHoriz(!horiz); }}
                    className="flex items-center gap-1 bg-[#2998F2] px-2.5 py-1.5 rounded-lg text-white shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    {horiz ? 'Гориз.' : 'Верт.'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleAutoPlace}
                  className="py-2.5 rounded-xl bg-[#1B3152] hover:bg-[#24416B] font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Shuffle className="w-4 h-4 text-sky-400" /> Случайно
                </button>
                <button
                  onClick={startBattle}
                  disabled={shipIndex < SHIPS.length}
                  className="py-2.5 rounded-xl bg-[#28BD66] disabled:opacity-40 font-black text-xs uppercase flex items-center justify-center gap-1.5 shadow-[0_3px_0_#188445]"
                >
                  <Play className="w-4 h-4" /> В бой!
                </button>
              </div>
            </div>

            {/* Floating Dragged Ship Preview */}
            {draggingShip && dragPos && currentShipLen > 0 && (
              <div
                className="fixed z-50 pointer-events-none drop-shadow-2xl"
                style={{
                  left: dragPos.x,
                  top: dragPos.y - 28,
                  transform: `translate(-50%, -50%) ${horiz ? '' : 'rotate(90deg)'}`,
                }}
              >
                <svg
                  viewBox={`0 0 ${currentShipLen * 24} 22`}
                  style={{ width: `${currentShipLen * 26}px`, height: '24px' }}
                >
                  <polygon
                    points={`1,11 ${currentShipLen * 24 - 1},11 ${currentShipLen * 24 - 4},20 4,20`}
                    fill={currentShipLen === 4 ? '#64748B' : currentShipLen === 3 ? '#78909C' : currentShipLen === 2 ? '#94A3B8' : '#60A5FA'}
                    stroke="#1E293B"
                    strokeWidth="1.5"
                  />
                  <rect
                    x={currentShipLen * 12 - Math.min(currentShipLen * 5, 14)}
                    y={5}
                    width={Math.min(currentShipLen * 10, 28)}
                    height={6}
                    rx={1.5}
                    fill="#E2E8F0"
                    stroke="#1E293B"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={currentShipLen * 12 - 2.5}
                    y={1}
                    width={5}
                    height={4.5}
                    rx={1}
                    fill="#EF4444"
                    stroke="#1E293B"
                    strokeWidth="1.1"
                  />
                </svg>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-evenly w-full gap-1.5">
            <div className="w-full">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center justify-center gap-1 mb-1">
                <Crosshair className="w-3.5 h-3.5" /> Поле противника
              </div>
              <CoordGrid board={enemyBoard} onCellClick={handleFire} hideShips />
            </div>

            <div className="w-full">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center justify-center gap-1 mb-0.5">
                <Shield className="w-3.5 h-3.5" /> Ваш флот
              </div>
              <CoordGrid board={myBoard} compact />
            </div>
          </div>
        )}
      </div>
    </GameShell>
  );
}
