import { useState, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';

type Suit = '♠' | '♥' | '♦' | '♣';
interface Card {
  id: string;
  suit: Suit;
  rank: number; // 6..14 (11=J, 12=Q, 13=K, 14=A)
}

interface TablePair {
  attack: Card;
  defense: Card | null;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANK_LABEL: Record<number, string> = {
  6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'В', 12: 'Д', 13: 'К', 14: 'Т',
};

function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 6; rank <= 14; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function canBeat(atk: Card, def: Card, trump: Suit): boolean {
  if (def.suit === atk.suit && def.rank > atk.rank) return true;
  if (def.suit === trump && atk.suit !== trump) return true;
  return false;
}

function CardView({
  card,
  trump,
  onClick,
  selected,
  small,
}: {
  card: Card;
  trump: Suit;
  onClick?: () => void;
  selected?: boolean;
  small?: boolean;
}) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  const isTrump = card.suit === trump;
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`relative rounded-xl bg-white border-2 flex flex-col items-center justify-between font-black shadow-md transition active:scale-95 ${
        small ? 'w-12 h-16 p-1 text-xs' : 'w-14 h-20 p-1.5 text-sm'
      } ${selected ? 'border-yellow-400 -translate-y-2 ring-2 ring-yellow-300' : 'border-slate-300'} ${
        isRed ? 'text-rose-600' : 'text-slate-900'
      }`}
    >
      <span className="self-start leading-none">{RANK_LABEL[card.rank]}</span>
      <span className={small ? 'text-lg' : 'text-2xl'}>{card.suit}</span>
      <span className="self-end leading-none rotate-180">{RANK_LABEL[card.rank]}</span>
      {isTrump && (
        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-[9px] text-slate-900 flex items-center justify-center font-black shadow">
          ★
        </span>
      )}
    </button>
  );
}

