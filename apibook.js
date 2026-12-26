const ALLOWED_HOSTS = ['www.gutenberg.org', 'gutenberg.org', 'wolnelektury.pl'];

export default async function handler(req, res) {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Missing url parameter' });

  try {
    const parsed = new URL(url);
    if (!ALLOWED_HOSTS.some((h) => parsed.hostname.endsWith(h))) {
      return res.status(403).json({ error: 'Host not allowed' });
    }

    const response = await fetch(url, {
      headers: { 'User-Agent': 'LektorAI/1.0' }
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch book' });
    }

    let text = await response.text();

    // Очищаем стандартную шапку и подвал Project Gutenberg
    const startMatch = text.match(/\*\*\* START OF (THE|THIS) PROJECT GUTENBERG EBOOK[\s\S]*?\*\*\*/i);
    if (startMatch) {
      text = text.slice(startMatch.index + startMatch[0].length);
    }
    const endMatch = text.match(/\*\*\* END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
    if (endMatch) {
      text = text.slice(0, endMatch.index);
    }

    return res.status(200).json({ text: text.trim() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
