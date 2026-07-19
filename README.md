# Belgium Translator App

Live French ↔ English translation PWA for English-speaking travelers in
Belgium. Built for iPhone Safari: continuous speech recognition, natural
(non-literal) translation via the Claude API, and text-to-speech playback so
a French speaker can hear the correct pronunciation of the translated
sentence.

## Project architecture

```
belgium-translator-app/
├── index.html            # Single-page app shell
├── manifest.json         # PWA manifest (installable on iOS home screen)
├── sw.js                 # Minimal service worker (offline shell + PWA installability)
├── css/
│   └── style.css         # Mobile-first styles, ≥44px touch targets
├── js/
│   ├── config.js         # Constants: daily quota limit, API endpoint, languages
│   ├── app.js            # App bootstrap, mode toggle (FR→EN / EN→FR), wiring
│   ├── speech-recognition.js  # webkitSpeechRecognition wrapper, auto-restart on Safari cutoff
│   ├── speech-synthesis.js    # speechSynthesis wrapper, voice selection
│   ├── translate.js      # Calls /api/translate, handles network/offline errors
│   ├── quota.js          # Client-side request counter in localStorage
│   ├── history.js        # Persists last 20 exchanges in localStorage, share button
│   └── phrases.js        # Quick-phrase chips (pre-translated common sentences)
├── icons/                # PWA icons (apple-touch-icon, 192/512 png)
├── api/
│   └── translate.js      # Vercel serverless function calling the Claude API
├── package.json
├── vercel.json
├── .env.example           # Documents ANTHROPIC_API_KEY (never commit real keys)
└── .gitignore
```

**Why this structure:**
- Vanilla JS, no build step — files under `js/` are loaded directly as
  `<script>` tags, easiest to debug on an iPhone with no dev tools handy.
- `api/translate.js` is a single serverless function so the Claude API key
  never reaches the browser.
- Everything needed for the PWA install prompt (`manifest.json`, `sw.js`,
  icons) lives at the root, as required by Safari/iOS.

## Status

This project is being built incrementally. See commit history for progress;
full deployment and usage instructions will be added in the final step.

## License

MIT
