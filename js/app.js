(function () {
  const state = {
    mode: 'fr-en', // 'fr-en' or 'en-fr'
    isListening: false,
    lastTranslation: '',
    lastTargetLang: '',
  };

  const modeToggleBtn = document.getElementById('modeToggle');
  const micBtn = document.getElementById('micBtn');
  const textInput = document.getElementById('textInput');
  const translateBtn = document.getElementById('translateBtn');
  const sourceText = document.getElementById('sourceText');
  const translationText = document.getElementById('translationText');
  const listeningIndicator = document.getElementById('listeningIndicator');
  const errorBanner = document.getElementById('errorBanner');
  const listenBtn = document.getElementById('listenBtn');
  const autoPlayLabel = document.getElementById('autoPlayLabel');
  const autoPlayToggle = document.getElementById('autoPlayToggle');
  const quotaBanner = document.getElementById('quotaBanner');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const quickPhrasesList = document.getElementById('quickPhrasesList');

  const synthesizer = new SpeechSynthesizer();

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function renderHistory() {
    const items = HistoryManager.getAll();
    historyList.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'No translations yet.';
      historyList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';
      meta.textContent = `${item.mode === 'fr-en' ? '🇫🇷 → 🇬🇧' : '🇬🇧 → 🇫🇷'} · ${formatTime(item.timestamp)}`;

      const source = document.createElement('div');
      source.className = 'history-source';
      source.textContent = item.source;

      const translation = document.createElement('div');
      translation.className = 'history-translation';
      translation.textContent = item.translation;

      li.appendChild(meta);
      li.appendChild(source);
      li.appendChild(translation);

      if (navigator.share) {
        const shareBtn = document.createElement('button');
        shareBtn.className = 'history-share-btn';
        shareBtn.type = 'button';
        shareBtn.textContent = '📤 Share';
        shareBtn.addEventListener('click', () => {
          navigator.share({ text: `${item.source} → ${item.translation}` }).catch(() => {});
        });
        li.appendChild(shareBtn);
      }

      historyList.appendChild(li);
    });
  }

  function updateQuotaBanner() {
    if (QuotaManager.isAtLimit()) {
      quotaBanner.textContent = `Daily translation limit reached (${QuotaManager.getLimit()}/day). Please try again tomorrow.`;
      quotaBanner.className = 'quota-banner quota-blocked';
    } else if (QuotaManager.isNearLimit()) {
      quotaBanner.textContent = `${QuotaManager.getCount()} / ${QuotaManager.getLimit()} translations used today.`;
      quotaBanner.className = 'quota-banner quota-warning';
    } else {
      quotaBanner.classList.add('hidden');
      return;
    }
    quotaBanner.classList.remove('hidden');
  }

  function langsForMode(mode) {
    return mode === 'fr-en'
      ? { source: CONFIG.LANG_FR, target: CONFIG.LANG_EN }
      : { source: CONFIG.LANG_EN, target: CONFIG.LANG_FR };
  }

  function showError(message) {
    errorBanner.textContent = message;
    errorBanner.classList.remove('hidden');
    clearTimeout(showError._timer);
    showError._timer = setTimeout(() => errorBanner.classList.add('hidden'), 5000);
  }

  function displayResult(source, translation, targetLang) {
    sourceText.textContent = source;
    translationText.textContent = translation;
    state.lastTranslation = translation;
    state.lastTargetLang = targetLang;
    listenBtn.classList.remove('hidden');

    HistoryManager.add({ mode: state.mode, source, translation });
    renderHistory();

    if (state.mode === 'en-fr' && autoPlayToggle.checked) {
      synthesizer.speak(translation, targetLang);
    }
  }

  function useQuickPhrase(phrase) {
    const { target } = langsForMode(state.mode);
    const source = state.mode === 'fr-en' ? phrase.fr : phrase.en;
    const translation = state.mode === 'fr-en' ? phrase.en : phrase.fr;
    displayResult(source, translation, target);
  }

  function renderQuickPhrases() {
    quickPhrasesList.innerHTML = '';
    QUICK_PHRASES.forEach((phrase) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'quick-phrase-chip';
      chip.textContent = state.mode === 'fr-en' ? phrase.fr : phrase.en;
      chip.addEventListener('click', () => useQuickPhrase(phrase));
      quickPhrasesList.appendChild(chip);
    });
  }

  async function runTranslation(text) {
    if (!text || !text.trim()) return;

    if (QuotaManager.isAtLimit()) {
      updateQuotaBanner();
      return;
    }

    sourceText.textContent = text;
    translationText.textContent = '…';
    listenBtn.classList.add('hidden');
    state.lastTranslation = '';

    const { source, target } = langsForMode(state.mode);
    try {
      const translation = await translateText(text.trim(), source, target);
      QuotaManager.increment();
      updateQuotaBanner();
      displayResult(text.trim(), translation, target);
    } catch (err) {
      if (err.message === 'OFFLINE' || err.message === 'NETWORK_ERROR') {
        showError('No internet connection — please try again.');
      } else {
        showError('Translation failed — please try again.');
      }
      translationText.textContent = '—';
    }
  }

  const recognizer = new SpeechRecognizer({
    lang: langsForMode(state.mode).source,
    onResult: ({ finalTranscript, interimTranscript }) => {
      sourceText.textContent = (finalTranscript + interimTranscript).trim() || '—';
      if (finalTranscript.trim()) {
        runTranslation(finalTranscript.trim());
      }
    },
    onError: (error) => {
      if (error === 'not-supported') {
        showError('Voice recognition is not supported in this browser. Please type instead.');
      } else if (error === 'not-allowed' || error === 'service-not-allowed') {
        showError('Microphone permission denied. Please enable it in Safari settings.');
      } else {
        showError('Voice recognition error — please try again or type instead.');
      }
      state.isListening = false;
      updateMicUI();
    },
    onStateChange: (listening) => {
      state.isListening = listening;
      updateMicUI();
    },
  });

  function updateMicUI() {
    micBtn.textContent = state.isListening ? '⏹ Stop' : '🎤 Start';
    micBtn.classList.toggle('listening', state.isListening);
    listeningIndicator.classList.toggle('hidden', !state.isListening);
  }

  function updateModeUI() {
    modeToggleBtn.textContent = state.mode === 'fr-en' ? '🇫🇷 → 🇬🇧' : '🇬🇧 → 🇫🇷';
    document.body.classList.toggle('mode-en-fr', state.mode === 'en-fr');
    const { source } = langsForMode(state.mode);
    recognizer.setLang(source);
    sourceText.textContent = '—';
    translationText.textContent = '—';
    listenBtn.classList.add('hidden');
    state.lastTranslation = '';
    autoPlayLabel.classList.toggle('hidden', state.mode !== 'en-fr');
    renderQuickPhrases();
  }

  modeToggleBtn.addEventListener('click', () => {
    if (state.isListening) recognizer.stop();
    synthesizer.stop();
    state.mode = state.mode === 'fr-en' ? 'en-fr' : 'fr-en';
    updateModeUI();
  });

  listenBtn.addEventListener('click', () => {
    if (state.lastTranslation) {
      synthesizer.speak(state.lastTranslation, state.lastTargetLang);
    }
  });

  micBtn.addEventListener('click', () => {
    if (state.isListening) {
      recognizer.stop();
    } else {
      recognizer.start();
    }
  });

  translateBtn.addEventListener('click', () => {
    const text = textInput.value;
    if (text.trim()) {
      runTranslation(text.trim());
      textInput.value = '';
    }
  });

  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      translateBtn.click();
    }
  });

  clearHistoryBtn.addEventListener('click', () => {
    HistoryManager.clear();
    renderHistory();
  });

  window.addEventListener('offline', () => showError('No internet connection — please try again.'));

  updateModeUI();
  updateMicUI();
  updateQuotaBanner();
  renderHistory();
})();
