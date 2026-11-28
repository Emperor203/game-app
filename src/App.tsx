import { useState, useEffect } from 'react';
import { Gamepad2, Send, Volume2, VolumeX, UserPlus, Wifi, User, Settings } from 'lucide-react';
import { GAMES, type GameId } from './data/games';
import { GameIcon } from './components/GameIcons';
import { FriendIdModal } from './components/FriendIdModal';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal, THEME_PRESETS, ACCENT_PRESETS, loadSettings, saveSettings, type AppSettings } from './components/SettingsModal';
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
import { Bowling3DGame } from './games/Bowling3DGame';
import { SnakeGame } from './games/SnakeGame';
import { sfx } from './utils/sound';
import {
  initTelegramApp,
  getTelegramUser,
  syncTelegramBackButton,
  syncStatsToBot,
  shareInTelegram,
  tgHaptic,
  type TgUser,
} from './utils/telegram';

export function App() {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [idModalOpen, setIdModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => {
    const s = loadSettings();
    sfx.muted = s.muted;
    return s;
  });
  const [tgUser, setTgUser] = useState<TgUser | null>(null);
  const [, setPeerTick] = useState(0);

  useEffect(() => {
    initTelegramApp();
    setTgUser(getTelegramUser());
    syncStatsToBot();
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
    const goBack = () => {
      syncStatsToBot();
      setActiveGame(null);
    };
    syncTelegramBackButton(activeGame !== null, goBack);
    return () => syncTelegramBackButton(false, goBack);
  }, [activeGame]);

  const toggleMute = () => {
    const nextMuted = !settings.muted;
    sfx.muted = nextMuted;
    const next = { ...settings, muted: nextMuted };
    saveSettings(next);
    setSettings(next);
    if (!nextMuted) sfx.click();
  };

  const activeTheme = THEME_PRESETS.find((t) => t.id === settings.themeId) ?? THEME_PRESETS[0];
  const activeAccent = ACCENT_PRESETS.find((a) => a.id === settings.accentId) ?? ACCENT_PRESETS[0];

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
      case 'bowling3d': return <Bowling3DGame onBack={back} />;
      case 'snake': return <SnakeGame onBack={back} />;
      default: return null;
    }
  };

  return (
    <div className="h-dvh w-full bg-[#09121F] flex items-center justify-center sm:p-4 overflow-hidden">
      <div
        className="w-full max-w-[430px] h-dvh sm:h-[min(844px,calc(100dvh-2rem))] sm:rounded-[38px] sm:border-[6px] sm:border-[#1E3554] shadow-2xl overflow-hidden flex flex-col relative"
        style={
          settings.customBgImage
            ? {
                backgroundImage: `linear-gradient(rgba(10,20,35,0.55), rgba(10,20,35,0.72)), url(${settings.customBgImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                background: `linear-gradient(to bottom, ${activeTheme.from}, ${activeTheme.to})`,
              }
        }
      >
        {activeGame ? (
          renderGame()
        ) : (
          <>
            {/* Header */}
            <header className="pt-3 pb-3 px-4 flex flex-col items-center relative shrink-0 gap-2">
              {/* Top Profile + Sound Row */}
              <div className="w-full flex items-center justify-between">
                <button
                  onClick={() => { sfx.click(); setProfileOpen(true); }}
                  className="flex items-center gap-2 pr-3 pl-1 py-1 rounded-full border backdrop-blur-md transition"
                  style={{
                    backgroundColor: `${activeAccent.color}22`,
                    borderColor: `${activeAccent.color}55`,
                  }}
                >
                  {tgUser?.photo_url ? (
                    <img
                      src={tgUser.photo_url}
                      alt={tgUser.first_name}
                      className="w-7 h-7 rounded-full object-cover border"
                      style={{ borderColor: activeAccent.color }}
                    />
                  ) : (
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white"
                      style={{ background: `linear-gradient(135deg, ${activeAccent.color}, ${activeAccent.dark})` }}
                    >
                      {tgUser?.first_name ? tgUser.first_name[0].toUpperCase() : <User className="w-3.5 h-3.5" />}
                    </div>
                  )}
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-black text-white max-w-[120px] truncate">
                      {tgUser?.first_name ?? 'Профиль'}
                    </div>
                    <div className="text-[9px] font-bold max-w-[120px] truncate" style={{ color: activeAccent.color }}>
                      {tgUser?.username ? `@${tgUser.username}` : `ID: ${peerSync.myId}`}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { sfx.click(); setSettingsOpen(true); }}
                    className="w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition hover:scale-105"
                    style={{
                      backgroundColor: `${activeAccent.color}22`,
                      borderColor: `${activeAccent.color}55`,
                      color: activeAccent.color,
                    }}
                    title="Настройки кастомизации"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={toggleMute}
                    className="w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition hover:scale-105"
                    style={{
                      backgroundColor: `${activeAccent.color}22`,
                      borderColor: `${activeAccent.color}55`,
                    }}
                    title={settings.muted ? 'Включить звук' : 'Выключить звук'}
                  >
                    {settings.muted ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4" style={{ color: activeAccent.color }} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-2xl border-2 border-white/40 flex items-center justify-center shadow-lg transition"
                  style={{ backgroundColor: activeAccent.color }}
                >
                  <Send className="w-4 h-4 text-white -ml-0.5" />
                </div>
                <div className="text-center leading-tight">
                  <div className="text-lg font-black tracking-wide text-white uppercase">НАСТОЛКИ И</div>
                  <div className="text-xl font-black tracking-wider text-white uppercase">МИНИ-ИГРЫ</div>
                </div>
                <div
                  className="w-9 h-9 rounded-2xl border-2 border-white/40 flex items-center justify-center shadow-lg transition"
                  style={{ backgroundColor: activeAccent.secondary }}
                >
                  <Gamepad2 className="w-4 h-4 text-white" />
                </div>
              </div>

              {peerSync.connected && (
                <button
                  onClick={() => { sfx.click(); setIdModalOpen(true); }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                >
                  <Wifi className="w-3.5 h-3.5" /> Друг: {peerSync.peerId}
                </button>
              )}
            </header>

            {/* Games Grid */}
            <main className="flex-1 overflow-y-auto no-scrollbar px-4 pb-24">
              <div className={`grid gap-3 pt-1 ${settings.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {GAMES.map((game) => (
                  <button
                    key={game.id}
                    onClick={() => {
                      sfx.click();
                      if (settings.haptics) tgHaptic('light');
                      if (peerSync.connected) {
                        peerSync.send({ type: 'GAME_SELECT', gameId: game.id });
                      }
                      setActiveGame(game.id);
                    }}
                    className={`game-card-btn rounded-[22px] p-2.5 flex flex-col items-center justify-between text-center relative overflow-hidden ${
                      settings.columns === 3 ? 'min-h-[112px]' : 'min-h-[136px]'
                    } ${
                      settings.cardStyle === 'glass'
                        ? 'backdrop-blur-md border-2 border-white/25'
                        : settings.cardStyle === 'transparent'
                        ? 'border-2 border-transparent'
                        : 'border-2 border-white/20'
                    }`}
                    style={
                      settings.cardStyle === 'glass'
                        ? {
                            backgroundColor: 'rgba(255,255,255,0.12)',
                            boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
                          }
                        : settings.cardStyle === 'transparent'
                        ? {
                            backgroundColor: 'transparent',
                            boxShadow: 'none',
                          }
                        : {
                            backgroundColor: game.bg,
                            boxShadow: `0 6px 0 ${game.shadow}`,
                          }
                    }
                  >
                    <span className={`${settings.columns === 3 ? 'text-[10px]' : 'text-[13px]'} font-black tracking-wide text-white uppercase leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]`}>
                      {game.title}
                    </span>

                    <div className={`my-1 flex items-center justify-center ${settings.columns === 3 ? 'scale-75' : ''}`}>
                      <GameIcon id={game.id} />
                    </div>

                    <span className="text-[10px] font-bold text-white/90 bg-black/25 px-2 py-0.5 rounded-full">
                      {game.players} игр.
                    </span>
                  </button>
                ))}
              </div>
            </main>

            {/* Bottom Sticky Action Bar with Frosted Glass Blur */}
            <div className="absolute bottom-0 inset-x-0 p-4 bg-[#0D1A2C]/55 backdrop-blur-xl border-t border-white/10 grid grid-cols-2 gap-2.5">
              <button
                onClick={() => {
                  sfx.click();
                  if (settings.haptics) tgHaptic('medium');
                  setIdModalOpen(true);
                }}
                className="py-3.5 px-2 rounded-2xl backdrop-blur-md text-white font-black text-xs tracking-wide uppercase border-2 border-white/20 active:translate-y-1 active:shadow-none transition flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: `${activeAccent.secondary}D9`,
                  boxShadow: `0 5px 0 ${activeAccent.secondaryDark}`,
                }}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                ПО ID ДРУГА
              </button>
              <button
                onClick={() => {
                  sfx.click();
                  if (settings.haptics) tgHaptic('medium');
                  shareInTelegram();
                }}
                className="py-3.5 px-2 rounded-2xl backdrop-blur-md text-white font-black text-xs tracking-wide uppercase border-2 border-white/20 active:translate-y-1 active:shadow-none transition flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: `${activeAccent.color}D9`,
                  boxShadow: `0 5px 0 ${activeAccent.dark}`,
                }}
              >
                <Send className="w-4 h-4 shrink-0" />
                ПРИГЛАСИТЬ
              </button>
            </div>
          </>
        )}

        <FriendIdModal open={idModalOpen} onClose={() => setIdModalOpen(false)} />
        <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} user={tgUser} />
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onChange={setSettings}
        />
      </div>
    </div>
  );
}

export default App;
