import { useState, useEffect, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';

const WIN_SCORE = 7;

type Difficulty = 'easy' | 'medium' | 'hard';

export function AirHockeyGame({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [scores, setScores] = useState({ top: 0, bottom: 0 });
  const [winner, setWinner] = useState<'top' | 'bottom' | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    topX: 160,
    topY: 70,
    topPrevX: 160,
    topPrevY: 70,
    botX: 160,
    botY: 390,
    botPrevX: 160,
    botPrevY: 390,
    puckX: 160,
    puckY: 230,
    vx: 0,
    vy: 0,
    goalPause: 0,
  });

  const reset = (nextMode = mode) => {
    setMode(nextMode);
    setScores({ top: 0, bottom: 0 });
    setWinner(null);
    stateRef.current = {
      topX: 160,
      topY: 70,
      topPrevX: 160,
      topPrevY: 70,
      botX: 160,
      botY: 390,
      botPrevX: 160,
      botPrevY: 390,
      puckX: 160,
      puckY: 230,
      vx: 0,
      vy: 0,
      goalPause: 0,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const W = canvas.width; // 320
    const H = canvas.height; // 460
    const MALLET_R = 24;
    const PUCK_R = 14;
    const GOAL_W = 110;
    const GOAL_LEFT = (W - GOAL_W) / 2;
    const GOAL_RIGHT = (W + GOAL_W) / 2;

    const collideMallet = (mx: number, my: number, mvx: number, mvy: number) => {
      const s = stateRef.current;
      const dx = s.puckX - mx;
      const dy = s.puckY - my;
      const dist = Math.hypot(dx, dy);
      const minDist = MALLET_R + PUCK_R;

      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        // Push puck outside mallet
        s.puckX = mx + nx * minDist;
        s.puckY = my + ny * minDist;

        // Relative velocity reflection + mallet impulse
        const rvx = s.vx - mvx;
        const rvy = s.vy - mvy;
        const dot = rvx * nx + rvy * ny;
        if (dot < 0) {
          s.vx -= 1.8 * dot * nx;
          s.vy -= 1.8 * dot * ny;
        }
        s.vx += mvx * 0.65;
        s.vy += mvy * 0.65;

        // Ensure minimum separation kick so puck never sticks to mallet
        if (Math.hypot(s.vx, s.vy) < 3.5) {
          s.vx += nx * 3.5;
          s.vy += ny * 3.5;
        }

        // Clamp max puck speed
        const spd = Math.hypot(s.vx, s.vy);
        if (spd > 13) {
          s.vx = (s.vx / spd) * 13;
          s.vy = (s.vy / spd) * 13;
        }
        sfx.move();
      }
    };

    const loop = () => {
      const s = stateRef.current;

      if (s.goalPause > 0) {
        s.goalPause--;
      } else if (!winner) {
        // AI striker logic: avoid pinning puck in corners
        if (mode === 'ai') {
          const aiSpeedX = difficulty === 'easy' ? 2.8 : difficulty === 'medium' ? 4.6 : 7.0;
          const aiSpeedY = difficulty === 'easy' ? 2.4 : difficulty === 'medium' ? 4.0 : 6.2;
          const aiGain = difficulty === 'easy' ? 0.1 : difficulty === 'medium' ? 0.16 : 0.25;

          const inCorner = s.puckY < 48 && (s.puckX < 64 || s.puckX > W - 64);
          const targetX = inCorner
            ? W / 2
            : s.puckY < H / 2
            ? Math.max(MALLET_R + 8, Math.min(W - MALLET_R - 8, s.puckX))
            : W / 2 + Math.sin(Date.now() / 500) * 30;
          const targetY = inCorner
            ? 84
            : s.puckY < H / 2 - 10
            ? Math.max(MALLET_R + 12, Math.min(H / 2 - MALLET_R - 8, s.puckY - 12))
            : 66;

          s.topX += Math.max(-aiSpeedX, Math.min(aiSpeedX, (targetX - s.topX) * aiGain));
          s.topY += Math.max(-aiSpeedY, Math.min(aiSpeedY, (targetY - s.topY) * aiGain));
        }

        const topVx = s.topX - s.topPrevX;
        const topVy = s.topY - s.topPrevY;
        const botVx = s.botX - s.botPrevX;
        const botVy = s.botY - s.botPrevY;

        s.topPrevX = s.topX;
        s.topPrevY = s.topY;
        s.botPrevX = s.botX;
        s.botPrevY = s.botY;

        // Move puck with slight air-table friction
        s.puckX += s.vx;
        s.puckY += s.vy;
        s.vx *= 0.994;
        s.vy *= 0.994;

        // Collide with mallets first, then clamp inside walls
        collideMallet(s.topX, s.topY, topVx, topVy);
        collideMallet(s.botX, s.botY, botVx, botVy);

        // Side wall bounce
        if (s.puckX <= PUCK_R + 6) {
          s.puckX = PUCK_R + 6;
          s.vx = Math.abs(s.vx) * 0.92;
          sfx.click();
        } else if (s.puckX >= W - PUCK_R - 6) {
          s.puckX = W - PUCK_R - 6;
          s.vx = -Math.abs(s.vx) * 0.92;
          sfx.click();
        }

        const inGoalX = s.puckX > GOAL_LEFT + PUCK_R * 0.4 && s.puckX < GOAL_RIGHT - PUCK_R * 0.4;

        // Top goal / wall
        if (s.puckY <= PUCK_R + 6) {
          if (inGoalX) {
            sfx.score();
            s.goalPause = 40;
            s.puckX = W / 2;
            s.puckY = H / 2 - 40;
            s.vx = 0;
            s.vy = 0;
            setScores((prev) => {
              const nb = prev.bottom + 1;
              if (nb >= WIN_SCORE) {
                setWinner('bottom');
                sfx.win();
              }
              return { ...prev, bottom: nb };
            });
          } else {
            s.puckY = PUCK_R + 6;
            s.vy = Math.abs(s.vy) * 0.92;
            sfx.click();
          }
        } else if (s.puckY >= H - PUCK_R - 6) {
          if (inGoalX) {
            sfx.hit();
            s.goalPause = 40;
            s.puckX = W / 2;
            s.puckY = H / 2 + 40;
            s.vx = 0;
            s.vy = 0;
            setScores((prev) => {
              const nt = prev.top + 1;
              if (nt >= WIN_SCORE) {
                setWinner('top');
                if (mode === 'ai') sfx.lose();
                else sfx.win();
              }
              return { ...prev, top: nt };
            });
          } else {
            s.puckY = H - PUCK_R - 6;
            s.vy = -Math.abs(s.vy) * 0.92;
            sfx.click();
          }
        }
      }

      // Draw Air Hockey Rink
      ctx.fillStyle = '#0D1B2A';
      ctx.fillRect(0, 0, W, H);

      // Rink border
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);

      // Center line & circle
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, H / 2);
      ctx.lineTo(W - 6, H / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 46, 0, Math.PI * 2);
      ctx.stroke();

      // Goal creases
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(W / 2, 0, GOAL_W / 2, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H, GOAL_W / 2, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Goal mouths
      ctx.fillStyle = '#050B14';
      ctx.fillRect(GOAL_LEFT, 0, GOAL_W, 8);
      ctx.fillRect(GOAL_LEFT, H - 8, GOAL_W, 8);

      // Top Mallet (Red)
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(s.topX, s.topY, MALLET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.arc(s.topX, s.topY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Bottom Mallet (Cyan/Blue)
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.arc(s.botX, s.botY, MALLET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#0369A1';
      ctx.beginPath();
      ctx.arc(s.botX, s.botY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Puck
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(s.puckX, s.puckY, PUCK_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, winner, difficulty]);

  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || winner) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const clampedX = Math.max(28, Math.min(canvas.width - 28, x));

    if (mode === 'pvp' && y < canvas.height / 2) {
      stateRef.current.topX = clampedX;
      stateRef.current.topY = Math.max(28, Math.min(canvas.height / 2 - 26, y));
    } else {
      stateRef.current.botX = clampedX;
      stateRef.current.botY = Math.max(canvas.height / 2 + 26, Math.min(canvas.height - 28, y));
    }
  };

  return (
    <GameShell
      title="Аэрохоккей"
      accentColor="#3B5BDB"
      onBack={onBack}
      onRestart={() => reset(mode)}
      rightBadge={`${scores.top} : ${scores.bottom} (до ${WIN_SCORE})`}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-2.5 max-w-md mx-auto w-full gap-2">
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl">
          <button
            onClick={() => { sfx.click(); reset('ai'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'ai' ? 'bg-[#3B5BDB] text-white' : 'text-slate-400'}`}
          >
            Против бота
          </button>
          <button
            onClick={() => { sfx.click(); reset('pvp'); }}
            className={`py-1.5 rounded-lg text-xs font-bold ${mode === 'pvp' ? 'bg-[#3B5BDB] text-white' : 'text-slate-400'}`}
          >
            Вдвоём (верх/низ)
          </button>
        </div>

        {mode === 'ai' && (
          <div className="grid grid-cols-3 gap-1.5 w-full bg-[#0F1E33] p-1 rounded-xl">
            {([['easy', 'Лёгкий'], ['medium', 'Средний'], ['hard', 'Сложный']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => { sfx.click(); setDifficulty(key); }}
                className={`py-1 rounded-lg text-[11px] font-bold transition ${
                  difficulty === key ? 'bg-sky-500 text-white' : 'text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {winner && (
          <div className={`w-full rounded-xl py-2 text-center font-black text-sm ${winner === 'bottom' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
            {winner === 'bottom'
              ? 'Победа Синих!'
              : mode === 'ai' ? 'Бот победил!' : 'Победа Красных!'}
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={320}
          height={460}
          onPointerMove={(e) => handlePointer(e.clientX, e.clientY)}
          onPointerDown={(e) => handlePointer(e.clientX, e.clientY)}
          onTouchMove={(e) => {
            for (let i = 0; i < e.touches.length; i++) {
              handlePointer(e.touches[i].clientX, e.touches[i].clientY);
            }
          }}
          className="w-full max-w-[340px] rounded-2xl border-4 border-[#27466E] touch-none shadow-2xl"
        />
      </div>
    </GameShell>
  );
}
