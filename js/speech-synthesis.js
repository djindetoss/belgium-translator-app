class SpeechSynthesizer {
  constructor() {
    this.isSupported = 'speechSynthesis' in window;
    this.voices = [];
    if (this.isSupported) {
      this._loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    this.voices = window.speechSynthesis.getVoices();
  }

  _pickVoice(lang) {
    if (!this.voices.length) return null;
    const exact = this.voices.find((v) => v.lang === lang);
    if (exact) return exact;
    const prefix = lang.split('-')[0];
    return this.voices.find((v) => v.lang && v.lang.startsWith(prefix)) || null;
  }

  speak(text, lang) {
    if (!this.isSupported || !text) return;
    // iOS Safari can get stuck if a previous utterance is still queued
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    const voice = this._pickVoice(lang);
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }

  stop() {
    if (this.isSupported) {
      window.speechSynthesis.cancel();
    }
  }
}
