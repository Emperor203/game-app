import { useState, useEffect, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';

export function PingPongGame({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [scores, setScores] = useState({ top: 0, bottom: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    topX: 160,
    bottomX: 160,
    ballX: 160,
    ballY: 220,
    vx: 3.2,
    vy: 4.0,
  });

  const reset = (nextMode = mode) => {
    setMode(nextMode);
    setScores({ top: 0, bottom: 0 });
    stateRef.current = {
      topX: 160,
      bottomX: 160,
      ballX: 160,
      ballY: 220,
      vx: (Math.random() > 0.5 ? 1 : -1) * 3.2,
      vy: (Math.random() > 0.5 ? 1 : -1) * 4.0,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const W = canvas.width;
    const H = canvas.height;
    const paddleW = 76;
    const paddleH = 12;

    const loop = () => {
      const s = stateRef.current;

      // AI movement
      if (mode === 'ai') {
        const diff = s.ballX - s.topX;
        s.topX += Math.max(-3.6, Math.min(3.6, diff * 0.1));
      }
      s.topX = Math.max(paddleW / 2, Math.min(W - paddleW / 2, s.topX));
      s.bottomX = Math.max(paddleW / 2, Math.min(W - paddleW / 2, s.bottomX));

      s.ballX += s.vx;
      s.ballY += s.vy;

      // Side walls
      if (s.ballX <= 8 || s.ballX >= W - 8) {
        s.vx *= -1;
        s.ballX = Math.max(8, Math.min(W - 8, s.ballX));
        sfx.click();
      }

      // Top paddle collision
      if (s.ballY <= 28 + paddleH && s.ballY >= 20 && s.vy < 0) {
        if (Math.abs(s.ballX - s.topX) <= paddleW / 2 + 8) {
          s.vy = Math.abs(s.vy) * 1.04;
          s.vx += (s.ballX - s.topX) * 0.08;
          sfx.move();
        }
      }

      // Bottom paddle collision
      if (s.ballY >= H - 28 - paddleH && s.ballY <= H - 20 && s.vy > 0) {
        if (Math.abs(s.ballX - s.bottomX) <= paddleW / 2 + 8) {
          s.vy = -Math.abs(s.vy) * 1.04;
          s.vx += (s.ballX - s.bottomX) * 0.08;
          sfx.move();
        }
      }

      // Clamp speed
      s.vx = Math.max(-7, Math.min(7, s.vx));
      s.vy = Math.max(-8, Math.min(8, s.vy));

      // Score
      if (s.ballY < 0) {
        sfx.score();
        setScores((prev) => ({ ...prev, bottom: prev.bottom + 1 }));
        s.ballX = W / 2;
        s.ballY = H / 2;
        s.vx = (Math.random() > 0.5 ? 1 : -1) * 3.2;
        s.vy = 4.0;
      } else if (s.ballY > H) {
        sfx.hit();
        setScores((prev) => ({ ...prev, top: prev.top + 1 }));
        s.ballX = W / 2;
        s.ballY = H / 2;
        s.vx = (Math.random() > 0.5 ? 1 : -1) * 3.2;
        s.vy = -4.0;
      }

      // Draw
      ctx.fillStyle = '#0B1628';
      ctx.fillRect(0, 0, W, H);

      // Center line
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Top paddle
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.roundRect(s.topX - paddleW / 2, 18, paddleW, paddleH, 6);
      ctx.fill();

      // Bottom paddle
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(s.bottomX - paddleW / 2, H - 18 - paddleH, paddleW, paddleH, 6);
      ctx.fill();

      // Ball
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, 8, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode]);

  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    if (mode === 'pvp' && y < canvas.height / 2) {
      stateRef.current.topX = x;
    } else {
      stateRef.current.bottomX = x;
    }
  };

  return (
    <GameShell
      title="Пинг-понг"
      accentColor="#3B5BDB"
      onBack={onBack}
      onRestart={() => reset(mode)}
      rightBadge={`${scores.top} : ${scores.bottom}`}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-3 max-w-md mx-auto w-full gap-2">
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

        <div className="text-xs text-slate-300 font-semibold">
          {mode === 'ai' ? 'Водите пальцем по полю, чтобы отбивать мяч' : 'Верхний и нижний игроки управляют каждый своей половиной'}
        </div>

        <canvas
          ref={canvasRef}
          width={320}
          height={440}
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
