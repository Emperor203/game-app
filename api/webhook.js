// In-memory cache on warm serverless instances for quick /stats and @inline_query
const userStatsCache = globalThis.__tmaUserStats || (globalThis.__tmaUserStats = new Map());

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

    // 1. Sync stats from Mini App
    if (update?.action === 'sync_stats' && update?.userId) {
      userStatsCache.set(String(update.userId), {
        name: update.name || 'Игрок',
        elo: update.elo || '800',
        bb: update.bb || '0',
        bowling: update.bowling || '0',
        snake: update.snake || '0',
      });
      return res.status(200).json({ ok: true });
    }

    // 2. Inline Query (@bot_username in any chat -> shows clickable suggestions!)
    if (update?.inline_query) {
      const iq = update.inline_query;
      const uid = String(iq.from?.id || '');
      const firstName = iq.from?.first_name || 'Игрок';
      const st = userStatsCache.get(uid) || {
        name: firstName,
        elo: '800',
        bb: '0',
        bowling: '0',
        snake: '0',
      };

      const statsMessage =
        `🏆 <b>Статистика игрока ${st.name}</b>\n\n` +
        `♟ Шахматы Эло: <b>${st.elo}</b>\n` +
        `🧩 Блок Бласт: <b>${st.bb}</b>\n` +
        `🎳 Боулинг: <b>${st.bowling}</b>\n` +
        `🐍 Змейка: <b>${st.snake}</b>\n\n` +
        `Попробуй побить мой рекорд! 👇`;

      const inviteMessage =
        `🎮 <b>Настолки и Мини-Игры</b>\n` +
        `Го играть вместе: Шахматы с Эло, УНО, Морской бой, Шашки, Блок Бласт, Боулинг, Аэрохоккей и др.! 👇`;

      await fetch(`https://api.telegram.org/bot${token}/answerInlineQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inline_query_id: iq.id,
          cache_time: 5,
          is_personal: true,
          results: [
            {
              type: 'article',
              id: 'my_stats',
              title: `🏆 Отправить мои рекорды (Эло: ${st.elo})`,
              description: `Блок Бласт: ${st.bb} • Боулинг: ${st.bowling} • Змейка: ${st.snake}`,
              input_message_content: {
                message_text: statsMessage,
                parse_mode: 'HTML',
              },
              reply_markup: {
                inline_keyboard: [
                  [{ text: '🎮 Побить рекорд!', url: 'https://t.me/share/url?url=https://game-app-kappa-rose.vercel.app/' }],
                ],
              },
            },
            {
              type: 'article',
              id: 'invite_game',
              title: '🎮 Пригласить друга в Настолки и Мини-Игры',
              description: 'Шахматы, УНО, Морской бой, Шашки, Боулинг...',
              input_message_content: {
                message_text: inviteMessage,
                parse_mode: 'HTML',
              },
              reply_markup: {
                inline_keyboard: [
                  [{ text: '🎮 Открыть игры', url: 'https://game-app-kappa-rose.vercel.app/' }],
                ],
              },
            },
          ],
        }),
      });

      return res.status(200).json({ ok: true });
    }

    // 3. Regular Chat Messages (/start, /stats)
    const message = update?.message;
    const chatId = message?.chat?.id;
    const text = (message?.text || '').trim();
    const firstName = message?.from?.first_name || 'Друг';
    const userId = String(message?.from?.id || '');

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
      const st = userStatsCache.get(userId) || {
        name: firstName,
        elo: '800',
        bb: '0',
        bowling: '0',
        snake: '0',
      };

      const statsMsg =
        `🏆 <b>Статистика игрока ${st.name}</b>\n` +
        `🆔 Игровой ID: <code>${userId || '—'}</code>\n\n` +
        `♟ Шахматы Эло: <b>${st.elo}</b>\n` +
        `🧩 Блок Бласт: <b>${st.bb}</b>\n` +
        `🎳 Боулинг: <b>${st.bowling}</b>\n` +
        `🐍 Змейка: <b>${st.snake}</b>`;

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
                  text: '📊 Открыть профиль',
                  web_app: { url: 'https://game-app-kappa-rose.vercel.app/' },
                },
              ],
              [
                {
                  text: '📤 Отправить статистику в другой чат',
                  switch_inline_query: 'рекорды',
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
