import { useState } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Dices } from 'lucide-react';

// 11x11 Classic Ludo Board
// 36-tile clockwise outer track
const TRACK: [number, number][] = [
  [4, 0], [4, 1], [4, 2], [4, 3],
  [3, 4], [2, 4], [1, 4], [0, 4],
  [0, 5],
  [0, 6], [1, 6], [2, 6], [3, 6],
  [4, 7], [4, 8], [4, 9], [4, 10],
  [5, 10],
  [6, 10], [6, 9], [6, 8], [6, 7],
  [7, 6], [8, 6], [9, 6], [10, 6],
  [10, 5],
  [10, 4], [9, 4], [8, 4], [7, 4],
  [6, 3], [6, 2], [6, 1], [6, 0],
  [5, 0],
];

const SAFE_TRACK_INDICES = new Set([0, 5, 9, 14, 18, 23, 27, 32]);

const HOME_STRETCH: Record<number, [number, number][]> = {
  0: [[5, 1], [5, 2], [5, 3], [5, 4]], // Red (left)
  1: [[1, 5], [2, 5], [3, 5], [4, 5]], // Green (top)
  2: [[5, 9], [5, 8], [5, 7], [5, 6]], // Yellow (right)
  3: [[9, 5], [8, 5], [7, 5], [6, 5]], // Blue (bottom)
};

const YARD_SLOTS: Record<number, [number, number][]> = {
  0: [[1, 1], [1, 2], [2, 1], [2, 2]],       // Red TL
  1: [[1, 8], [1, 9], [2, 8], [2, 9]],       // Green TR
  2: [[8, 8], [8, 9], [9, 8], [9, 9]],       // Yellow BR
  3: [[8, 1], [8, 2], [9, 1], [9, 2]],       // Blue BL
};

const FINISH_POS = 39; // 0..34 = outer track, 35..38 = home stretch, 39 = center finish

interface PlayerState {
  name: string;
  color: string;
  bgClass: string;
  startOffset: number;
  tokens: number[];
  isBot: boolean;
}

const INITIAL_PLAYERS: PlayerState[] = [
  { name: 'Вы', color: '#E52521', bgClass: 'bg-red-500', startOffset: 0, tokens: [-1, -1, -1, -1], isBot: false },
  { name: 'Бот 1', color: '#22C55E', bgClass: 'bg-green-500', startOffset: 9, tokens: [-1, -1, -1, -1], isBot: true },
  { name: 'Бот 2', color: '#EAB308', bgClass: 'bg-yellow-400', startOffset: 18, tokens: [-1, -1, -1, -1], isBot: true },
  { name: 'Бот 3', color: '#3B82F6', bgClass: 'bg-blue-500', startOffset: 27, tokens: [-1, -1, -1, -1], isBot: true },
];

