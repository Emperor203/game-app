import { useState, useRef, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Dices } from 'lucide-react';

// Classic 10x10 Snakes and Ladders (1 -> 100)
const LADDERS: Record<number, number> = {
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  62: 81,
  74: 92,
};

const SNAKES: Record<number, number> = {
  27: 5,
  40: 3,
  43: 18,
  54: 31,
  66: 45,
  76: 58,
  89: 53,
  99: 41,
};

interface Player {
  name: string;
  bgClass: string;
  pos: number; // 1..100
  isBot: boolean;
}

// Convert tile number (1..100) to (row 0..9 top->bottom, col 0..9 left->right) in zig-zag order
function tileToRowCol(tile: number): [number, number] {
  const zeroBased = tile - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const row = 9 - rowFromBottom;
  const offset = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? offset : 9 - offset;
  return [row, col];
}

function tileCenterPct(tile: number): [number, number] {
  const [r, c] = tileToRowCol(tile);
  return [c * 10 + 5, r * 10 + 5];
}

function DiceFace({ value }: { value: number | null }) {
  const pips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  if (!value) {
    return (
      <div className="w-13 h-13 rounded-2xl bg-white text-slate-800 border-4 border-slate-300 flex items-center justify-center font-black text-2xl shadow-lg">
        ?
      </div>
    );
  }
  return (
    <div className="w-13 h-13 rounded-2xl bg-white border-4 border-slate-300 p-1.5 grid grid-cols-3 grid-rows-3 gap-0.5 shadow-lg">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="flex items-center justify-center">
          {pips[value].includes(i) && (
            <span className={`w-2 h-2 rounded-full ${value === 6 ? 'bg-red-500' : 'bg-slate-900'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export function SnakesAndLaddersGame({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [players, setPlayers] = useState<Player[]>([
    { name: 'Игрок 1', bgClass: 'bg-rose-500', pos: 1, isBot: false },
    { name: 'Бот', bgClass: 'bg-sky-500', pos: 1, isBot: true },
  ]);
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [animating, setAnimating] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [log, setLog] = useState('Бросайте кубик, чтобы дойти до 100!');
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const reset = (nextMode = mode) => {
    clearTimer();
    setMode(nextMode);
    setPlayers([
      { name: 'Игрок 1', bgClass: 'bg-rose-500', pos: 1, isBot: false },
      { name: nextMode === 'ai' ? 'Бот' : 'Игрок 2', bgClass: 'bg-sky-500', pos: 1, isBot: nextMode === 'ai' },
    ]);
    setTurn(0);
    setDice(null);
    setAnimating(false);
    setWinner(null);
    setLog('Бросайте кубик, чтобы дойти до 100!');
  };

  const executeRoll = (pIdx: number, currentPlayers: Player[]) => {
    const roll = Math.floor(Math.random() * 6) + 1;
    sfx.click();
    setDice(roll);
    setAnimating(true);

    const p = currentPlayers[pIdx];
    let target = p.pos + roll;
    if (target > 100) {
      // Classic bounce back or stay if over 100
      target = 100 - (target - 100);
    }

    setLog(`${p.name} выбросил ${roll}!`);

    // Step-by-step hop
    let stepPos = p.pos;
    const hop = () => {
      if (stepPos < target) stepPos++;
      else if (stepPos > target) stepPos--;

      const updated = currentPlayers.map((pl, i) => (i === pIdx ? { ...pl, pos: stepPos } : pl));
      setPlayers(updated);
      sfx.move();

      if (stepPos !== target) {
        timerRef.current = window.setTimeout(hop, 130);
        return;
      }

      // Check ladder or snake
      let finalPos = target;
      let eventMsg = '';
      if (LADDERS[target]) {
        finalPos = LADDERS[target];
        eventMsg = ` 🪜 Лестница! ${target} → ${finalPos}`;
        sfx.score();
      } else if (SNAKES[target]) {
        finalPos = SNAKES[target];
        eventMsg = ` 🐍 Змея! ${target} → ${finalPos}`;
        sfx.hit();
      }

      const afterSpecial = updated.map((pl, i) => (i === pIdx ? { ...pl, pos: finalPos } : pl));
      if (finalPos !== target) {
        timerRef.current = window.setTimeout(() => {
          setPlayers(afterSpecial);
          finishTurn(afterSpecial, pIdx, finalPos, roll, eventMsg);
        }, 320);
      } else {
        finishTurn(afterSpecial, pIdx, finalPos, roll, eventMsg);
      }
    };

    timerRef.current = window.setTimeout(hop, 220);
  };

  const finishTurn = (
    nextPlayers: Player[],
    pIdx: number,
    finalPos: number,
    roll: number,
    eventMsg: string
  ) => {
    if (finalPos === 100) {
      setWinner(nextPlayers[pIdx].name);
      setLog(`🏆 Победил ${nextPlayers[pIdx].name}!`);
      setAnimating(false);
      if (!nextPlayers[pIdx].isBot) sfx.win();
      else sfx.lose();
      return;
    }

    const nextIdx = roll === 6 ? pIdx : (pIdx + 1) % nextPlayers.length;
    setTurn(nextIdx);
    setAnimating(false);

    if (roll === 6) {
      setLog(`${nextPlayers[pIdx].name} выбросил 6 — ещё один бросок!${eventMsg}`);
    } else {
      setLog(`${eventMsg ? eventMsg + ' • ' : ''}Ход: ${nextPlayers[nextIdx].name}`);
    }

    if (nextPlayers[nextIdx].isBot) {
      timerRef.current = window.setTimeout(() => executeRoll(nextIdx, nextPlayers), 600);
    }
  };

  // Build 100 visual grid cells in row 0..9, col 0..9
  const gridCells: number[] = [];
  for (let r = 0; r < 10; r++) {
    const rowFromBottom = 9 - r;
    for (let c = 0; c < 10; c++) {
      const offset = rowFromBottom % 2 === 0 ? c : 9 - c;
      gridCells.push(rowFromBottom * 10 + offset + 1);
    }
  }

  return (
    <GameShell
      title="Змеи и лестницы"
      accentColor="#16B8A6"
      onBack={() => { clearTimer(); onBack(); }}
      onRestart={() => reset(mode)}
      rightBadge={`${players[0].pos} vs ${players[1].pos}`}
    >
      <div className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2">
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl">
          <button
            onClick={() => { sfx.click(); reset('ai'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'ai' ? 'bg-[#16B8A6] text-white' : 'text-slate-400'}`}
          >
            Против бота
          </button>
          <button
            onClick={() => { sfx.click(); reset('pvp'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'pvp' ? 'bg-[#16B8A6] text-white' : 'text-slate-400'}`}
          >
            Вдвоём на 1 экране
          </button>
        </div>

        <div className={`w-full rounded-xl py-1.5 px-3 text-center text-xs font-black ${winner ? 'bg-emerald-500' : 'bg-[#1B3152]'}`}>
          {log}
        </div>

        {/* 10x10 Board + Snakes & Ladders SVG Overlay */}
        <div className="relative w-full aspect-square rounded-2xl overflow-hidden border-4 border-[#27466E] shadow-2xl bg-[#0F1E33]">
          <div className="w-full h-full grid grid-cols-10 grid-rows-10">
            {gridCells.map((num) => {
              const isFinish = num === 100;
              const isStart = num === 1;
              const palette =
                num % 4 === 0
                  ? 'bg-[#FEF3C7] text-amber-900'
                  : num % 4 === 1
                  ? 'bg-[#DCFCE7] text-emerald-900'
                  : num % 4 === 2
                  ? 'bg-[#DBEAFE] text-blue-900'
                  : 'bg-[#FCE7F3] text-pink-900';

              return (
                <div
                  key={num}
                  className={`border-[0.5px] border-slate-900/15 flex items-start justify-start p-0.5 text-[9px] font-black relative ${
                    isFinish ? 'bg-amber-400 text-slate-900' : isStart ? 'bg-emerald-400 text-slate-900' : palette
                  }`}
                >
                  <span>{isFinish ? '🏆' : num}</span>
                </div>
              );
            })}
          </div>

          {/* SVG Ladders & Snakes */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
            {Object.entries(LADDERS).map(([fromStr, to]) => {
              const [x1, y1] = tileCenterPct(Number(fromStr));
              const [x2, y2] = tileCenterPct(to);
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.hypot(dx, dy);
              const nx = (-dy / len) * 1.4;
              const ny = (dx / len) * 1.4;
              const rungs = Math.max(3, Math.floor(len / 5));

              return (
                <g key={`lad-${fromStr}`} opacity="0.92">
                  <line x1={x1 + nx} y1={y1 + ny} x2={x2 + nx} y2={y2 + ny} stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
                  <line x1={x1 - nx} y1={y1 - ny} x2={x2 - nx} y2={y2 - ny} stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
                  {Array.from({ length: rungs }).map((_, i) => {
                    const t = (i + 1) / (rungs + 1);
                    const rx = x1 + dx * t;
                    const ry = y1 + dy * t;
                    return (
                      <line
                        key={i}
                        x1={rx + nx}
                        y1={ry + ny}
                        x2={rx - nx}
                        y2={ry - ny}
                        stroke="#B45309"
                        strokeWidth="0.9"
                      />
                    );
                  })}
                </g>
              );
            })}

            {Object.entries(SNAKES).map(([fromStr, to], idx) => {
              const [x1, y1] = tileCenterPct(Number(fromStr));
              const [x2, y2] = tileCenterPct(to);
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.hypot(dx, dy) || 1;
              const nx = -dy / len;
              const ny = dx / len;
              const amp = Math.min(7.5, Math.max(4.5, len * 0.16)) * (idx % 2 === 0 ? 1 : -1);

              // S-shaped wavy snake body using 3 cubic/quadratic segments
              const p1x = x1 + dx * 0.25 + nx * amp;
              const p1y = y1 + dy * 0.25 + ny * amp;
              const m1x = x1 + dx * 0.5;
              const m1y = y1 + dy * 0.5;
              const dPath = `M ${x1} ${y1} Q ${p1x} ${p1y} ${m1x} ${m1y} T ${x2} ${y2}`;

              const palette = [
                { body: '#22C55E', dark: '#15803D', stripe: '#BBF7D0' },
                { body: '#A855F7', dark: '#6B21A8', stripe: '#E9D5FF' },
                { body: '#EF4444', dark: '#991B1B', stripe: '#FECACA' },
                { body: '#06B6D4', dark: '#155E75', stripe: '#CFFAFE' },
              ][idx % 4];

              const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

              return (
                <g key={`snk-${fromStr}`} opacity="0.95">
                  {/* Outer dark outline */}
                  <path
                    d={dPath}
                    fill="none"
                    stroke={palette.dark}
                    strokeWidth="3.4"
                    strokeLinecap="round"
                  />
                  {/* Main snake body */}
                  <path
                    d={dPath}
                    fill="none"
                    stroke={palette.body}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Belly / scale spots */}
                  <path
                    d={dPath}
                    fill="none"
                    stroke={palette.stripe}
                    strokeWidth="1.0"
                    strokeDasharray="1.5 3.2"
                    strokeLinecap="round"
                  />
                  {/* Snake Head with eyes & forked tongue */}
                  <g transform={`translate(${x1}, ${y1}) rotate(${angleDeg - 90})`}>
                    {/* Forked red tongue */}
                    <path
                      d="M 0 -2.6 L 0 -4.8 M 0 -4.3 L -0.9 -5.4 M 0 -4.3 L 0.9 -5.4"
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="0.65"
                      strokeLinecap="round"
                    />
                    <ellipse cx="0" cy="0" rx="2.6" ry="3.0" fill={palette.body} stroke={palette.dark} strokeWidth="0.65" />
                    <circle cx="-1.0" cy="-0.8" r="0.8" fill="#FFFFFF" />
                    <circle cx="1.0" cy="-0.8" r="0.8" fill="#FFFFFF" />
                    <circle cx="-1.0" cy="-0.9" r="0.4" fill="#0F172A" />
                    <circle cx="1.0" cy="-0.9" r="0.4" fill="#0F172A" />
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Player Tokens */}
          {players.map((p, idx) => {
            const [cx, cy] = tileCenterPct(p.pos);
            const offset = players[0].pos === players[1].pos ? (idx === 0 ? -1.8 : 1.8) : 0;
            return (
              <div
                key={p.name}
                className={`absolute w-[6.5%] h-[6.5%] rounded-full border-2 border-white shadow-lg transition-all duration-150 ${p.bgClass}`}
                style={{
                  left: `${cx + offset}%`,
                  top: `${cy}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-3 w-full pb-1">
          <div className="flex flex-col gap-1 text-[11px] font-bold">
            {players.map((p, i) => (
              <div key={p.name} className={`flex items-center gap-1.5 ${turn === i ? 'text-white' : 'text-slate-400'}`}>
                <span className={`w-2.5 h-2.5 rounded-full ${p.bgClass}`} />
                <span>{p.name}: {p.pos}/100</span>
              </div>
            ))}
          </div>

          <DiceFace value={dice} />

          <button
            onClick={() => executeRoll(turn, players)}
            disabled={winner !== null || animating || players[turn].isBot}
            className="flex-1 py-3 rounded-2xl bg-[#16B8A6] disabled:opacity-45 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_0_#0D7D70] active:translate-y-1 transition"
          >
            <Dices className="w-5 h-5" />
            Бросить
          </button>
        </div>
      </div>
    </GameShell>
  );
}
