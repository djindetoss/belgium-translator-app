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

  const synthesizer = new SpeechSynthesizer();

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

  async function runTranslation(text) {
    if (!text || !text.trim()) return;
    sourceText.textContent = text;
    translationText.textContent = '…';
    listenBtn.classList.add('hidden');
    state.lastTranslation = '';

    const { source, target } = langsForMode(state.mode);
    try {
      const translation = await translateText(text.trim(), source, target);
      translationText.textContent = translation;
      state.lastTranslation = translation;
      state.lastTargetLang = target;
      listenBtn.classList.remove('hidden');

      if (state.mode === 'en-fr' && autoPlayToggle.checked) {
        synthesizer.speak(translation, target);
      }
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

  window.addEventListener('offline', () => showError('No internet connection — please try again.'));

  updateModeUI();
  updateMicUI();
})();
