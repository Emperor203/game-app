import { useState, useEffect } from 'react';
import { Gamepad2, Send, Volume2, VolumeX, UserPlus, Wifi } from 'lucide-react';
import { GAMES, type GameId } from './data/games';
import { GameIcon } from './components/GameIcons';
import { FriendIdModal } from './components/FriendIdModal';
import { peerSync } from './utils/peerSync';
import { BattleshipGame } from './games/BattleshipGame';
import { DurakGame } from './games/DurakGame';
import { SpyGame } from './games/SpyGame';
import { DotsGame } from './games/DotsGame';
import { CheckersGame } from './games/CheckersGame';
import { UnoGame } from './games/UnoGame';
import { ChessGame } from './games/ChessGame';
import { SnakesAndLaddersGame } from './games/SnakesAndLaddersGame';
import { AirHockeyGame } from './games/AirHockeyGame';
import { BlockBlastGame } from './games/BlockBlastGame';
import { SnakeGame } from './games/SnakeGame';
import { sfx } from './utils/sound';
import {
  initTelegramApp,
  getTelegramUserName,
  syncTelegramBackButton,
  shareInTelegram,
  tgHaptic,
} from './utils/telegram';

export function App() {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [idModalOpen, setIdModalOpen] = useState(false);
  const [muted, setMuted] = useState(sfx.muted);
  const [tgName, setTgName] = useState<string | null>(null);
  const [, setPeerTick] = useState(0);

  useEffect(() => {
    initTelegramApp();
    setTgName(getTelegramUserName());
    peerSync.initPeer();
    const unsubState = peerSync.subscribeState(() => setPeerTick((t) => t + 1));
    const unsubMsg = peerSync.subscribeMessages((msg) => {
      if (msg.type === 'GAME_SELECT' && msg.gameId) {
        setIdModalOpen(false);
        setActiveGame(msg.gameId as GameId);
      }
    });
    return () => {
      unsubState();
      unsubMsg();
    };
  }, []);

  useEffect(() => {
    const goBack = () => setActiveGame(null);
    syncTelegramBackButton(activeGame !== null, goBack);
    return () => syncTelegramBackButton(false, goBack);
  }, [activeGame]);

  const toggleMute = () => {
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
    if (!sfx.muted) sfx.click();
  };

  const renderGame = () => {
    const back = () => setActiveGame(null);
    switch (activeGame) {
      case 'battleship': return <BattleshipGame onBack={back} />;
      case 'durak': return <DurakGame onBack={back} />;
      case 'spy': return <SpyGame onBack={back} />;
      case 'dots': return <DotsGame onBack={back} />;
      case 'checkers': return <CheckersGame onBack={back} />;
      case 'uno': return <UnoGame onBack={back} />;
      case 'chess': return <ChessGame onBack={back} />;
      case 'snakesladders': return <SnakesAndLaddersGame onBack={back} />;
      case 'airhockey': return <AirHockeyGame onBack={back} />;
      case 'blockblast': return <BlockBlastGame onBack={back} />;
      case 'snake': return <SnakeGame onBack={back} />;
      default: return null;
    }
  };

  return (
    <div className="h-dvh w-full bg-[#09121F] flex items-center justify-center sm:p-4 overflow-hidden">
      <div className="w-full max-w-[430px] h-dvh sm:h-[min(844px,calc(100dvh-2rem))] sm:rounded-[38px] sm:border-[6px] sm:border-[#1E3554] bg-gradient-to-b from-[#172B47] to-[#112036] shadow-2xl overflow-hidden flex flex-col relative">
        {activeGame ? (
          renderGame()
        ) : (
          <>
            {/* Header */}
            <header className="pt-5 pb-3 px-4 flex flex-col items-center relative shrink-0">
              <button
                onClick={toggleMute}
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-[#1D3557] flex items-center justify-center text-slate-300 hover:text-white"
                title={muted ? 'Включить звук' : 'Выключить звук'}
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>

              <div className="flex items-center justify-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#229ED9] border-2 border-sky-300/60 flex items-center justify-center shadow-lg">
                  <Send className="w-5 h-5 text-white -ml-0.5" />
                </div>
                <div className="text-center leading-tight">
                  <div className="text-xl font-black tracking-wide text-white uppercase">НАСТОЛКИ И</div>
                  <div className="text-2xl font-black tracking-wider text-white uppercase">МИНИ-ИГРЫ</div>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-[#2288E8] border-2 border-sky-300/60 flex items-center justify-center shadow-lg">
                  <Gamepad2 className="w-5 h-5 text-white" />
                </div>
              </div>

              <p className="text-sm font-semibold text-sky-200/80 mt-1">
                {tgName ? `Привет, ${tgName}! Выбирай игру` : 'Играй с другом или против бота!'}
              </p>

              <button
                onClick={() => { sfx.click(); setIdModalOpen(true); }}
                className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition ${
                  peerSync.connected
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : 'bg-[#1D3557] border-sky-400/30 text-sky-200 hover:bg-[#24436E]'
                }`}
              >
                {peerSync.connected ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" /> Друг: {peerSync.peerId}
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" /> Ваш ID: {peerSync.myId}
                  </>
                )}
              </button>
            </header>

            {/* Games Grid */}
            <main className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24">
              <div className="grid grid-cols-2 gap-3.5 pt-1">
                {GAMES.map((game) => (
                  <button
                    key={game.id}
                    onClick={() => {
                      sfx.click();
                      tgHaptic('light');
                      if (peerSync.connected) {
                        peerSync.send({ type: 'GAME_SELECT', gameId: game.id });
                      }
                      setActiveGame(game.id);
                    }}
                    className="game-card-btn rounded-[22px] p-3 flex flex-col items-center justify-between min-h-[136px] text-center border-2 border-white/15 relative overflow-hidden"
                    style={{
                      backgroundColor: game.bg,
                      boxShadow: `0 6px 0 ${game.shadow}`,
                    }}
                  >
                    <span className="text-[13px] font-black tracking-wide text-white uppercase leading-tight drop-shadow-sm">
                      {game.title}
                    </span>

                    <div className="my-1 flex items-center justify-center">
                      <GameIcon id={game.id} />
                    </div>

                    <span className="text-[10px] font-bold text-white/85 bg-black/15 px-2 py-0.5 rounded-full">
                      {game.players} игр.
                    </span>
                  </button>
                ))}
              </div>
            </main>

            {/* Bottom Sticky Action Bar */}
            <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-[#0D1A2C] via-[#0D1A2C]/95 to-transparent grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  sfx.click();
                  tgHaptic('medium');
                  setIdModalOpen(true);
                }}
                className="py-3.5 px-2 rounded-2xl bg-[#1C7680] hover:bg-[#218994] text-white font-black text-xs tracking-wide uppercase border-2 border-white/15 shadow-[0_5px_0_#104A50] active:translate-y-1 active:shadow-none transition flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                ПО ID ДРУГА
              </button>
              <button
                onClick={() => {
                  sfx.click();
                  tgHaptic('medium');
                  shareInTelegram();
                }}
                className="py-3.5 px-2 rounded-2xl bg-[#229ED9] hover:bg-[#29ADEB] text-white font-black text-xs tracking-wide uppercase border-2 border-white/15 shadow-[0_5px_0_#136B94] active:translate-y-1 active:shadow-none transition flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4 shrink-0" />
                ПРИГЛАСИТЬ
              </button>
            </div>
          </>
        )}

        <FriendIdModal open={idModalOpen} onClose={() => setIdModalOpen(false)} />
      </div>
    </div>
  );
}

export default App;
