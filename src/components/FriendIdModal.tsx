import { useState, useEffect } from 'react';
import { Copy, Check, X, Users, Wifi, UserPlus } from 'lucide-react';
import { peerSync } from '../utils/peerSync';
import { sfx } from '../utils/sound';

export function FriendIdModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [friendId, setFriendId] = useState('');
  const [copied, setCopied] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    peerSync.initPeer();
    return peerSync.subscribeState(() => setTick((t) => t + 1));
  }, []);

  if (!open) return null;

  const copyMyId = () => {
    navigator.clipboard?.writeText(peerSync.myId);
    setCopied(true);
    sfx.click();
    setTimeout(() => setCopied(false), 1500);
  };

  const handleConnect = () => {
    if (!friendId.trim()) return;
    sfx.click();
    peerSync.connectToFriend(friendId.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#162944] border-2 border-[#27466E] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#229ED9] flex items-center justify-center">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-wide uppercase">Играть по ID друга</h2>
              <p className="text-xs text-sky-300/80">Онлайн-дуэль P2P без сервера</p>
            </div>
          </div>
          <button
            onClick={() => { sfx.click(); onClose(); }}
            className="w-9 h-9 rounded-full bg-[#1E3658] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* My ID Card */}
        <div className="rounded-2xl bg-[#0F1E33] border border-[#244066] p-3.5 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400">Ваш игровой ID</div>
            <div className="text-2xl font-black tracking-wider text-sky-300">{peerSync.myId}</div>
          </div>
          <button
            onClick={copyMyId}
            className="px-3 py-2 rounded-xl bg-[#1E3658] hover:bg-[#27466E] text-sky-200 text-xs font-bold flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Скопировано' : 'Копировать'}
          </button>
        </div>

        {peerSync.connected ? (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4 text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-emerald-300 font-black text-sm">
              <Wifi className="w-4 h-4" />
              Подключено к другу: {peerSync.peerId}
            </div>
            <div className="text-xs text-slate-200">
              {peerSync.isHost
                ? 'Вы — Игрок 1 (Белые/Первый). Выбирайте игру!'
                : 'Вы — Игрок 2 (Чёрные/Второй). Выбирайте игру!'}
            </div>
            <button
              onClick={() => { sfx.click(); peerSync.disconnect(); }}
              className="w-full py-2.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 text-rose-300 font-bold text-xs"
            >
              Отключиться
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Введите ID друга:
              </label>
              <input
                type="text"
                value={friendId}
                onChange={(e) => setFriendId(e.target.value.replace(/\s/g, ''))}
                placeholder="Например: 482910"
                className="w-full text-center text-xl font-black tracking-widest py-3 rounded-2xl bg-[#0F1E33] border-2 border-[#27466E] text-white placeholder:text-sm placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Users className="w-3.5 h-3.5" />
              <span>Статус: {peerSync.statusText}</span>
            </div>

            <button
              onClick={handleConnect}
              disabled={!friendId.trim()}
              className="w-full py-3.5 rounded-2xl bg-[#229ED9] disabled:opacity-45 font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#136B94] active:translate-y-1 active:shadow-none transition"
            >
              Подключиться к другу
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
