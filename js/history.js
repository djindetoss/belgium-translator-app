const HistoryManager = (function () {
  const STORAGE_KEY = 'translatorHistory';
  const MAX_ITEMS = 20;

  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  }

  function add(entry) {
    const items = getAll();
    items.unshift({ ...entry, timestamp: Date.now() });
    const trimmed = items.slice(0, MAX_ITEMS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (err) {
      // localStorage unavailable (e.g. Safari private mode) — history just won't persist
    }
    return trimmed;
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // ignore
    }
  }

  return { getAll, add, clear };
})();
