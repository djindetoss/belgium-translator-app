class SpeechRecognizer {
  constructor({ lang, onResult, onError, onStateChange }) {
    this.lang = lang;
    this.onResult = onResult;
    this.onError = onError;
    this.onStateChange = onStateChange;
    this.recognition = null;
    this.shouldBeListening = false;
    this.isSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  _createRecognition() {
    const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionImpl();
    recognition.lang = this.lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      this.onResult({ finalTranscript, interimTranscript });
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return;
      }
      this.onError(event.error);
    };

    recognition.onend = () => {
      if (this.shouldBeListening) {
        // Safari stops recognition after a few seconds of silence — restart transparently
        setTimeout(() => {
          if (this.shouldBeListening) {
            this.recognition = this._createRecognition();
            this.recognition.start();
          }
        }, 150);
      } else {
        this.onStateChange(false);
      }
    };

    return recognition;
  }

  setLang(lang) {
    this.lang = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  start() {
    if (!this.isSupported) {
      this.onError('not-supported');
      return;
    }
    this.shouldBeListening = true;
    this.recognition = this._createRecognition();
    try {
      this.recognition.start();
      this.onStateChange(true);
    } catch (err) {
      this.shouldBeListening = false;
      this.onError('start-failed');
    }
  }

  stop() {
    this.shouldBeListening = false;
    if (this.recognition) {
      this.recognition.stop();
    }
    this.onStateChange(false);
  }
}
