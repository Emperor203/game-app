import { useState } from 'react';
import { X, Copy, Check, Trophy, User, Send } from 'lucide-react';
import { shareStatsInTelegram, type TgUser } from '../utils/telegram';
import { peerSync } from '../utils/peerSync';
import { sfx } from '../utils/sound';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: TgUser | null;
}

export function ProfileModal({ open, onClose, user }: ProfileModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const displayName = user
    ? [user.first_name, user.last_name].filter(Boolean).join(' ')
    : 'Игрок';
  const username = user?.username ? `@${user.username}` : 'Браузер (тест)';
  const chessElo = localStorage.getItem('chess_elo') || '800';
  const bbBest = localStorage.getItem('bb_best') || '0';
  const snakeBest = localStorage.getItem('snake_best') || '0';
  const bowlingBest = localStorage.getItem('bowling_best') || '0';

  const copyId = () => {
    navigator.clipboard?.writeText(peerSync.myId);
    setCopied(true);
    sfx.click();
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3">
      <div className="w-full max-w-md rounded-3xl bg-[#162944] border-2 border-[#27466E] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black uppercase tracking-wide">Профиль игрока</h2>
          <button
            onClick={() => { sfx.click(); onClose(); }}
            className="w-9 h-9 rounded-full bg-[#1E3658] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Avatar + Name + @username */}
        <div className="flex items-center gap-3.5 bg-[#0F1E33] border border-[#244066] rounded-2xl p-3.5">
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={displayName}
              className="w-15 h-15 rounded-full object-cover border-2 border-sky-400 shadow-lg shrink-0"
            />
          ) : (
            <div className="w-15 h-15 rounded-full bg-gradient-to-br from-[#229ED9] to-[#3B5BDB] border-2 border-sky-300 flex items-center justify-center text-2xl font-black text-white shadow-lg shrink-0">
              {user?.first_name ? user.first_name[0].toUpperCase() : <User className="w-7 h-7" />}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="text-lg font-black text-white truncate">{displayName}</div>
            <div className="text-xs font-bold text-sky-400 truncate">{username}</div>
          </div>
        </div>

        {/* Player ID */}
        <div className="rounded-2xl bg-[#0F1E33] border border-[#244066] p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Ваш ID для игры с другом</div>
            <div className="text-xl font-black tracking-wider text-sky-300">{peerSync.myId}</div>
          </div>
          <button
            onClick={copyId}
            className="px-3 py-2 rounded-xl bg-[#1E3658] hover:bg-[#27466E] text-sky-200 text-xs font-bold flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Готово' : 'Копировать'}
          </button>
        </div>

        {/* Stats */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase text-slate-300 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-400" /> Ваши рекорды
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl bg-[#0F1E33] p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-400 font-bold">Шахматы Эло</div>
              <div className="text-lg font-black text-amber-300">{chessElo}</div>
            </div>
            <div className="rounded-2xl bg-[#0F1E33] p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-400 font-bold">Блок Бласт</div>
              <div className="text-lg font-black text-pink-300">{bbBest}</div>
            </div>
            <div className="rounded-2xl bg-[#0F1E33] p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-400 font-bold">3D Боулинг</div>
              <div className="text-lg font-black text-sky-300">{bowlingBest}</div>
            </div>
            <div className="rounded-2xl bg-[#0F1E33] p-2.5 border border-white/10">
              <div className="text-[10px] text-slate-400 font-bold">Змейка</div>
              <div className="text-lg font-black text-lime-300">{snakeBest}</div>
            </div>
          </div>

          <button
            onClick={() => {
              sfx.click();
              shareStatsInTelegram({
                name: displayName,
                elo: chessElo,
                blockBlast: bbBest,
                snake: snakeBest,
                bowling: bowlingBest,
              });
            }}
            className="w-full py-3 rounded-2xl bg-[#229ED9] hover:bg-[#29ADEB] text-white font-black text-xs uppercase tracking-wider shadow-[0_4px_0_#136B94] active:translate-y-1 active:shadow-none transition flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            Отправить статистику в чат
          </button>
        </div>
      </div>
    </div>
  );
}
