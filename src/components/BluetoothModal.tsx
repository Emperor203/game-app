import { useState, useEffect } from 'react';
import { Bluetooth, Copy, Check, X, Wifi, Users } from 'lucide-react';
import { roomSync } from '../utils/roomSync';
import { sfx } from '../utils/sound';

interface BluetoothModalProps {
  open: boolean;
  onClose: () => void;
  onRoomChange: (code: string | null) => void;
}

export function BluetoothModal({ open, onClose, onRoomChange }: BluetoothModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [createdCode, setCreatedCode] = useState<string | null>(roomSync.roomCode);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [peerConnected, setPeerConnected] = useState(roomSync.peerConnected);

  useEffect(() => {
    const unsub = roomSync.subscribe((msg) => {
      if (msg.type === 'PLAYER_JOIN' || msg.type === 'PONG') {
        setPeerConnected(true);
        sfx.score();
      }
    });
    return unsub;
  }, []);

  if (!open) return null;

  const handleCreate = () => {
    sfx.click();
    const code = roomSync.createRoom();
    setCreatedCode(code);
    setPeerConnected(false);
    onRoomChange(code);
  };

  const handleJoin = () => {
    if (joinCode.trim().length < 4) return;
    sfx.click();
    roomSync.connectToRoom(joinCode.trim(), false);
    setCreatedCode(joinCode.trim());
    onRoomChange(joinCode.trim());
  };

  const handleDisconnect = () => {
    sfx.click();
    roomSync.disconnect();
    setCreatedCode(null);
    setPeerConnected(false);
    onRoomChange(null);
  };

  const copyCode = () => {
    if (!createdCode) return;
    navigator.clipboard?.writeText(createdCode);
    setCopied(true);
    sfx.click();
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#162944] border-2 border-[#27466E] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#2288E8] flex items-center justify-center">
              <Bluetooth className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-wide uppercase">Bluetooth / Комната</h2>
              <p className="text-xs text-sky-300/80">Локальная игра без интернета</p>
            </div>
          </div>
          <button
            onClick={() => { sfx.click(); onClose(); }}
            className="w-9 h-9 rounded-full bg-[#1E3658] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdCode ? (
          <div className="rounded-2xl bg-[#0F1E33] border border-[#244066] p-4 text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
              <Wifi className="w-3.5 h-3.5" />
              {roomSync.isHost ? 'Вы хост комнаты' : 'Подключено к комнате'}
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="text-4xl font-black tracking-[0.25em] text-white">{createdCode}</span>
              <button
                onClick={copyCode}
                className="p-2 rounded-xl bg-[#1E3658] hover:bg-[#27466E] text-sky-300"
                title="Скопировать код"
              >
                {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-sm">
              <Users className="w-4 h-4 text-sky-400" />
              {peerConnected ? (
                <span className="text-emerald-400 font-semibold">Друг подключён! Выбирайте игру</span>
              ) : (
                <span className="text-slate-300">
                  Ожидание друга... (для теста в браузере открой 2-ю вкладку и введи код)
                </span>
              )}
            </div>

            <button
              onClick={handleDisconnect}
              className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-sm transition"
            >
              Отключиться
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0F1E33] mb-4">
              <button
                onClick={() => { sfx.click(); setTab('create'); }}
                className={`py-2 rounded-lg text-sm font-bold transition ${
                  tab === 'create' ? 'bg-[#2288E8] text-white shadow' : 'text-slate-400'
                }`}
              >
                Создать комнату
              </button>
              <button
                onClick={() => { sfx.click(); setTab('join'); }}
                className={`py-2 rounded-lg text-sm font-bold transition ${
                  tab === 'join' ? 'bg-[#2288E8] text-white shadow' : 'text-slate-400'
                }`}
              >
                Подключиться
              </button>
            </div>

            {tab === 'create' ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#0F1E33] p-4 text-sm text-slate-300 leading-relaxed">
                  Создайте комнату по 4-значному коду. На Android APK работает напрямую через Bluetooth / Wi-Fi Direct, а в браузере — между вкладками.
                </div>
                <button
                  onClick={handleCreate}
                  className="w-full py-3.5 rounded-2xl bg-[#1F8B96] hover:bg-[#239BA7] font-extrabold text-white tracking-wide uppercase shadow-[0_4px_0_#11555C] active:translate-y-1 active:shadow-none transition"
                >
                  Создать код комнаты
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Введите 4 цифры (напр. 4821)"
                  className="w-full text-center text-2xl font-black tracking-[0.3em] py-3.5 rounded-2xl bg-[#0F1E33] border-2 border-[#27466E] text-white placeholder:text-sm placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  onClick={handleJoin}
                  disabled={joinCode.length < 4}
                  className="w-full py-3.5 rounded-2xl bg-[#28BD66] disabled:opacity-40 font-extrabold text-white tracking-wide uppercase shadow-[0_4px_0_#188445] active:translate-y-1 active:shadow-none transition"
                >
                  Подключиться
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
