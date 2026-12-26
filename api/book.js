const ALLOWED_HOSTS = ['gutenberg.org', 'wolnelektury.pl'];

export default async function handler(req, res) {
  const { url, gutenbergSearch } = req.query;

  // 1. Серверный поиск по Project Gutenberg (без проблем с CORS)
  if (gutenbergSearch) {
    try {
      const apiUrl = `https://gutendex.com/books/?search=${encodeURIComponent(gutenbergSearch)}`;
      const response = await fetch(apiUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'LektorAI/2.0' }
      });
      if (!response.ok) {
        return res.status(response.status).json({ error: `Gutendex error (${response.status})` });
      }
      const data = await response.json();
      return res.status(200).json(data);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // 2. Скачивание текста книги
  if (!url) return res.status(400).json({ error: 'Missing url parameter' });

  try {
    const parsed = new URL(url);
    if (!ALLOWED_HOSTS.some((h) => parsed.hostname === h || parsed.hostname.endsWith('.' + h))) {
      return res.status(403).json({ error: 'Host not allowed' });
    }

    const response = await fetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'LektorAI/2.0' }
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: `Не удалось скачать книгу (${response.status})` });
    }

    let text = await response.text();

    // Очистка шапки и подвала Project Gutenberg
    const startMatch = text.match(/\*\*\* START OF (THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i);
    if (startMatch) {
      text = text.slice(startMatch.index + startMatch[0].length);
    }
    const endMatch = text.match(/\*\*\* END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
    if (endMatch) {
      text = text.slice(0, endMatch.index);
    }

    // Очистка подвала Wolne Lektury
    const wlFooter = text.indexOf('\n-----\nTa lektura');
    if (wlFooter !== -1) {
      text = text.slice(0, wlFooter);
    }

    return res.status(200).json({ text: text.trim() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
