const QuotaManager = (function () {
  const STORAGE_KEY = 'translatorQuota';
  const WARNING_RATIO = 0.8;

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { date: todayKey(), count: 0 };
      const data = JSON.parse(raw);
      if (data.date !== todayKey()) return { date: todayKey(), count: 0 };
      return data;
    } catch (err) {
      return { date: todayKey(), count: 0 };
    }
  }

  function write(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      // localStorage unavailable (e.g. Safari private mode) — quota just won't persist
    }
  }

  function getCount() {
    return read().count;
  }

  function getLimit() {
    return CONFIG.DAILY_QUOTA_LIMIT;
  }

  function increment() {
    const data = read();
    data.count += 1;
    write(data);
    return data.count;
  }

  function isAtLimit() {
    return getCount() >= getLimit();
  }

  function isNearLimit() {
    return getCount() >= Math.floor(getLimit() * WARNING_RATIO) && !isAtLimit();
  }

  return { getCount, getLimit, increment, isAtLimit, isNearLimit };
})();
