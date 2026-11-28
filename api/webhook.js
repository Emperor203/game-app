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
    const text = message?.text || '';

    if (chatId && text.startsWith('/start')) {
      const firstName = message?.from?.first_name || 'Друг';
      const welcomeText =
        `👋 Привет, <b>${firstName}</b>!\n\n` +
        `Добро пожаловать в <b>Настолки и Мини-Игры</b> 🎮\n` +
        `Внутри тебя ждут 11 игр: <b>УНО, Шахматы с Эло, Русские шашки, Морской бой, Дурак, Блок Бласт, Аэрохоккей, Змеи и лестницы, Шпион, Точки и Змейка</b>.\n\n` +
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
                  style: 'primary',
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