function getTokenCoord(pIdx: number, tIdx: number, pos: number, startOffset: number): [number, number] | null {
  if (pos === -1) return YARD_SLOTS[pIdx][tIdx];
  if (pos >= 0 && pos <= 34) {
    return TRACK[(startOffset + pos) % TRACK.length];
  }
  if (pos >= 35 && pos <= 38) {
    return HOME_STRETCH[pIdx][pos - 35];
  }
  return null; // finished at center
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
      <div className="w-14 h-14 rounded-2xl bg-white text-slate-800 border-4 border-slate-300 flex items-center justify-center font-black text-2xl shadow-lg">
        ?
      </div>
    );
  }
  return (
    <div className="w-14 h-14 rounded-2xl bg-white border-4 border-slate-300 p-2 grid grid-cols-3 grid-rows-3 gap-0.5 shadow-lg">
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="flex items-center justify-center">
          {pips[value].includes(i) && (
            <span className={`w-2.5 h-2.5 rounded-full ${value === 6 ? 'bg-red-500' : 'bg-slate-900'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export function LudoGame({ onBack }: { onBack: () => void }) {
  const [players, setPlayers] = useState<PlayerState[]>(() =>
    INITIAL_PLAYERS.map((p) => ({ ...p, tokens: [...p.tokens] }))
  );
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [waitingMove, setWaitingMove] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [log, setLog] = useState('Ваш ход! Бросайте кубик');

  const reset = () => {
    setPlayers(INITIAL_PLAYERS.map((p) => ({ ...p, tokens: [...p.tokens] })));
    setTurn(0);
    setDice(null);
    setWaitingMove(false);
    setWinner(null);
    setLog('Ваш ход! Бросайте кубик');
  };

  const canMoveToken = (pos: number, roll: number) => {
    if (pos === FINISH_POS) return false;
    if (pos === -1) return roll === 6;
    return pos + roll <= FINISH_POS;
  };

  const advanceTurn = (nextPlayers: PlayerState[], currentTurn: number, roll: number) => {
    const nextIdx = roll === 6 ? currentTurn : (currentTurn + 1) % nextPlayers.length;
    setTurn(nextIdx);
    setDice(null);
    setWaitingMove(false);
    if (nextPlayers[nextIdx].isBot) {
      setTimeout(() => runBotTurn(nextPlayers, nextIdx), 550);
    } else {
      setLog(roll === 6 ? 'Выпала 6! Бросайте ещё раз!' : 'Ваш ход! Бросайте кубик');
    }
  };

  const applyTokenMove = (currentPlayers: PlayerState[], pIdx: number, tIdx: number, roll: number) => {
    const next = currentPlayers.map((p) => ({ ...p, tokens: [...p.tokens] }));
    const player = next[pIdx];
    const oldPos = player.tokens[tIdx];
    const newPos = oldPos === -1 ? 0 : oldPos + roll;
    player.tokens[tIdx] = newPos;

    let knocked = false;
    if (newPos >= 0 && newPos <= 34) {
      const absTile = (player.startOffset + newPos) % TRACK.length;
      if (!SAFE_TRACK_INDICES.has(absTile)) {
        for (let otherIdx = 0; otherIdx < next.length; otherIdx++) {
          if (otherIdx === pIdx) continue;
          const other = next[otherIdx];
          for (let ot = 0; ot < other.tokens.length; ot++) {
            const oPos = other.tokens[ot];
            if (oPos >= 0 && oPos <= 34) {
              const otherAbs = (other.startOffset + oPos) % TRACK.length;
              if (otherAbs === absTile) {
                other.tokens[ot] = -1;
                knocked = true;
              }
            }
          }
        }
      }
    }

    if (knocked) sfx.hit();
    else if (newPos === FINISH_POS) sfx.score();
    else sfx.move();

    setPlayers(next);

    if (player.tokens.every((t) => t === FINISH_POS)) {
      setWinner(player.name);
      setLog(`Победил ${player.name}!`);
      if (pIdx === 0) sfx.win();
      else sfx.lose();
      return;
    }

    advanceTurn(next, pIdx, roll);
  };

  const runBotTurn = (currentPlayers: PlayerState[], botIdx: number) => {
    const roll = Math.floor(Math.random() * 6) + 1;
    sfx.click();
    setDice(roll);
    const bot = currentPlayers[botIdx];
    const movable = bot.tokens
      .map((pos, idx) => ({ pos, idx }))
      .filter(({ pos }) => canMoveToken(pos, roll));

    setLog(`${bot.name} выбросил ${roll}`);

    setTimeout(() => {
      if (movable.length === 0) {
        advanceTurn(currentPlayers, botIdx, roll);
      } else {
        const pick = movable.find((m) => m.pos === -1) ?? movable.sort((a, b) => b.pos - a.pos)[0];
        applyTokenMove(currentPlayers, botIdx, pick.idx, roll);
      }
    }, 480);
  };

  const handleRoll = () => {
    if (winner || waitingMove || players[turn].isBot) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    sfx.click();
    setDice(roll);

    const movable = players[0].tokens.filter((pos) => canMoveToken(pos, roll));
    if (movable.length === 0) {
      setLog(`Выпало ${roll} — нет доступных ходов`);
      setTimeout(() => advanceTurn(players, 0, roll), 650);
    } else {
      setWaitingMove(true);
      setLog(`Выпало ${roll}! Нажмите на мигающую фишку на доске`);
    }
  };

  const getCellStyle = (r: number, c: number) => {
    // 4 Corner Yards
    if (r <= 3 && c <= 3) return 'bg-[#E52521]';
    if (r <= 3 && c >= 7) return 'bg-[#22C55E]';
    if (r >= 7 && c >= 7) return 'bg-[#EAB308]';
    if (r >= 7 && c <= 3) return 'bg-[#3B82F6]';
    // Center 3x3
    if (r >= 4 && r <= 6 && c >= 4 && c <= 6) {
      if (r === 5 && c === 5) return 'bg-gradient-to-br from-amber-200 to-amber-400';
      return 'bg-[#1E293B]';
    }
    // Home stretches
    if (r === 5 && c >= 1 && c <= 4) return 'bg-red-400';
    if (c === 5 && r >= 1 && r <= 4) return 'bg-green-400';
    if (r === 5 && c >= 6 && c <= 9) return 'bg-yellow-300';
    if (c === 5 && r >= 6 && r <= 9) return 'bg-blue-400';
    // Start tiles
    if (r === 4 && c === 0) return 'bg-red-400';
    if (r === 0 && c === 6) return 'bg-green-400';
    if (r === 6 && c === 10) return 'bg-yellow-300';
    if (r === 10 && c === 4) return 'bg-blue-400';
    return 'bg-white';
  };

  // Map tokens onto cells
  const tokensByCell = new Map<string, { pIdx: number; tIdx: number; pos: number }[]>();
  players.forEach((p, pIdx) => {
    p.tokens.forEach((pos, tIdx) => {
      const coord = getTokenCoord(pIdx, tIdx, pos, p.startOffset);
      if (!coord) return;
      const key = `${coord[0]}-${coord[1]}`;
      const list = tokensByCell.get(key) ?? [];
      list.push({ pIdx, tIdx, pos });
      tokensByCell.set(key, list);
    });
  });

  return (
    <GameShell
      title="Лудо (Оригинал)"
      accentColor="#16B8A6"
      onBack={onBack}
      onRestart={reset}
      rightBadge="4 игрока • Фишки 4×4"
    >
      <div className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2">
        <div
          className={`w-full rounded-xl py-1.5 px-3 text-center text-xs font-black ${
            winner ? 'bg-emerald-500' : turn === 0 ? 'bg-[#E52521]' : 'bg-[#1B3152]'
          }`}
        >
          {log}
        </div>

        {/* 11x11 Classic Ludo Board */}
        <div className="w-full aspect-square bg-slate-900 p-1 rounded-2xl border-4 border-[#27466E] grid grid-cols-11 grid-rows-11 gap-[1px] shadow-2xl">
          {Array.from({ length: 11 }).map((_, r) =>
            Array.from({ length: 11 }).map((__, c) => {
              const key = `${r}-${c}`;
              const cellTokens = tokensByCell.get(key) ?? [];
              const trackIdx = TRACK.findIndex(([tr, tc]) => tr === r && tc === c);
              const isStar = trackIdx !== -1 && SAFE_TRACK_INDICES.has(trackIdx);
              const isYardSlot =
                (r >= 1 && r <= 2 && c >= 1 && c <= 2) ||
                (r >= 1 && r <= 2 && c >= 8 && c <= 9) ||
                (r >= 8 && r <= 9 && c >= 8 && c <= 9) ||
                (r >= 8 && r <= 9 && c >= 1 && c <= 2);

              return (
                <div
                  key={key}
                  className={`aspect-square w-full h-full flex items-center justify-center relative ${getCellStyle(r, c)} ${
                    isYardSlot ? 'rounded-full ring-2 ring-white/80 bg-white/90 scale-90' : ''
                  }`}
                >
                  {isStar && cellTokens.length === 0 && (
                    <span className="text-[11px] text-slate-700/60 font-black">★</span>
                  )}
                  {r === 5 && c === 5 && (
                    <span className="text-[10px] font-black text-slate-900">🏆</span>
                  )}

                  {cellTokens.length > 0 && (
                    <div className="flex flex-wrap items-center justify-center w-full h-full p-0.5">
                      {cellTokens.slice(0, 2).map(({ pIdx, tIdx, pos }) => {
                        const canClick =
                          pIdx === 0 && waitingMove && dice !== null && canMoveToken(pos, dice);
                        return (
                          <button
                            key={`${pIdx}-${tIdx}`}
                            disabled={!canClick}
                            onClick={() => dice && applyTokenMove(players, 0, tIdx, dice)}
                            className={`rounded-full border-2 border-white shadow-md transition ${
                              cellTokens.length > 1 ? 'w-[48%] aspect-square' : 'w-[78%] aspect-square'
                            } ${players[pIdx].bgClass} ${
                              canClick ? 'ring-2 ring-yellow-300 animate-bounce scale-110 z-10 cursor-pointer' : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Player status strip */}
        <div className="grid grid-cols-4 gap-1.5 w-full">
          {players.map((p, i) => (
            <div
              key={p.name}
              className={`rounded-xl py-1 px-1.5 text-center border text-[10px] font-bold ${
                turn === i ? 'border-white bg-[#1F3A5F]' : 'border-white/10 bg-[#0F1E33]'
              }`}
            >
              <div className="flex items-center justify-center gap-1">
                <span className={`w-2 h-2 rounded-full ${p.bgClass}`} />
                <span>{p.name}</span>
              </div>
              <div className="text-slate-300">
                🏆 {p.tokens.filter((t) => t === FINISH_POS).length}/4
              </div>
            </div>
          ))}
        </div>

        {/* Dice Controls */}
        <div className="flex items-center justify-center gap-4 w-full pb-1">
          <DiceFace value={dice} />
          <button
            onClick={handleRoll}
            disabled={winner !== null || waitingMove || players[turn].isBot}
            className="flex-1 py-3.5 rounded-2xl bg-[#16B8A6] disabled:opacity-45 font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_0_#0D7D70] active:translate-y-1 transition"
          >
            <Dices className="w-5 h-5" />
            Бросить кубик
          </button>
        </div>
      </div>
    </GameShell>
  );
}
