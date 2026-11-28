import { useState, useEffect, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

const GRID = 15;
type Pt = [number, number];

function randomFood(snake: Pt[]): Pt {
  while (true) {
    const r = Math.floor(Math.random() * GRID);
    const c = Math.floor(Math.random() * GRID);
    if (!snake.some(([sr, sc]) => sr === r && sc === c)) return [r, c];
  }
}

export function SnakeGame({ onBack }: { onBack: () => void }) {
  const [snake, setSnake] = useState<Pt[]>([[7, 7], [7, 6], [7, 5]]);
  const [food, setFood] = useState<Pt>([4, 10]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('snake_best') || '0'));
  const [gameOver, setGameOver] = useState(false);

  const dirRef = useRef<Pt>([0, 1]);
  const touchStart = useRef<[number, number] | null>(null);

  const reset = () => {
    const initSnake: Pt[] = [[7, 7], [7, 6], [7, 5]];
    setSnake(initSnake);
    setFood(randomFood(initSnake));
    dirRef.current = [0, 1];
    setScore(0);
    setGameOver(false);
  };

  const changeDir = (nr: number, nc: number) => {
    const [cr, cc] = dirRef.current;
    if (cr + nr === 0 && cc + nc === 0) return;
    dirRef.current = [nr, nc];
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') changeDir(-1, 0);
      else if (e.key === 'ArrowDown') changeDir(1, 0);
      else if (e.key === 'ArrowLeft') changeDir(0, -1);
      else if (e.key === 'ArrowRight') changeDir(0, 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (gameOver) return;
    const t = setInterval(() => {
      setSnake((prev) => {
        const [hr, hc] = prev[0];
        const [dr, dc] = dirRef.current;
        const nr = hr + dr;
        const nc = hc + dc;

        if (nr < 0 || nr >= GRID || nc < 0 || nc >= GRID || prev.some(([sr, sc]) => sr === nr && sc === nc)) {
          sfx.hit();
          setGameOver(true);
          return prev;
        }

        const nextSnake: Pt[] = [[nr, nc], ...prev];
        if (nr === food[0] && nc === food[1]) {
          sfx.score();
          setFood(randomFood(nextSnake));
          setScore((s) => {
            const ns = s + 10;
            if (ns > best) {
              setBest(ns);
              localStorage.setItem('snake_best', String(ns));
            }
            return ns;
          });
        } else {
          nextSnake.pop();
        }
        return nextSnake;
      });
    }, 155);
    return () => clearInterval(t);
  }, [food, gameOver, best]);

  return (
    <GameShell
      title="Змейка"
      accentColor="#66A80F"
      onBack={onBack}
      onRestart={reset}
      rightBadge={`Счёт: ${score} | Рекорд: ${best}`}
    >
      <div className="flex-1 flex flex-col items-center justify-between p-3 max-w-md mx-auto w-full gap-2">
        <div className="w-full flex justify-between items-center bg-[#1B3152] px-4 py-2 rounded-xl">
          <span className="text-sm font-black">Очки: <span className="text-lime-400">{score}</span></span>
          <span className="text-xs font-bold text-amber-300">Рекорд: {best}</span>
        </div>

        {gameOver && (
          <div className="w-full rounded-xl py-2 bg-rose-500 text-center font-black text-sm">
            Игра окончена! Нажмите ↻ чтобы начать заново
          </div>
        )}

        {/* Board */}
        <div
          onTouchStart={(e) => {
            touchStart.current = [e.touches[0].clientX, e.touches[0].clientY];
          }}
          onTouchEnd={(e) => {
            if (!touchStart.current) return;
            const dx = e.changedTouches[0].clientX - touchStart.current[0];
            const dy = e.changedTouches[0].clientY - touchStart.current[1];
            if (Math.abs(dx) > Math.abs(dy)) {
              if (dx > 20) changeDir(0, 1);
              else if (dx < -20) changeDir(0, -1);
            } else {
              if (dy > 20) changeDir(1, 0);
              else if (dy < -20) changeDir(-1, 0);
            }
            touchStart.current = null;
          }}
          className="w-full max-w-[340px] aspect-square bg-[#0B1628] p-1.5 rounded-2xl border-4 border-[#27466E] grid grid-cols-15 gap-0.5 shadow-2xl touch-none"
        >
          {Array.from({ length: GRID * GRID }).map((_, idx) => {
            const r = Math.floor(idx / GRID);
            const c = idx % GRID;
            const isHead = snake[0][0] === r && snake[0][1] === c;
            const isBody = !isHead && snake.some(([sr, sc]) => sr === r && sc === c);
            const isFood = food[0] === r && food[1] === c;

            return (
              <div
                key={idx}
                className={`rounded-sm ${
                  isHead
                    ? 'bg-lime-300'
                    : isBody
                    ? 'bg-lime-500'
                    : isFood
                    ? 'bg-rose-500 rounded-full animate-pulse'
                    : 'bg-[#12223B]'
                }`}
              />
            );
          })}
        </div>

        {/* D-Pad */}
        <div className="grid grid-cols-3 gap-1.5 w-44 pb-1">
          <div />
          <button
            onClick={() => { sfx.click(); changeDir(-1, 0); }}
            className="h-12 rounded-xl bg-[#1B3152] active:bg-[#294B7A] flex items-center justify-center shadow"
          >
            <ArrowUp className="w-6 h-6" />
          </button>
          <div />
          <button
            onClick={() => { sfx.click(); changeDir(0, -1); }}
            className="h-12 rounded-xl bg-[#1B3152] active:bg-[#294B7A] flex items-center justify-center shadow"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            onClick={() => { sfx.click(); changeDir(1, 0); }}
            className="h-12 rounded-xl bg-[#1B3152] active:bg-[#294B7A] flex items-center justify-center shadow"
          >
            <ArrowDown className="w-6 h-6" />
          </button>
          <button
            onClick={() => { sfx.click(); changeDir(0, 1); }}
            className="h-12 rounded-xl bg-[#1B3152] active:bg-[#294B7A] flex items-center justify-center shadow"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </div>
    </GameShell>
  );
}
