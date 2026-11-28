import { useState, useEffect, useRef } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';

type UnoColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
type UnoValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'rev' | '+2' | 'wild' | '+4';

interface UnoCard {
  id: string;
  color: UnoColor;
  value: UnoValue;
}

const COLORS: Exclude<UnoColor, 'wild'>[] = ['red', 'blue', 'green', 'yellow'];
const COLOR_HEX: Record<UnoColor, string> = {
  red: '#E52521',
  blue: '#0072CE',
  green: '#2AA84A',
  yellow: '#F5C400',
  wild: '#1A1D24',
};
const COLOR_NAME: Record<Exclude<UnoColor, 'wild'>, string> = {
  red: 'Красный',
  blue: 'Синий',
  green: 'Зелёный',
  yellow: 'Жёлтый',
};

function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let uid = 1;
  for (const color of COLORS) {
    const vals: UnoValue[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', '+2'];
    for (const v of vals) {
      deck.push({ id: `u-${uid++}`, color, value: v });
      if (v !== '0') deck.push({ id: `u-${uid++}`, color, value: v });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `u-${uid++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `u-${uid++}`, color: 'wild', value: '+4' });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function labelFor(v: UnoValue): string {
  if (v === 'skip') return '⊘';
  if (v === 'rev') return '⇄';
  if (v === 'wild') return '';
  return v;
}

function speakUno() {
  sfx.score();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && !sfx.muted) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance('Уно!');
      utter.lang = 'ru-RU';
      utter.rate = 1.1;
      utter.pitch = 1.15;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore if speech synthesis unavailable
    }
  }
}

function MiniCardFan({ count, compact = false }: { count: number; compact?: boolean }) {
  const shown = Math.min(count, 7);
  return (
    <div className={`flex items-center justify-center ${compact ? '-space-x-4' : '-space-x-3.5'}`}>
      {Array.from({ length: shown }).map((_, i) => {
        const isLast = i === shown - 1;
        return (
          <div
            key={i}
            className={`${compact ? 'w-6 h-9' : 'w-8 h-12'} rounded-md bg-[#111827] border-[1.5px] border-white flex items-center justify-center shadow-md shrink-0`}
          >
            <div className="w-[74%] h-[64%] rounded-full bg-[#E52521] flex items-center justify-center">
              {isLast && (
                <span className={`${compact ? 'text-[5px]' : 'text-[6px]'} font-black text-[#F5C400] tracking-tighter`}>
                  UNO
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UnoCardFace({
  card,
  size = 'md',
  playable = true,
  onClick,
  disabled = false,
}: {
  card: UnoCard;
  size?: 'md' | 'lg';
  playable?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const lbl = labelFor(card.value);
  const isWild = card.color === 'wild';
  const dim = size === 'lg' ? 'w-20 h-29' : 'w-14 h-21';
  const cornerText = card.value === 'wild' ? '★' : lbl;

  return (
    <button
      onClick={onClick}
      disabled={disabled || !onClick}
      className={`${dim} rounded-2xl border-[3px] border-white relative overflow-hidden flex items-center justify-center shadow-lg transition shrink-0 ${
        onClick && playable && !disabled
          ? 'hover:-translate-y-1.5 active:scale-95 ring-2 ring-white/80 cursor-pointer'
          : !playable
          ? 'opacity-45'
          : ''
      }`}
      style={{ backgroundColor: COLOR_HEX[card.color] }}
    >
      <span className="absolute top-1 left-1.5 text-[10px] font-black text-white leading-none drop-shadow">
        {cornerText}
      </span>
      <span className="absolute bottom-1 right-1.5 text-[10px] font-black text-white leading-none rotate-180 drop-shadow">
        {cornerText}
      </span>

      <div
        className={`w-[78%] h-[68%] rounded-[50%] border-2 border-white/90 flex items-center justify-center shadow-inner -rotate-12 overflow-hidden ${
          isWild ? 'bg-slate-900' : 'bg-white/20'
        }`}
      >
        {isWild ? (
          <div className="relative w-full h-full grid grid-cols-2 grid-rows-2">
            <div className="bg-[#E52521]" />
            <div className="bg-[#0072CE]" />
            <div className="bg-[#F5C400]" />
            <div className="bg-[#2AA84A]" />
            {card.value === '+4' && (
              <span className="absolute inset-0 flex items-center justify-center text-white font-black text-lg drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] rotate-12">
                +4
              </span>
            )}
          </div>
        ) : (
          <span
            className={`font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)] rotate-12 ${
              size === 'lg' ? 'text-3xl' : 'text-xl'
            }`}
          >
            {lbl}
          </span>
        )}
      </div>
    </button>
  );
}

const SEAT_NAMES = ['Вы', 'Бот 1', 'Бот 2', 'Бот 3'];

export function UnoGame({ onBack }: { onBack: () => void }) {
  const [playerCount, setPlayerCount] = useState<2 | 4>(4);
  const [deck, setDeck] = useState<UnoCard[]>([]);
  const [hands, setHands] = useState<UnoCard[][]>([[], [], [], []]);
  const [topCard, setTopCard] = useState<UnoCard | null>(null);
  const [activeColor, setActiveColor] = useState<Exclude<UnoColor, 'wild'>>('red');
  const [turn, setTurn] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [pickingColor, setPickingColor] = useState<UnoCard | null>(null);
  const [unoCalled, setUnoCalled] = useState(false);
  const [unoTimerSec, setUnoTimerSec] = useState<number | null>(null);
  const [unoShoutBanner, setUnoShoutBanner] = useState<string | null>(null);
  const [drewThisTurn, setDrewThisTurn] = useState(false);
  const [dealing, setDealing] = useState(true);
  const [winner, setWinner] = useState<number | null>(null);
  const [status, setStatus] = useState('Тасуем колоду...');
  const [dragCard, setDragCard] = useState<UnoCard | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const discardRef = useRef<HTMLDivElement | null>(null);

  const init = (count: 2 | 4 = playerCount) => {
    setPlayerCount(count);
    const d = createUnoDeck();
    const fullHands: UnoCard[][] = Array.from({ length: count }, (_, i) => d.slice(i * 7, (i + 1) * 7));
    let topIdx = count * 7;
    while (d[topIdx].color === 'wild' || d[topIdx].value === '+2' || d[topIdx].value === 'skip' || d[topIdx].value === 'rev') {
      topIdx++;
    }
    const top = d[topIdx];
    const rem = [...d.slice(count * 7, topIdx), ...d.slice(topIdx + 1)];

    setDeck(rem);
    setHands(Array.from({ length: count }, () => []));
    setTopCard(null);
    setActiveColor(top.color as Exclude<UnoColor, 'wild'>);
    setTurn(0);
    setDir(1);
    setPickingColor(null);
    setUnoCalled(false);
    setUnoTimerSec(null);
    setUnoShoutBanner(null);
    setDrewThisTurn(false);
    setWinner(null);
    setDealing(true);
    setStatus('Тасуем и раздаём карты...');

    // Sequential dealing animation (1..7)
    for (let step = 1; step <= 7; step++) {
      setTimeout(() => {
        sfx.card();
        setHands(fullHands.map((fh) => fh.slice(0, step)));
        if (step === 7) {
          setTimeout(() => {
            sfx.move();
            setTopCard(top);
            setDealing(false);
            setStatus('Сыграйте карту в цвет или номинал');
          }, 220);
        }
      }, step * 140);
    }
  };

  useEffect(() => {
    init(4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canPlay = (card: UnoCard, top: UnoCard | null, color: Exclude<UnoColor, 'wild'>) => {
    if (!top) return false;
    if (card.color === 'wild') return true;
    return card.color === color || card.value === top.value;
  };

  const drawCards = (count: number, curDeck: UnoCard[]): { drawn: UnoCard[]; nextDeck: UnoCard[] } => {
    let pool = [...curDeck];
    if (pool.length < count) pool = [...pool, ...createUnoDeck()];
    return { drawn: pool.slice(0, count), nextDeck: pool.slice(count) };
  };

  const nextSeat = (from: number, stepDir: 1 | -1, steps = 1) => {
    return (((from + stepDir * steps) % playerCount) + playerCount) % playerCount;
  };

  // 5-second countdown when player has 1 card left and hasn't pressed UNO!
  useEffect(() => {
    const playerLen = hands[0]?.length ?? 0;
    if (winner !== null || dealing || playerLen !== 1 || unoCalled) {
      setUnoTimerSec(null);
      return;
    }

    setUnoTimerSec(5);
    const interval = setInterval(() => {
      setUnoTimerSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          // Time's up! Draw 2 penalty cards
          setDeck((curDeck) => {
            const { drawn, nextDeck } = drawCards(2, curDeck);
            setHands((curHands) =>
              curHands.map((h, i) => (i === 0 ? [...h, ...drawn] : h))
            );
            return nextDeck;
          });
          sfx.hit();
          setStatus('Не успели нажать UNO за 5 сек! +2 карты');
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hands[0]?.length, unoCalled, winner, dealing]);

  useEffect(() => {
    if (winner !== null || turn === 0 || !topCard) return;

    const timer = setTimeout(() => {
      const botHand = hands[turn];
      const playable = botHand.find((c) => canPlay(c, topCard, activeColor));

      if (!playable) {
        const { drawn, nextDeck } = drawCards(1, deck);
        const newHands = hands.map((h, i) => (i === turn ? [...h, ...drawn] : h));
        sfx.card();
        setHands(newHands);
        setDeck(nextDeck);
        setTurn(nextSeat(turn, dir, 1));
        setStatus(`${SEAT_NAMES[turn]} взял карту`);
        return;
      }

      const nextBotHand = botHand.filter((c) => c.id !== playable.id);
      if (nextBotHand.length === 1) {
        speakUno();
        setUnoShoutBanner(`${SEAT_NAMES[turn]}: УНО!`);
        setTimeout(() => setUnoShoutBanner(null), 1500);
      }

      let newHands = hands.map((h, i) => (i === turn ? nextBotHand : h));
      let nextDeck = deck;
      let nextDir = dir;
      let steps = 1;
      const nextCol: Exclude<UnoColor, 'wild'> =
        playable.color === 'wild'
          ? COLORS[Math.floor(Math.random() * 4)]
          : playable.color;

      sfx.card();
      setTopCard(playable);
      setActiveColor(nextCol);

      if (nextBotHand.length === 0) {
        setHands(newHands);
        setWinner(turn);
        setStatus(`${SEAT_NAMES[turn]} победил!`);
        sfx.lose();
        return;
      }

      if (playable.value === 'rev') {
        if (playerCount === 2) {
          steps = 2; // In 2-player UNO, Reverse acts like Skip!
        } else {
          nextDir = (dir * -1) as 1 | -1;
          setDir(nextDir);
        }
      } else if (playable.value === 'skip') {
        steps = 2;
      } else if (playable.value === '+2' || playable.value === '+4') {
        const victim = nextSeat(turn, nextDir, 1);
        const addCount = playable.value === '+2' ? 2 : 4;
        const res = drawCards(addCount, nextDeck);
        nextDeck = res.nextDeck;
        newHands = newHands.map((h, i) => (i === victim ? [...h, ...res.drawn] : h));
        steps = 2;
      }

      setHands(newHands);
      setDeck(nextDeck);
      setTurn(nextSeat(turn, nextDir, steps));
      setDrewThisTurn(false);

      const actionNote =
        playable.value === 'rev'
          ? 'сменил направление'
          : playable.value === 'skip'
          ? 'пропустил ход'
          : playable.value === '+2' || playable.value === '+4'
          ? `дал ${playable.value}!`
          : `сыграл (${COLOR_NAME[nextCol]})`;
      setStatus(`${SEAT_NAMES[turn]} ${actionNote}`);
    }, 850);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, winner, topCard, activeColor, dir, hands, deck, playerCount]);

  const playPlayerCard = (card: UnoCard, chosenWildColor?: Exclude<UnoColor, 'wild'>) => {
    if (winner !== null || turn !== 0) return;
    if (!canPlay(card, topCard, activeColor)) return;

    if (card.color === 'wild' && !chosenWildColor) {
      sfx.click();
      setPickingColor(card);
      return;
    }

    const nextPlayerHand = hands[0].filter((c) => c.id !== card.id);
    let nextDeck = deck;

    sfx.card();

    const nextCol = chosenWildColor ?? (card.color as Exclude<UnoColor, 'wild'>);
    let newHands = hands.map((h, i) => (i === 0 ? nextPlayerHand : h));
    let nextDir = dir;
    let steps = 1;

    setPickingColor(null);
    setTopCard(card);
    setActiveColor(nextCol);
    if (nextPlayerHand.length > 2) setUnoCalled(false);
    setDrewThisTurn(false);

    if (nextPlayerHand.length === 0) {
      setHands(newHands);
      setWinner(0);
      setStatus('УНО! Вы победили!');
      sfx.win();
      return;
    }

    if (card.value === 'rev') {
      if (playerCount === 2) {
        steps = 2;
      } else {
        nextDir = (dir * -1) as 1 | -1;
        setDir(nextDir);
      }
    } else if (card.value === 'skip') {
      steps = 2;
    } else if (card.value === '+2' || card.value === '+4') {
      const victim = nextSeat(0, nextDir, 1);
      const addCount = card.value === '+2' ? 2 : 4;
      const res = drawCards(addCount, nextDeck);
      nextDeck = res.nextDeck;
      newHands = newHands.map((h, i) => (i === victim ? [...h, ...res.drawn] : h));
      steps = 2;
    }

    setHands(newHands);
    setDeck(nextDeck);
    setTurn(nextSeat(0, nextDir, steps));
    setStatus(nextPlayerHand.length === 1 && !unoCalled ? 'Осталась 1 карта! Нажмите UNO!' : 'Вы сыграли карту');
  };

  const handleDraw = () => {
    if (winner !== null || turn !== 0 || drewThisTurn) return;
    const { drawn, nextDeck } = drawCards(1, deck);
    const newHands = hands.map((h, i) => (i === 0 ? [...h, ...drawn] : h));
    sfx.card();
    setHands(newHands);
    setDeck(nextDeck);
    setDrewThisTurn(true);
    setUnoCalled(false);

    if (canPlay(drawn[0], topCard, activeColor)) {
      setStatus('Взяли подходящую карту — сыграйте её или нажмите «Пас»');
    } else {
      setStatus('Нет подходящих карт — нажмите «Пас»');
    }
  };

  const handlePass = () => {
    if (winner !== null || turn !== 0 || !drewThisTurn) return;
    sfx.click();
    setDrewThisTurn(false);
    setTurn(nextSeat(0, dir, 1));
    setStatus('Вы передали ход');
  };

  const handleUnoShout = () => {
    speakUno();
    setUnoCalled(true);
    setUnoTimerSec(null);
    setUnoShoutBanner('ВЫ КРИКНУЛИ: УНО!');
    setTimeout(() => setUnoShoutBanner(null), 1500);
  };

  const handleCardPointerDown = (card: UnoCard, playable: boolean, e: React.PointerEvent) => {
    if (!playable || winner !== null || turn !== 0 || dealing) return;
    sfx.click();
    setDragCard(card);
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleUnoPointerMove = (e: React.PointerEvent) => {
    if (!dragCard) return;
    setDragPos({ x: e.clientX, y: e.clientY });
  };

  const handleUnoPointerUp = (e: React.PointerEvent) => {
    if (!dragCard) return;
    const card = dragCard;
    setDragCard(null);
    setDragPos(null);

    if (discardRef.current) {
      const rect = discardRef.current.getBoundingClientRect();
      const overDiscard =
        e.clientX >= rect.left - 35 &&
        e.clientX <= rect.right + 35 &&
        e.clientY >= rect.top - 35 &&
        e.clientY <= rect.bottom + 35;
      if (overDiscard) {
        playPlayerCard(card);
      }
    }
  };

  const playerHand = hands[0] ?? [];
  const topBotIdx = playerCount === 2 ? 1 : 2;

  return (
    <GameShell
      title="УНО (Оригинал)"
      accentColor="#E52521"
      onBack={onBack}
      onRestart={() => init(playerCount)}
      rightBadge={dir === 1 ? '↻ По часовой' : '↺ Против часовой'}
    >
      <div
        onPointerMove={handleUnoPointerMove}
        onPointerUp={handleUnoPointerUp}
        onPointerCancel={handleUnoPointerUp}
        className="flex-1 flex flex-col justify-between p-2.5 max-w-md mx-auto w-full gap-1.5 relative touch-none select-none"
      >
        {/* 2 vs 4 players toggle */}
        <div className="grid grid-cols-2 gap-2 w-full bg-[#0F1E33] p-1 rounded-xl shrink-0">
          <button
            onClick={() => { sfx.click(); init(2); }}
            className={`py-1 rounded-lg text-xs font-bold ${playerCount === 2 ? 'bg-[#E52521] text-white' : 'text-slate-400'}`}
          >
            2 игрока
          </button>
          <button
            onClick={() => { sfx.click(); init(4); }}
            className={`py-1 rounded-lg text-xs font-bold ${playerCount === 4 ? 'bg-[#E52521] text-white' : 'text-slate-400'}`}
          >
            4 игрока
          </button>
        </div>

        {/* Top Opponent with Card Fan */}
        <div className="flex justify-center shrink-0">
          <div
            className={`rounded-2xl px-3 py-1.5 border flex flex-col items-center gap-1 transition ${
              turn === topBotIdx
                ? 'bg-amber-400/20 border-amber-400 ring-2 ring-amber-300/60'
                : 'bg-[#0F1E33] border-white/10'
            }`}
          >
            <div className="text-[11px] font-black text-white">
              {SEAT_NAMES[topBotIdx]} • {hands[topBotIdx]?.length ?? 0}
            </div>
            <MiniCardFan count={hands[topBotIdx]?.length ?? 0} />
          </div>
        </div>

        {/* Status */}
        <div
          className={`rounded-xl px-3 py-1.5 text-center text-xs font-bold shrink-0 ${
            winner === 0
              ? 'bg-emerald-500 text-white'
              : winner !== null
              ? 'bg-rose-500 text-white'
              : turn === 0
              ? 'bg-[#2288E8] text-white'
              : 'bg-[#1B3152] text-slate-200'
          }`}
        >
          {turn === 0 && winner === null ? `Ваш ход! ${status}` : status}
        </div>

        {/* UNO! Shout Floating Toast */}
        {unoShoutBanner && (
          <div className="absolute top-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-red-500 text-slate-900 font-black text-base shadow-2xl border-2 border-white animate-bounce">
            {unoShoutBanner}
          </div>
        )}

        {/* Middle Table: Left Bot (if 4p), Center Deck + Discard + UNO Button, Right Bot (if 4p) */}
        <div className="flex-1 flex items-center justify-between gap-1 my-1">
          {playerCount === 4 ? (
            <div
              className={`rounded-2xl p-1.5 border flex flex-col items-center gap-1.5 w-16 shrink-0 transition ${
                turn === 1 ? 'bg-amber-400/20 border-amber-400 ring-2 ring-amber-300/60' : 'bg-[#0F1E33] border-white/10'
              }`}
            >
              <div className="text-[9px] font-black text-center leading-tight">{SEAT_NAMES[1]}</div>
              <MiniCardFan count={hands[1]?.length ?? 0} compact />
              <span className="text-[10px] font-bold text-sky-300">{hands[1]?.length ?? 0}</span>
            </div>
          ) : (
            <div className="w-4" />
          )}

          {/* Center Deck (Left) + Top Card (Center) + UNO Button (Right) */}
          <div className="flex-1 flex flex-col items-center gap-2.5 px-2">
            <div className="w-full flex items-center justify-between gap-2">
              {/* Draw Pile on the Left */}
              <button
                onClick={handleDraw}
                disabled={dealing || turn !== 0 || winner !== null || drewThisTurn}
                className={`w-16 h-24 rounded-2xl bg-[#111827] border-[3px] border-white flex flex-col items-center justify-center shadow-xl active:scale-95 disabled:opacity-70 transition shrink-0 ${
                  dealing ? 'animate-pulse scale-105' : ''
                }`}
              >
                <div className="w-[82%] h-[62%] rounded-[50%] bg-[#E52521] -rotate-12 flex items-center justify-center border-2 border-white">
                  <span className="text-sm font-black text-[#F5C400] tracking-tighter rotate-12">UNO</span>
                </div>
                <span className="text-[9px] font-bold text-slate-300 mt-0.5">Взять</span>
              </button>

              {/* Active Top Card in the Center */}
              {topCard && (
                <div
                  ref={discardRef}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-1 transition ${
                    dragCard ? 'ring-2 ring-amber-300 bg-amber-400/15 scale-105' : ''
                  }`}
                >
                  <UnoCardFace card={topCard} size="lg" />
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F1E33] border border-white/15 text-[10px] font-bold">
                    <span className="w-2.5 h-2.5 rounded-full border border-white" style={{ backgroundColor: COLOR_HEX[activeColor] }} />
                    <span>{COLOR_NAME[activeColor]}</span>
                  </div>
                </div>
              )}

              {/* UNO! Shout Button on the Right (appears when <= 2 cards) */}
              <div className="flex flex-col items-center gap-1.5 w-16 shrink-0">
                {playerHand.length <= 2 && !dealing && (
                  <button
                    onClick={handleUnoShout}
                    disabled={winner !== null}
                    className={`w-full py-2.5 rounded-2xl font-black text-[11px] uppercase tracking-wider border-2 border-white shadow-lg transition active:scale-95 ${
                      !unoCalled
                        ? 'bg-gradient-to-r from-[#E52521] to-[#F5C400] text-white animate-bounce ring-2 ring-yellow-300'
                        : 'bg-emerald-500 text-white'
                    }`}
                  >
                    {unoCalled
                      ? 'UNO ✓'
                      : unoTimerSec !== null
                      ? `🔊 UNO!\n(${unoTimerSec}с)`
                      : '🔊\nUNO!'}
                  </button>
                )}

                {drewThisTurn && turn === 0 && (
                  <button
                    onClick={handlePass}
                    className="w-full py-1.5 rounded-xl bg-slate-600 hover:bg-slate-500 text-white font-black text-[10px] uppercase shadow"
                  >
                    Пас
                  </button>
                )}
              </div>
            </div>
          </div>

          {playerCount === 4 ? (
            <div
              className={`rounded-2xl p-1.5 border flex flex-col items-center gap-1.5 w-16 shrink-0 transition ${
                turn === 3 ? 'bg-amber-400/20 border-amber-400 ring-2 ring-amber-300/60' : 'bg-[#0F1E33] border-white/10'
              }`}
            >
              <div className="text-[9px] font-black text-center leading-tight">{SEAT_NAMES[3]}</div>
              <MiniCardFan count={hands[3]?.length ?? 0} compact />
              <span className="text-[10px] font-bold text-sky-300">{hands[3]?.length ?? 0}</span>
            </div>
          ) : (
            <div className="w-4" />
          )}
        </div>

        {/* Wild Color Picker */}
        {pickingColor && (
          <div className="rounded-2xl bg-[#0F1E33] border-2 border-white/25 p-2.5 text-center space-y-2 shrink-0">
            <div className="text-xs font-black uppercase">Выберите цвет карты</div>
            <div className="grid grid-cols-4 gap-2">
              {COLORS.map((col) => (
                <button
                  key={col}
                  onClick={() => playPlayerCard(pickingColor, col)}
                  className="py-2 rounded-xl font-black text-xs text-white border-2 border-white/70 shadow"
                  style={{ backgroundColor: COLOR_HEX[col] }}
                >
                  {COLOR_NAME[col]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Player Hand */}
        <div className="flex items-center justify-center -space-x-2.5 flex-wrap gap-y-1.5 pb-1.5 px-1 shrink-0">
          {playerHand.map((card) => {
            const playable = turn === 0 && canPlay(card, topCard, activeColor);
            const isDragged = dragCard?.id === card.id;
            return (
              <div
                key={card.id}
                onPointerDown={(e) => handleCardPointerDown(card, playable, e)}
                className={isDragged ? 'opacity-25' : ''}
              >
                <UnoCardFace
                  card={card}
                  playable={playable}
                  disabled={!playable || winner !== null}
                  onClick={() => playPlayerCard(card)}
                />
              </div>
            );
          })}
        </div>

        {/* Floating Dragged UNO Card */}
        {dragCard && dragPos && (
          <div
            className="fixed z-50 pointer-events-none"
            style={{
              left: dragPos.x,
              top: dragPos.y - 24,
              transform: 'translate(-50%, -50%) scale(1.15)',
            }}
          >
            <UnoCardFace card={dragCard} playable />
          </div>
        )}
      </div>
    </GameShell>
  );
}
