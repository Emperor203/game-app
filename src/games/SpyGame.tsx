import { useState, useEffect } from 'react';
import { GameShell } from '../components/GameShell';
import { sfx } from '../utils/sound';
import { Eye, EyeOff, Users, Timer, MapPin } from 'lucide-react';

const LOCATIONS = [
  'Пляж', 'Космическая станция', 'Больница', 'Банк', 'Ресторан',
  'Подводная лодка', 'Самолёт', 'Школа', 'Цирк', 'Метро',
  'Пиратский корабль', 'Киностудия', 'Полицейский участок', 'Супермаркет',
  'Зоопарк', 'Полярная станция', 'Отель', 'Казино', 'Стадион', 'Замок'
];

export function SpyGame({ onBack }: { onBack: () => void }) {
  const [playerCount, setPlayerCount] = useState(4);
  const [phase, setPhase] = useState<'setup' | 'reveal' | 'play' | 'end'>('setup');
  const [location, setLocation] = useState('');
  const [spyIndex, setSpyIndex] = useState(0);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [cardOpen, setCardOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(180);

  useEffect(() => {
    if (phase !== 'play') return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          sfx.hit();
          setPhase('end');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const startRound = () => {
    sfx.click();
    const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
    const spy = Math.floor(Math.random() * playerCount);
    setLocation(loc);
    setSpyIndex(spy);
    setCurrentPlayer(0);
    setCardOpen(false);
    setSecondsLeft(playerCount * 45);
    setPhase('reveal');
  };

  const nextPlayer = () => {
    sfx.card();
    setCardOpen(false);
    if (currentPlayer + 1 >= playerCount) {
      setPhase('play');
    } else {
      setCurrentPlayer((p) => p + 1);
    }
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <GameShell
      title="Шпион"
      accentColor="#9152E0"
      onBack={onBack}
      onRestart={() => setPhase('setup')}
      rightBadge={`${playerCount} игроков`}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-4 max-w-md mx-auto w-full">
        {phase === 'setup' && (
          <div className="w-full rounded-3xl bg-[#1B3152] border-2 border-[#2A4B7C] p-6 text-center space-y-5 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#9152E0] mx-auto flex items-center justify-center shadow-lg">
              <Users className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase">Настройка раунда</h2>
              <p className="text-xs text-slate-300 mt-1">
                Передавайте телефон по кругу, чтобы каждый узнал свою роль
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-bold text-sky-200">Количество игроков: {playerCount}</div>
              <div className="flex items-center justify-center gap-2">
                {[3, 4, 5, 6, 7, 8].map((n) => (
                  <button
                    key={n}
                    onClick={() => { sfx.click(); setPlayerCount(n); }}
                    className={`w-10 h-10 rounded-xl font-black transition ${
                      playerCount === n ? 'bg-[#9152E0] text-white scale-110 shadow' : 'bg-[#0F1E33] text-slate-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={startRound}
              className="w-full py-4 rounded-2xl bg-[#9152E0] font-black uppercase tracking-wider shadow-[0_4px_0_#5E27A6] active:translate-y-1 transition"
            >
              Раздать роли
            </button>
          </div>
        )}

        {phase === 'reveal' && (
          <div className="w-full rounded-3xl bg-[#1B3152] border-2 border-[#2A4B7C] p-6 text-center space-y-5 shadow-xl">
            <div className="text-sm font-bold uppercase tracking-widest text-purple-300">
              Игрок {currentPlayer + 1} из {playerCount}
            </div>

            <button
              onClick={() => { sfx.card(); setCardOpen(!cardOpen); }}
              className={`w-full min-h-[190px] rounded-2xl p-6 flex flex-col items-center justify-center gap-3 border-2 transition ${
                cardOpen
                  ? currentPlayer === spyIndex
                    ? 'bg-rose-600/30 border-rose-400'
                    : 'bg-emerald-600/30 border-emerald-400'
                  : 'bg-[#0F1E33] border-[#2A4B7C]'
              }`}
            >
              {!cardOpen ? (
                <>
                  <Eye className="w-12 h-12 text-purple-300" />
                  <span className="font-black text-lg uppercase">Нажми, чтобы увидеть роль</span>
                  <span className="text-xs text-slate-400">Убедись, что никто не подсматривает!</span>
                </>
              ) : currentPlayer === spyIndex ? (
                <>
                  <EyeOff className="w-12 h-12 text-rose-400" />
                  <span className="text-2xl font-black text-rose-300 uppercase">ТЫ — ШПИОН!</span>
                  <span className="text-xs text-slate-200">
                    Не выдавай себя и попытайся угадать локацию по вопросам других.
                  </span>
                </>
              ) : (
                <>
                  <MapPin className="w-12 h-12 text-emerald-400" />
                  <span className="text-xs uppercase text-emerald-200 font-bold">Локация:</span>
                  <span className="text-2xl font-black text-white uppercase">{location}</span>
                </>
              )}
            </button>

            {cardOpen && (
              <button
                onClick={nextPlayer}
                className="w-full py-3.5 rounded-2xl bg-[#28BD66] font-black uppercase shadow-[0_4px_0_#188445] active:translate-y-1 transition"
              >
                {currentPlayer + 1 >= playerCount ? 'Начать игру!' : 'Скрыть и передать дальше'}
              </button>
            )}
          </div>
        )}

        {phase === 'play' && (
          <div className="w-full rounded-3xl bg-[#1B3152] border-2 border-[#2A4B7C] p-6 text-center space-y-6 shadow-xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/20 text-purple-200 text-xs font-bold uppercase">
              Обсуждение началось
            </div>

            <div className="flex flex-col items-center gap-1">
              <Timer className="w-8 h-8 text-amber-400" />
              <div className="text-5xl font-black tracking-wider">{formatTime(secondsLeft)}</div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Задавайте друг другу вопросы о локации. Когда будете готовы проголосовать или шпион захочет угадать место — нажмите кнопку ниже.
            </p>

            <button
              onClick={() => { sfx.win(); setPhase('end'); }}
              className="w-full py-3.5 rounded-2xl bg-rose-500 font-black uppercase shadow-[0_4px_0_#9F1239] active:translate-y-1 transition"
            >
              Раскрыть шпиона и локацию
            </button>
          </div>
        )}

        {phase === 'end' && (
          <div className="w-full rounded-3xl bg-[#1B3152] border-2 border-[#2A4B7C] p-6 text-center space-y-5 shadow-xl">
            <h2 className="text-2xl font-black uppercase text-amber-300">Итоги раунда</h2>
            <div className="rounded-2xl bg-[#0F1E33] p-4 space-y-2">
              <div className="text-sm text-slate-400">Шпионом был:</div>
              <div className="text-2xl font-black text-rose-400">Игрок #{spyIndex + 1}</div>
              <div className="text-sm text-slate-400 pt-2">Загаданная локация:</div>
              <div className="text-xl font-black text-emerald-400">{location}</div>
            </div>
            <button
              onClick={startRound}
              className="w-full py-3.5 rounded-2xl bg-[#9152E0] font-black uppercase shadow-[0_4px_0_#5E27A6] active:translate-y-1 transition"
            >
              Сыграть ещё раунд
            </button>
          </div>
        )}
      </div>
    </GameShell>
  );
}
