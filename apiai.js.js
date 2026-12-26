export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY не настроен в Vercel' });
  }

  const { action, text, targetLang = 'Polish', word, context } = req.body || {};

  let prompt = '';

  if (action === 'translate') {
    prompt = `Ты — профессиональный литературный редактор аудиокниг.
Переведи следующий отрывок на язык: ${targetLang}.
Правила:
- Переводи художественно и естественно для восприятия на слух.
- Убери номера страниц, сноски и технический мусор.
- Сохраняй диалоги и кавычки.
- Верни ТОЛЬКО готовый перевод, без пояснений и вступлений.

Текст:
${text}`;
  } else if (action === 'define') {
    prompt = `Объясни слово "${word}" из предложения: "${context}".
Дай короткий перевод на русский и польский языки и 1 предложение с объяснением значения именно в этом контексте. Без лишней воды.`;
  } else if (action === 'recap') {
    prompt = `Ты — диктор аудиокниги. Сделай очень короткий пересказ (2–3 предложения, до 20 секунд речи) того, что произошло в этом отрывке, в стиле «В предыдущей части...».
Язык ответа: ${targetLang}. Верни только текст для озвучки.

Отрывок:
${text}`;
  } else {
    return res.status(400).json({ error: 'Unknown action' });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    const result = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    return res.status(200).json({ result });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
