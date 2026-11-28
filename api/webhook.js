export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ ok: true, message: 'Telegram bot webhook is active' });
  }

  const token = process.env.BOT_TOKEN;
  if (!token) {
    return res.status(500).json({ ok: false, error: 'BOT_TOKEN env var is missing' });
  }

  try {
    const update = req.body;
    const message = update?.message;
    const chatId = message?.chat?.id;
    const text = (message?.text || '').trim();
    const firstName = message?.from?.first_name || 'Друг';
    const userId = message?.from?.id;

    if (chatId && text.startsWith('/start')) {
      const welcomeText =
        `👋 Привет, <b>${firstName}</b>!\n\n` +
        `Добро пожаловать в <b>Настолки и Мини-Игры</b> 🎮\n` +
        `Внутри тебя ждут 12 игр: <b>Шахматы с Эло, Морской бой, УНО, Шашки, Блок Бласт, Боулинг, Аэрохоккей, Змеи и лестницы, Дурак, Точки, Шпион и Змейка</b>.\n\n` +
        `Нажми кнопку ниже, чтобы начать 👇`;

      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: welcomeText,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '🎮 Открыть игры',
                  web_app: { url: 'https://game-app-kappa-rose.vercel.app/' },
                },
              ],
            ],
          },
        }),
      });
    } else if (chatId && (text.startsWith('/stats') || text.startsWith('/stat') || text.startsWith('/стата'))) {
      const statsMsg =
        `🏆 <b>Статистика игрока ${firstName}</b>\n` +
        `🆔 Игровой ID: <code>${userId || '—'}</code>\n\n` +
        `Чтобы посмотреть свои точные рекорды (Эло в Шахматах, Блок Бласт, Боулинг, Змейка) и отправить их в любой чат — открой профиль в приложении 👇`;

      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: statsMsg,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '📊 Открыть профиль и статистику',
                  web_app: { url: 'https://game-app-kappa-rose.vercel.app/' },
                },
              ],
              [
                {
                  text: '📤 Поделиться игрой в чат',
                  switch_inline_query: 'Го играть в Шахматы, УНО, Морской бой и Боулинг! 🎮',
                },
              ],
            ],
          },
        }),
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(200).json({ ok: true });
  }
}
