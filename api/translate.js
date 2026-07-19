const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const LANG_NAMES = {
  'fr-FR': 'French (use natural Belgian French phrasing where relevant)',
  'en-US': 'English (natural American English)',
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { text, sourceLang, targetLang } = req.body || {};

  if (!text || typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Missing text to translate' });
    return;
  }

  if (!LANG_NAMES[sourceLang] || !LANG_NAMES[targetLang]) {
    res.status(400).json({ error: 'Unsupported language pair' });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 300,
      system: `You are a professional interpreter helping a tourist and a Belgian local communicate face to face. Translate the given sentence from ${LANG_NAMES[sourceLang]} to ${LANG_NAMES[targetLang]}. Produce a natural, idiomatic translation, never a literal word-for-word one. Handle informal, colloquial, and Belgian French expressions correctly. Reply with ONLY the translated sentence — no quotes, no explanation, no alternatives.`,
      messages: [{ role: 'user', content: text.trim() }],
    });

    const translation = message.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim();

    res.status(200).json({ translation });
  } catch (err) {
    console.error('Translate API error:', err);
    res.status(502).json({ error: 'Translation service unavailable' });
  }
};
