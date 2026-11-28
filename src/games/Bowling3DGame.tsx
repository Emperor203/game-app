import { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Smartphone } from 'lucide-react';

interface BallSkin {
  id: string;
  name: string;
  color: number;
  hex: string;
}

const BALL_SKINS: BallSkin[] = [
  { id: 'blue', name: 'Синий', color: 0x0ea5e9, hex: '#0EA5E9' },
  { id: 'red', name: 'Огонь', color: 0xef4444, hex: '#EF4444' },
  { id: 'gold', name: 'Золото', color: 0xfacc15, hex: '#FACC15' },
  { id: 'dark', name: 'Профи', color: 0x1e293b, hex: '#1E293B' },
];

interface PinState {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  fallen: boolean;
}

const PIN_ROWS: [number, number][] = [
  [0, -14.0],
  [-0.52, -14.85], [0.52, -14.85],
  [-1.04, -15.7], [0, -15.7], [1.04, -15.7],
  [-1.56, -16.55], [-0.52, -16.55], [0.52, -16.55], [1.56, -16.55],
];

export function Bowling3DGame({ onBack }: { onBack: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [skin, setSkin] = useState<BallSkin>(BALL_SKINS[0]);
  const [frame, setFrame] = useState(1);
  const [throwNum, setThrowNum] = useState<1 | 2>(1);
  const [score, setScore] = useState(0);
  const [pinsLeft, setPinsLeft] = useState(10);
  const [banner, setBanner] = useState('Свайпни вверх или встряхни телефон!');
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const gameRef = useRef({
    aimX: 0,
    ballX: 0,
    ballZ: 2.5,
    ballVx: 0,
    ballVz: 0,
    rolling: false,
    settledTimer: 0,
    pins: [] as PinState[],
    ballMesh: null as THREE.Mesh | null,
    camera: null as THREE.PerspectiveCamera | null,
    frame: 1,
    throwNum: 1 as 1 | 2,
    score: 0,
    standingBeforeThrow: 10,
    gameOver: false,
  });

  const resetPins = (onlyFallenRemove = false) => {
    const g = gameRef.current;
    g.pins.forEach((p, idx) => {
      if (onlyFallenRemove && p.fallen) {
        p.mesh.visible = false;
      } else if (!onlyFallenRemove) {
        const [px, pz] = PIN_ROWS[idx];
        p.x = px;
        p.y = 0;
        p.z = pz;
        p.vx = 0;
        p.vy = 0;
        p.vz = 0;
        p.rx = 0;
        p.rz = 0;
        p.fallen = false;
        p.mesh.visible = true;
        p.mesh.position.set(px, 0, pz);
        p.mesh.rotation.set(0, 0, 0);
      }
    });
  };

  const resetGame = () => {
    const g = gameRef.current;
    g.frame = 1;
    g.throwNum = 1;
    g.score = 0;
    g.standingBeforeThrow = 10;
    g.gameOver = false;
    g.rolling = false;
    g.ballX = 0;
    g.ballZ = 2.5;
    g.aimX = 0;
    if (g.ballMesh) g.ballMesh.position.set(0, 0.36, 2.5);
    resetPins(false);
    setFrame(1);
    setThrowNum(1);
    setScore(0);
    setPinsLeft(10);
    setGameOver(false);
    setBanner('Свайпни вверх или встряхни телефон!');
  };

  const launchBall = (vx: number, speed: number) => {
    const g = gameRef.current;
    if (g.rolling || g.gameOver) return;
    g.standingBeforeThrow = g.pins.filter((p) => !p.fallen).length;
    g.rolling = true;
    g.settledTimer = 0;
    g.ballVx = Math.max(-0.08, Math.min(0.08, vx));
    g.ballVz = -Math.max(0.24, Math.min(0.48, speed));
    sfx.move();
    setBanner('Шар катится...');
  };

  // Update ball skin color
  useEffect(() => {
    const mesh = gameRef.current.ballMesh;
    if (mesh) {
      (mesh.material as THREE.MeshStandardMaterial).color.setHex(skin.color);
    }
  }, [skin]);

  // Shake / Accelerometer listener
  useEffect(() => {
    let lastShake = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = Date.now();
      // Threshold for deliberate shake/swing
      if (mag > 22 && now - lastShake > 1200) {
        lastShake = now;
        setShakeEnabled(true);
        launchBall((acc.x || 0) * 0.002, Math.min(0.45, mag * 0.015));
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

  // Three.js Scene Setup
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1628);
    scene.fog = new THREE.Fog(0x0b1628, 16, 32);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 60);
    camera.position.set(0, 2.5, 6.2);
    camera.lookAt(0, 0.4, -8);
    gameRef.current.camera = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(4, 10, 6);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Bowling Lane (Wood)
    const laneGeo = new THREE.BoxGeometry(3.4, 0.2, 24);
    const laneMat = new THREE.MeshStandardMaterial({ color: 0xe6b87d, roughness: 0.25, metalness: 0.1 });
    const lane = new THREE.Mesh(laneGeo, laneMat);
    lane.position.set(0, -0.1, -7.5);
    lane.receiveShadow = true;
    scene.add(lane);

    // Gutters (Left & Right)
    const gutterGeo = new THREE.BoxGeometry(0.45, 0.14, 24);
    const gutterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const leftGutter = new THREE.Mesh(gutterGeo, gutterMat);
    leftGutter.position.set(-1.92, -0.14, -7.5);
    const rightGutter = new THREE.Mesh(gutterGeo, gutterMat);
    rightGutter.position.set(1.92, -0.14, -7.5);
    scene.add(leftGutter, rightGutter);

    // Neon Side Rails
    const railGeo = new THREE.BoxGeometry(0.12, 0.3, 24);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 });
    const leftRail = new THREE.Mesh(railGeo, railMat);
    leftRail.position.set(-2.2, 0.05, -7.5);
    const rightRail = new THREE.Mesh(railGeo, railMat);
    rightRail.position.set(2.2, 0.05, -7.5);
    scene.add(leftRail, rightRail);

    // Foul Line
    const foulGeo = new THREE.BoxGeometry(3.4, 0.02, 0.08);
    const foulMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const foulLine = new THREE.Mesh(foulGeo, foulMat);
    foulLine.position.set(0, 0.01, 1.0);
    scene.add(foulLine);

    // Back Backdrop Wall
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 3.0, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x162944 })
    );
    backWall.position.set(0, 1.4, -19.2);
    scene.add(backWall);

    // 10 Bowling Pins
    const pinBodyGeo = new THREE.CylinderGeometry(0.11, 0.17, 0.85, 14);
    const pinNeckGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 14);
    const pinHeadGeo = new THREE.SphereGeometry(0.12, 14, 12);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });

    const createdPins: PinState[] = PIN_ROWS.map(([px, pz]) => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(pinBodyGeo, whiteMat);
      body.position.y = 0.425;
      body.castShadow = true;
      const stripe = new THREE.Mesh(pinNeckGeo, redMat);
      stripe.position.y = 0.68;
      const head = new THREE.Mesh(pinHeadGeo, whiteMat);
      head.position.y = 0.88;
      grp.add(body, stripe, head);
      grp.position.set(px, 0, pz);
      scene.add(grp);
      return {
        mesh: grp,
        x: px,
        y: 0,
        z: pz,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        rz: 0,
        fallen: false,
      };
    });
    gameRef.current.pins = createdPins;

    // 3D Bowling Ball
    const ballGeo = new THREE.SphereGeometry(0.36, 24, 24);
    const ballMat = new THREE.MeshStandardMaterial({
      color: skin.color,
      roughness: 0.15,
      metalness: 0.35,
    });
    const ball = new THREE.Mesh(ballGeo, ballMat);
    ball.position.set(0, 0.36, 2.5);
    ball.castShadow = true;
    scene.add(ball);
    gameRef.current.ballMesh = ball;

    let animId = 0;

    const finishThrow = () => {
      const g = gameRef.current;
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

      if (knocked > 0) sfx.score();

      const isStrike = g.throwNum === 1 && nowStanding === 0;
      const isSpare = g.throwNum === 2 && nowStanding === 0;

      if (isStrike) {
        sfx.win();
        setBanner('🔥 СТРАЙК! Все 10 кеглей!');
      } else if (isSpare) {
        sfx.win();
        setBanner('✨ СПЭР! Добили все кегли!');
      } else {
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
        g.ballZ = 2.5;
        if (g.ballMesh) {
          g.ballMesh.position.set(g.aimX, 0.36, 2.5);
          g.ballMesh.rotation.set(0, 0, 0);
        }
      }, 950);
    };

    const animate = () => {
      const g = gameRef.current;

      if (g.rolling && g.ballMesh) {
        g.ballX += g.ballVx;
        g.ballZ += g.ballVz;
        // Gutter check
        if (Math.abs(g.ballX) > 1.75) {
          g.ballVx *= 0.2;
          g.ballX = Math.sign(g.ballX) * 1.9;
        }
        g.ballMesh.position.set(g.ballX, 0.36, g.ballZ);
        g.ballMesh.rotation.x += g.ballVz * 2.2;
        g.ballMesh.rotation.z -= g.ballVx * 2.0;

        // Smooth camera follow
        camera.position.z = Math.max(-7, g.ballZ + 3.8);
        camera.lookAt(g.ballX * 0.3, 0.4, g.ballZ - 6);

        // Ball vs Pins collision
        for (const pin of g.pins) {
          if (!pin.mesh.visible) continue;
          const dx = pin.x - g.ballX;
          const dz = pin.z - g.ballZ;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.54) {
            if (!pin.fallen) {
              pin.fallen = true;
              sfx.hit();
            }
            const nx = dx / (dist || 1);
            const nz = dz / (dist || 1);
            pin.vx += nx * 0.22 + g.ballVx * 0.4;
            pin.vz += nz * 0.22 + g.ballVz * 0.45;
            pin.vy += 0.08;
            pin.rx = (Math.random() - 0.5) * 0.3;
            pin.rz = (Math.random() - 0.5) * 0.3;
          }
        }

        // Pin vs Pin chain collisions & motion
        for (let i = 0; i < g.pins.length; i++) {
          const p = g.pins[i];
          if (!p.mesh.visible) continue;
          if (p.fallen || Math.hypot(p.vx, p.vz) > 0.01) {
            p.x += p.vx;
            p.z += p.vz;
            p.y = Math.max(0, p.y + p.vy);
            if (p.y > 0) p.vy -= 0.012;
            p.vx *= 0.94;
            p.vz *= 0.94;
            p.mesh.position.set(p.x, p.y, p.z);
            p.mesh.rotation.x = Math.min(Math.PI / 2, p.mesh.rotation.x + Math.abs(p.rx));
            p.mesh.rotation.z += p.rz;

            for (let j = 0; j < g.pins.length; j++) {
              if (i === j) continue;
              const o = g.pins[j];
              if (!o.mesh.visible) continue;
              const d2 = Math.hypot(o.x - p.x, o.z - p.z);
              if (d2 < 0.36 && Math.hypot(p.vx, p.vz) > 0.05) {
                if (!o.fallen) {
                  o.fallen = true;
                  sfx.hit();
                }
                o.vx += (o.x - p.x) * 0.25;
                o.vz += (o.z - p.z) * 0.25;
                o.rx = 0.22;
                o.rz = (Math.random() - 0.5) * 0.25;
              }
            }
          }
        }

        if (g.ballZ < -18.5) {
          g.settledTimer++;
          if (g.settledTimer > 28) {
            finishThrow();
          }
        }
      } else {
        // Idle camera return
        camera.position.z += (6.2 - camera.position.z) * 0.1;
        camera.lookAt(0, 0.4, -8);
        if (g.ballMesh) {
          g.ballMesh.position.x += (g.aimX - g.ballMesh.position.x) * 0.25;
        }
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swipe tracking on 3D canvas
  const swipeStart = useRef<{ x: number; y: number; t: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (gameRef.current.rolling || gameRef.current.gameOver) return;
    swipeStart.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!swipeStart.current || gameRef.current.rolling) return;
    const dx = e.clientX - swipeStart.current.x;
    gameRef.current.aimX = Math.max(-1.4, Math.min(1.4, dx * 0.012));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!swipeStart.current || gameRef.current.rolling) return;
    const dy = swipeStart.current.y - e.clientY;
    const dx = e.clientX - swipeStart.current.x;
    const dt = Math.max(40, Date.now() - swipeStart.current.t);
    swipeStart.current = null;

    if (dy > 35) {
      const speed = Math.min(0.46, Math.max(0.24, (dy / dt) * 0.28));
      const vx = (dx / dt) * 0.035;
      launchBall(vx, speed);
    }
  };

  return (
    <GameShell
      title="3D Боулинг"
      accentColor="#0EA5E9"
      onBack={onBack}
      onRestart={resetGame}
      rightBadge={`Фрейм ${frame}/10 • Бросок ${throwNum} • Очки: ${score}`}
    >
      <div className="flex-1 flex flex-col items-center justify-between p-2.5 max-w-md mx-auto w-full gap-2 select-none">
        {/* Status & Score */}
        <div className="w-full flex items-center justify-between gap-2 bg-[#1B3152] px-3 py-1.5 rounded-xl text-xs font-black">
          <span>Кеглей: {pinsLeft}/10</span>
          <span className="text-sky-300 truncate">{banner}</span>
          <span className="text-amber-300">{score} очк.</span>
        </div>

        {/* 3D WebGL Viewport */}
        <div
          ref={mountRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { swipeStart.current = null; }}
          className="w-full flex-1 min-h-[300px] rounded-2xl overflow-hidden border-4 border-[#27466E] shadow-2xl touch-none cursor-grab active:cursor-grabbing relative"
        />

        {/* Ball Color Picker + Shake Sensor Button */}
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