export function DurakGame({ onBack }: { onBack: () => void }) {
  const [deck, setDeck] = useState<Card[]>([]);
  const [trump, setTrump] = useState<Suit>('♥');
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [aiHand, setAiHand] = useState<Card[]>([]);
  const [table, setTable] = useState<TablePair[]>([]);
  const [attacker, setAttacker] = useState<'player' | 'ai'>('player');
  const [status, setStatus] = useState('Ваш ход! Выберите карту для атаки');
  const [winner, setWinner] = useState<'player' | 'ai' | 'draw' | null>(null);

  const initGame = () => {
    const d = createDeck();
    const t = d[d.length - 1].suit;
    const p = d.slice(0, 6);
    const a = d.slice(6, 12);
    const rem = d.slice(12);
    setDeck(rem);
    setTrump(t);
    setPlayerHand(p);
    setAiHand(a);
    setTable([]);
    setAttacker('player');
    setWinner(null);
    setStatus('Ваш ход! Выберите карту для атаки');
  };

  useEffect(() => {
    initGame();
  }, []);

  const checkWin = (pH: Card[], aH: Card[], d: Card[]) => {
    if (d.length === 0) {
      if (pH.length === 0 && aH.length === 0) {
        setWinner('draw');
        setStatus('Ничья!');
        return true;
      }
      if (pH.length === 0) {
        setWinner('player');
        setStatus('Победа! Вы вышли первым!');
        sfx.win();
        return true;
      }
      if (aH.length === 0) {
        setWinner('ai');
        setStatus('Бот победил! Вы остались в дураках');
        sfx.lose();
        return true;
      }
    }
    return false;
  };

  const refillHands = (pH: Card[], aH: Card[], d: Card[], first: 'player' | 'ai') => {
    const nextDeck = [...d];
    const nextP = [...pH];
    const nextA = [...aH];
    const order = first === 'player' ? [nextP, nextA] : [nextA, nextP];
    for (const hand of order) {
      while (hand.length < 6 && nextDeck.length > 0) {
        hand.push(nextDeck.shift()!);
      }
    }
    return { nextP, nextA, nextDeck };
  };

  const aiDefendOrTake = (currentTable: TablePair[], pH: Card[], aH: Card[], d: Card[]) => {
    const undefendedIdx = currentTable.findIndex((p) => p.defense === null);
    if (undefendedIdx === -1) return;

    const atkCard = currentTable[undefendedIdx].attack;
    const validDefs = aH
      .filter((c) => canBeat(atkCard, c, trump))
      .sort((x, y) => {
        const xt = x.suit === trump ? 1 : 0;
        const yt = y.suit === trump ? 1 : 0;
        if (xt !== yt) return xt - yt;
        return x.rank - y.rank;
      });

    if (validDefs.length > 0) {
      const chosen = validDefs[0];
      const nextTable = currentTable.map((p, i) => (i === undefendedIdx ? { ...p, defense: chosen } : p));
      const nextAi = aH.filter((c) => c.id !== chosen.id);
      sfx.card();
      setTable(nextTable);
      setAiHand(nextAi);
      if (!checkWin(pH, nextAi, d)) {
        setStatus('Бот отбился! Подкиньте карту или нажмите «Бита»');
      }
    } else {
      // AI takes all cards
      const taken = currentTable.flatMap((p) => (p.defense ? [p.attack, p.defense] : [p.attack]));
      const nextAi = [...aH, ...taken];
      const { nextP, nextA, nextDeck } = refillHands(pH, nextAi, d, 'player');
      sfx.move();
      setTable([]);
      setPlayerHand(nextP);
      setAiHand(nextA);
      setDeck(nextDeck);
      if (!checkWin(nextP, nextA, nextDeck)) {
        setAttacker('player');
        setStatus('Бот забрал карты! Снова ваш ход');
      }
    }
  };

  const aiAttack = (pH: Card[], aH: Card[], d: Card[], currentTable: TablePair[]) => {
    if (pH.length === 0 || aH.length === 0) return;
    const tableRanks = new Set(currentTable.flatMap((p) => [p.attack.rank, p.defense?.rank].filter(Boolean)));
    const candidates = currentTable.length === 0 ? aH : aH.filter((c) => tableRanks.has(c.rank));
    const sorted = [...candidates].sort((x, y) => {
      const xt = x.suit === trump ? 1 : 0;
      const yt = y.suit === trump ? 1 : 0;
      if (xt !== yt) return xt - yt;
      return x.rank - y.rank;
    });

    if (sorted.length > 0 && currentTable.length < 6) {
      const atk = sorted[0];
      const nextAi = aH.filter((c) => c.id !== atk.id);
      const nextTable = [...currentTable, { attack: atk, defense: null }];
      sfx.card();
      setAiHand(nextAi);
      setTable(nextTable);
      if (!checkWin(pH, nextAi, d)) {
        setStatus('Бот атакует! Отбейтесь картой или нажмите «Взять»');
      }
    } else {
      // AI ends attack (Бита)
      const { nextP, nextA, nextDeck } = refillHands(pH, aH, d, 'ai');
      sfx.move();
      setTable([]);
      setPlayerHand(nextP);
      setAiHand(nextA);
      setDeck(nextDeck);
      if (!checkWin(nextP, nextA, nextDeck)) {
        setAttacker('player');
        setStatus('Бита! Теперь ваш ход');
      }
    }
  };

  const handlePlayerCard = (card: Card) => {
    if (winner) return;

    if (attacker === 'player') {
      // Check if can attack / throw in
      if (table.some((p) => p.defense === null)) return;
      if (table.length >= 6 || aiHand.length === 0) return;
      if (table.length > 0) {
        const ranks = new Set(table.flatMap((p) => [p.attack.rank, p.defense?.rank].filter(Boolean)));
        if (!ranks.has(card.rank)) {
          setStatus('Можно подкидывать только карты такого же достоинства!');
          return;
        }
      }
      const nextP = playerHand.filter((c) => c.id !== card.id);
      const nextTable = [...table, { attack: card, defense: null }];
      sfx.card();
      setPlayerHand(nextP);
      setTable(nextTable);
      if (!checkWin(nextP, aiHand, deck)) {
        setTimeout(() => aiDefendOrTake(nextTable, nextP, aiHand, deck), 450);
      }
    } else {
      // Player defending
      const undefendedIdx = table.findIndex((p) => p.defense === null);
      if (undefendedIdx === -1) return;
      const atkCard = table[undefendedIdx].attack;
      if (!canBeat(atkCard, card, trump)) {
        setStatus('Эта карта не бьёт атакующую!');
        return;
      }
      const nextP = playerHand.filter((c) => c.id !== card.id);
      const nextTable = table.map((p, i) => (i === undefendedIdx ? { ...p, defense: card } : p));
      sfx.card();
      setPlayerHand(nextP);
      setTable(nextTable);
      if (!checkWin(nextP, aiHand, deck)) {
        setTimeout(() => aiAttack(nextP, aiHand, deck, nextTable), 500);
      }
    }
  };

  const handleBita = () => {
    if (winner || attacker !== 'player' || table.length === 0 || table.some((p) => p.defense === null)) return;
    const { nextP, nextA, nextDeck } = refillHands(playerHand, aiHand, deck, 'player');
    sfx.move();
    setTable([]);
    setPlayerHand(nextP);
    setAiHand(nextA);
    setDeck(nextDeck);
    if (!checkWin(nextP, nextA, nextDeck)) {
      setAttacker('ai');
      setStatus('Бита! Ход бота...');
      setTimeout(() => aiAttack(nextP, nextA, nextDeck, []), 500);
    }
  };

  const handleTake = () => {
    if (winner || attacker !== 'ai' || table.length === 0) return;
    const taken = table.flatMap((p) => (p.defense ? [p.attack, p.defense] : [p.attack]));
    const nextP = [...playerHand, ...taken];
    const { nextP: rP, nextA: rA, nextDeck } = refillHands(nextP, aiHand, deck, 'ai');
    sfx.move();
    setTable([]);
    setPlayerHand(rP);
    setAiHand(rA);
    setDeck(nextDeck);
    if (!checkWin(rP, rA, nextDeck)) {
      setAttacker('ai');
      setStatus('Вы забрали карты. Бот снова атакует...');
      setTimeout(() => aiAttack(rP, rA, nextDeck, []), 500);
    }
  };

  return (
    <GameShell
      title="Дурак"
      accentColor="#EB4B4B"
      onBack={onBack}
      onRestart={initGame}
      rightBadge={`Колода: ${deck.length} | Козырь: ${trump}`}
    >
      <div className="flex-1 flex flex-col justify-between p-3 max-w-md mx-auto w-full gap-2">
        {/* Opponent Hand */}
        <div className="flex flex-col items-center gap-1">
          <div className="text-xs font-bold text-slate-300">Бот ({aiHand.length} карт)</div>
          <div className="flex justify-center -space-x-3">
            {aiHand.map((c) => (
              <div
                key={c.id}
                className="w-10 h-14 rounded-lg bg-gradient-to-br from-rose-500 to-rose-700 border-2 border-white/80 shadow"
              />
            ))}
          </div>
        </div>

        {/* Status */}
        <div
          className={`rounded-xl px-3 py-2 text-center text-xs font-bold ${
            winner === 'player' ? 'bg-emerald-500' : winner === 'ai' ? 'bg-rose-500' : 'bg-[#1B3152]'
          }`}
        >
          {status}
        </div>

        {/* Table */}
        <div className="flex-1 min-h-[150px] rounded-2xl bg-[#0F241D] border-2 border-[#1F4A3B] p-3 flex flex-wrap items-center justify-center gap-3">
          {table.length === 0 ? (
            <span className="text-emerald-200/40 text-sm font-bold">Стол пуст</span>
          ) : (
            table.map((pair, idx) => (
              <div key={idx} className="relative flex items-center">
                <CardView card={pair.attack} trump={trump} small />
                {pair.defense && (
                  <div className="-ml-6 mt-3">
                    <CardView card={pair.defense} trump={trump} small />
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-3">
          {attacker === 'player' && table.length > 0 && !table.some((p) => p.defense === null) && (
            <button
              onClick={handleBita}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 font-black text-sm uppercase shadow-[0_3px_0_#15803D] active:translate-y-0.5"
            >
              Бита
            </button>
          )}
          {attacker === 'ai' && table.some((p) => p.defense === null) && (
            <button
              onClick={handleTake}
              className="px-6 py-2.5 rounded-xl bg-rose-500 font-black text-sm uppercase shadow-[0_3px_0_#9F1239] active:translate-y-0.5"
            >
              Взять
            </button>
          )}
        </div>

        {/* Player Hand */}
        <div className="flex flex-wrap justify-center gap-1.5 pb-1">
          {playerHand.map((card) => (
            <CardView key={card.id} card={card} trump={trump} onClick={() => handlePlayerCard(card)} />
          ))}
        </div>
      </div>
    </GameShell>
  );
}
