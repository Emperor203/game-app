import { useState, useEffect, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Smartphone } from 'lucide-react';

interface BallSkin {
  id: string;
  name: string;
  hex: string;
  dark: string;
}

const BALL_SKINS: BallSkin[] = [
  { id: 'blue', name: 'Синий', hex: '#0EA5E9', dark: '#0369A1' },
  { id: 'red', name: 'Огонь', hex: '#EF4444', dark: '#991B1B' },
  { id: 'gold', name: 'Золото', hex: '#FACC15', dark: '#A16207' },
  { id: 'dark', name: 'Профи', hex: '#334155', dark: '#0F172A' },
];

interface Pin2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  va: number;
  fallen: boolean;
  visible: boolean;
}

// 10 pins in classic triangle at top of 320x460 lane
const PIN_COORDS: [number, number][] = [
  [160, 128],
  [144, 104], [176, 104],
  [128, 80], [160, 80], [192, 80],
  [112, 56], [144, 56], [176, 56], [208, 56],
];

export function Bowling3DGame({ onBack }: { onBack: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [skin, setSkin] = useState<BallSkin>(BALL_SKINS[0]);
  const skinRef = useRef<BallSkin>(BALL_SKINS[0]);

  const [frame, setFrame] = useState(1);
  const [throwNum, setThrowNum] = useState<1 | 2>(1);
  const [score, setScore] = useState(0);
  const [pinsLeft, setPinsLeft] = useState(10);
  const [banner, setBanner] = useState('Свайпни вверх или встряхни телефон!');
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    aimX: 160,
    ballX: 160,
    ballY: 405,
    vx: 0,
    vy: 0,
    rolling: false,
    settledTicks: 0,
    pins: PIN_COORDS.map(([x, y]) => ({
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      va: 0,
      fallen: false,
      visible: true,
    })) as Pin2D[],
    frame: 1,
    throwNum: 1 as 1 | 2,
    score: 0,
    standingBeforeThrow: 10,
    gameOver: false,
  });

  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);

  const resetPins = (onlyRemoveFallen: boolean) => {
    const g = stateRef.current;
    g.pins.forEach((p, idx) => {
      if (onlyRemoveFallen) {
        if (p.fallen) p.visible = false;
      } else {
        const [px, py] = PIN_COORDS[idx];
        p.x = px;
        p.y = py;
        p.vx = 0;
        p.vy = 0;
        p.angle = 0;
        p.va = 0;
        p.fallen = false;
        p.visible = true;
      }
    });
  };

  const resetGame = () => {
    const g = stateRef.current;
    g.frame = 1;
    g.throwNum = 1;
    g.score = 0;
    g.standingBeforeThrow = 10;
    g.gameOver = false;
    g.rolling = false;
    g.aimX = 160;
    g.ballX = 160;
    g.ballY = 405;
    g.vx = 0;
    g.vy = 0;
    resetPins(false);
    setFrame(1);
    setThrowNum(1);
    setScore(0);
    setPinsLeft(10);
    setGameOver(false);
    setBanner('Свайпни вверх или встряхни телефон!');
  };

  const launchBall = (vx: number, speedY: number) => {
    const g = stateRef.current;
    if (g.rolling || g.gameOver) return;
    g.standingBeforeThrow = g.pins.filter((p) => !p.fallen).length;
    g.rolling = true;
    g.settledTicks = 0;
    g.vx = Math.max(-3.5, Math.min(3.5, vx));
    g.vy = -Math.max(7.5, Math.min(14.5, speedY));
    sfx.move();
    setBanner('Шар катится...');
  };

  // Accelerometer Shake-to-Throw
  useEffect(() => {
    let lastShake = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = Date.now();
      if (mag > 22 && now - lastShake > 1200) {
        lastShake = now;
        setShakeEnabled(true);
        launchBall((acc.x || 0) * 0.15, Math.min(14, mag * 0.48));
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, []);

  const enableShakePermission = async () => {
    sfx.click();
    const dm = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof dm?.requestPermission === 'function') {
      try {
        const res = await dm.requestPermission();
        if (res === 'granted') {
          setShakeEnabled(true);
          setBanner('Встряхивание включено! Взмахни телефоном!');
        }
      } catch {
        setBanner('Используйте свайп вверх для броска');
      }
    } else {
      setShakeEnabled(true);
      setBanner('Тряси/взмахни телефоном для броска!');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width; // 320
    const H = canvas.height; // 460
    const BALL_R = 16;
    const PIN_R = 10;
    const LANE_LEFT = 46;
    const LANE_RIGHT = W - 46;

    let animId = 0;

    const finishThrow = () => {
      const g = stateRef.current;
      g.rolling = false;
      const nowStanding = g.pins.filter((p) => !p.fallen).length;
      const knocked = g.standingBeforeThrow - nowStanding;
      const nextScore = g.score + knocked;
      g.score = nextScore;
      setScore(nextScore);
      setPinsLeft(nowStanding);

      const prevBest = Number(localStorage.getItem('bowling_best') || '0');
      if (nextScore > prevBest) {
        localStorage.setItem('bowling_best', String(nextScore));
      }

      const isStrike = g.throwNum === 1 && nowStanding === 0;
      const isSpare = g.throwNum === 2 && nowStanding === 0;

      if (isStrike) {
        sfx.win();
        setBanner('🔥 СТРАЙК! Все 10 кеглей!');
      } else if (isSpare) {
        sfx.win();
        setBanner('✨ СПЭР! Добили все кегли!');
      } else {
        if (knocked > 0) sfx.score();
        setBanner(`Сбито кеглей: ${knocked}`);
      }

      setTimeout(() => {
        if (isStrike || g.throwNum === 2 || nowStanding === 0) {
          if (g.frame >= 10) {
            g.gameOver = true;
            setGameOver(true);
            setBanner(`🏆 Игра окончена! Итого: ${g.score} очков`);
          } else {
            g.frame += 1;
            g.throwNum = 1;
            setFrame(g.frame);
            setThrowNum(1);
            resetPins(false);
            setPinsLeft(10);
          }
        } else {
          g.throwNum = 2;
          setThrowNum(2);
          resetPins(true);
        }
        g.ballX = g.aimX;
        g.ballY = 405;
        g.vx = 0;
        g.vy = 0;
      }, 900);
    };

    const loop = () => {
      const g = stateRef.current;

      if (g.rolling) {
        g.ballX += g.vx;
        g.ballY += g.vy;

        // Gutter capture
        if (g.ballX < LANE_LEFT + 4) {
          g.ballX = LANE_LEFT - 12;
          g.vx = 0;
        } else if (g.ballX > LANE_RIGHT - 4) {
          g.ballX = LANE_RIGHT + 12;
          g.vx = 0;
        }

        // Ball vs Pins
        for (const p of g.pins) {
          if (!p.visible) continue;
          const dx = p.x - g.ballX;
          const dy = p.y - g.ballY;
          const dist = Math.hypot(dx, dy);
          if (dist < BALL_R + PIN_R) {
            if (!p.fallen) {
              p.fallen = true;
              sfx.hit();
            }
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);
            p.vx += nx * 6.5 + g.vx * 0.35;
            p.vy += ny * 6.5 + g.vy * 0.35;
            p.va = (Math.random() - 0.5) * 0.35;
          }
        }

        // Pin vs Pin physics
        for (let i = 0; i < g.pins.length; i++) {
          const p = g.pins[i];
          if (!p.visible) continue;
          if (p.fallen || Math.hypot(p.vx, p.vy) > 0.1) {
            p.x += p.vx;
            p.y += p.vy;
            p.angle += p.va;
            p.vx *= 0.93;
            p.vy *= 0.93;
            p.va *= 0.94;

            for (let j = 0; j < g.pins.length; j++) {
              if (i === j) continue;
              const o = g.pins[j];
              if (!o.visible) continue;
              const d2 = Math.hypot(o.x - p.x, o.y - p.y);
              if (d2 < PIN_R * 2 && Math.hypot(p.vx, p.vy) > 0.7) {
                if (!o.fallen) {
                  o.fallen = true;
                  sfx.hit();
                }
                const nx = (o.x - p.x) / (d2 || 1);
                const ny = (o.y - p.y) / (d2 || 1);
                o.vx += nx * 4.5;
                o.vy += ny * 4.5;
                o.va = (Math.random() - 0.5) * 0.35;
              }
            }
          }
        }

        if (g.ballY < -20) {
          g.settledTicks++;
          if (g.settledTicks > 26) {
            finishThrow();
          }
        }
      } else {
        g.ballX += (g.aimX - g.ballX) * 0.3;
      }

      // --- Draw 2D Bowling Alley ---
      ctx.fillStyle = '#0B1628';
      ctx.fillRect(0, 0, W, H);

      // Gutters
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(LANE_LEFT - 22, 0, 22, H);
      ctx.fillRect(LANE_RIGHT, 0, 22, H);

      // Neon side rails
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(LANE_LEFT - 26, 0, 4, H);
      ctx.fillRect(LANE_RIGHT + 22, 0, 4, H);

      // Wooden Lane
      ctx.fillStyle = '#E6B87D';
      ctx.fillRect(LANE_LEFT, 0, LANE_RIGHT - LANE_LEFT, H);

      // Wood plank lines
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.16)';
      ctx.lineWidth = 1;
      for (let x = LANE_LEFT + 22; x < LANE_RIGHT; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }

      // Foul line
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(LANE_LEFT, 368, LANE_RIGHT - LANE_LEFT, 4);

      // Aiming arrows
      ctx.fillStyle = 'rgba(120, 53, 15, 0.38)';
      for (let ax = LANE_LEFT + 34; ax < LANE_RIGHT - 20; ax += 40) {
        ctx.beginPath();
        ctx.moveTo(ax, 275);
        ctx.lineTo(ax - 5, 286);
        ctx.lineTo(ax + 5, 286);
        ctx.closePath();
        ctx.fill();
      }

      // Dotted aim line when idle
      if (!g.rolling && !g.gameOver) {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.ballX, g.ballY - BALL_R);
        ctx.lineTo(g.ballX, 140);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Pins
      for (const p of g.pins) {
        if (!p.visible) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        if (p.fallen) {
          // Fallen pin silhouette
          ctx.fillStyle = '#E2E8F0';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-5, -13, 10, 26, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(-4, -6, 8, 4);
        } else {
          // Standing pin (top-down with red neck ring)
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, PIN_R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Bowling Ball
      const sk = skinRef.current;
      ctx.fillStyle = sk.hex;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(g.ballX, g.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Finger holes
      ctx.fillStyle = sk.dark;
      ctx.beginPath();
      ctx.arc(g.ballX - 4, g.ballY - 5, 2.3, 0, Math.PI * 2);
      ctx.arc(g.ballX + 4, g.ballY - 5, 2.3, 0, Math.PI * 2);
      ctx.arc(g.ballX, g.ballY + 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const swipeStart = useRef<{ x: number; y: number; t: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (stateRef.current.rolling || stateRef.current.gameOver) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const localX = ((e.clientX - rect.left) / rect.width) * 320;
      stateRef.current.aimX = Math.max(66, Math.min(254, localX));
    }
    swipeStart.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!swipeStart.current || stateRef.current.rolling) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const localX = ((e.clientX - rect.left) / rect.width) * 320;
      stateRef.current.aimX = Math.max(66, Math.min(254, localX));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!swipeStart.current || stateRef.current.rolling) return;
    const dy = swipeStart.current.y - e.clientY;
    const dx = e.clientX - swipeStart.current.x;
    const dt = Math.max(40, Date.now() - swipeStart.current.t);
    swipeStart.current = null;

    if (dy > 30) {
      const speedY = Math.min(14.5, Math.max(7.5, (dy / dt) * 8.5));
      const vx = (dx / dt) * 2.2;
      launchBall(vx, speedY);
    }
  };

  return (
    <GameShell
      title="Боулинг"
      accentColor="#0EA5E9"
      onBack={onBack}
      onRestart={resetGame}
      rightBadge={`Фрейм ${frame}/10 • Бросок ${throwNum} • ${score} очк.`}
    >
      <div className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2 select-none">
        <div className="w-full flex items-center justify-between gap-2 bg-[#1B3152] px-3 py-1.5 rounded-xl text-xs font-black">
          <span>Кеглей: {pinsLeft}/10</span>
          <span className="text-sky-300 truncate">{banner}</span>
          <span className="text-amber-300">{score} очк.</span>
        </div>

        <canvas
          ref={canvasRef}
          width={320}
          height={460}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { swipeStart.current = null; }}
          className="w-full max-w-[330px] rounded-2xl border-4 border-[#27466E] touch-none shadow-2xl cursor-grab active:cursor-grabbing"
        />

        <div className="w-full flex items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-1.5 bg-[#0F1E33] p-1.5 rounded-xl border border-white/10">
            {BALL_SKINS.map((b) => (
              <button
                key={b.id}
                onClick={() => { sfx.click(); setSkin(b); }}
                title={b.name}
                className={`w-7 h-7 rounded-full border-2 transition ${
                  skin.id === b.id ? 'border-white scale-110 shadow-lg' : 'border-white/30 opacity-75'
                }`}
                style={{ backgroundColor: b.hex }}
              />
            ))}
          </div>

          <button
            onClick={enableShakePermission}
            className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 border transition ${
              shakeEnabled
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-[#1B3152] border-sky-400/30 text-sky-200'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            {shakeEnabled ? 'Встряска активна' : 'Бросок встряской'}
          </button>

          {gameOver && (
            <button
              onClick={resetGame}
              className="px-3 py-2 rounded-xl bg-emerald-500 text-white text-xs font-black uppercase"
            >
              Ещё раз
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
}
