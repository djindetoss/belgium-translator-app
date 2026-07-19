async function translateText(text, sourceLang, targetLang) {
  if (!navigator.onLine) {
    throw new Error('OFFLINE');
  }

  let response;
  try {
    response = await fetch(CONFIG.API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, sourceLang, targetLang }),
    });
  } catch (err) {
    throw new Error('NETWORK_ERROR');
  }

  if (!response.ok) {
    throw new Error('TRANSLATION_FAILED');
  }

  const data = await response.json();
  if (!data.translation) {
    throw new Error('TRANSLATION_FAILED');
  }
  return data.translation;
}
