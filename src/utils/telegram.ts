// Telegram Mini App SDK helper

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

interface TgWebApp {
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
  };
  initDataUnsafe?: {
    user?: TgUser;
  };
}

function getTg(): TgWebApp | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Telegram?: { WebApp?: TgWebApp } };
  return w.Telegram?.WebApp ?? null;
}

export function initTelegramApp() {
  const tg = getTg();
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.('#0F1E33');
    tg.setBackgroundColor?.('#13233A');
  } catch {
    // Ignore outside Telegram
  }
}

export function getTelegramUser(): TgUser | null {
  const tg = getTg();
  return tg?.initDataUnsafe?.user ?? null;
}

export function getTelegramUserName(): string | null {
  return getTelegramUser()?.first_name ?? null;
}

export function syncTelegramBackButton(show: boolean, onBack: () => void) {
  const tg = getTg();
  if (!tg?.BackButton) return;
  try {
    if (show) {
      tg.BackButton.show();
      tg.BackButton.onClick(onBack);
    } else {
      tg.BackButton.offClick(onBack);
      tg.BackButton.hide();
    }
  } catch {
    // Ignore
  }
}

export function tgHaptic(style: 'light' | 'medium' | 'heavy' = 'light') {
  try {
    getTg()?.HapticFeedback?.impactOccurred(style);
  } catch {
    // Ignore
  }
}

export function shareInTelegram() {
  const text = encodeURIComponent('Го играть в настолки и аркады! (Шахматы, Морской бой, УНО, Шашки, Блок Бласт, 3D Боулинг)');
  const url = encodeURIComponent('https://game-app-kappa-rose.vercel.app/');
  const shareUrl = `https://t.me/share/url?url=${url}&text=${text}`;
  const tg = getTg();
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
  } else if (navigator.share) {
    navigator.share({ title: 'Игры для друзей', text: 'Го играть!', url: 'https://game-app-kappa-rose.vercel.app/' }).catch(() => {});
  } else {
    window.open(shareUrl, '_blank');
  }
}

export function syncStatsToBot() {
  const user = getTelegramUser();
  if (!user?.id) return;
  try {
    fetch('https://game-app-kappa-rose.vercel.app/api/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'sync_stats',
        userId: user.id,
        name: user.first_name,
        elo: localStorage.getItem('chess_elo') || '800',
        bb: localStorage.getItem('bb_best') || '0',
        bowling: localStorage.getItem('bowling_best') || '0',
        snake: localStorage.getItem('snake_best') || '0',
      }),
    }).catch(() => {});
  } catch {
    // Ignore network errors
  }
}

export function shareStatsInTelegram(params: {
  name: string;
  elo: string;
  blockBlast: string;
  snake: string;
  bowling: string;
}) {
  const rawText =
    `🏆 Моя статистика в Настолках и Мини-Играх (${params.name}):\n` +
    `♟ Шахматы Эло: ${params.elo}\n` +
    `🧩 Блок Бласт: ${params.blockBlast}\n` +
    `🎳 3D Боулинг: ${params.bowling}\n` +
    `🐍 Змейка: ${params.snake}\n\n` +
    `Попробуй побить мой рекорд! 👇`;
  const text = encodeURIComponent(rawText);
  const url = encodeURIComponent('https://game-app-kappa-rose.vercel.app/');
  const shareUrl = `https://t.me/share/url?url=${url}&text=${text}`;
  const tg = getTg();
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
  } else if (navigator.share) {
    navigator.share({ title: 'Мои рекорды', text: rawText, url: 'https://game-app-kappa-rose.vercel.app/' }).catch(() => {});
  } else {
    window.open(shareUrl, '_blank');
  }
}
