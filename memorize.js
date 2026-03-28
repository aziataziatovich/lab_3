function memoize(fn, options = {}) {
  const { maxSize = Infinity, policy = "lru" } = options;

  const cache = new Map();
  const freqMap = new Map();
  let accessOrder = [];

  function makeKey(args) {
    return JSON.stringify(args);
  }

  function evictOne() {
    if (policy === "lru") {
      const oldest = accessOrder.shift();
      if (oldest !== undefined) {
        cache.delete(oldest);
        freqMap.delete(oldest);
      }
    } else if (policy === "lfu") {
      let minFreq = Infinity;
      let minKey = null;
      for (const [k, f] of freqMap) {
        if (f < minFreq) {
          minFreq = f;
          minKey = k;
        }
      }
      if (minKey !== null) {
        cache.delete(minKey);
        freqMap.delete(minKey);
        accessOrder = accessOrder.filter(k => k !== minKey);
      }
    }
  }

  function touch(key) {
    accessOrder = accessOrder.filter(k => k !== key);
    accessOrder.push(key);
    freqMap.set(key, (freqMap.get(key) || 0) + 1);
  }

  function memoized(...args) {
    const key = makeKey(args);

    if (cache.has(key)) {
      touch(key);
      return cache.get(key);
    }

    const result = fn(...args);

    if (cache.size >= maxSize) {
      evictOne();
    }

    cache.set(key, result);
    touch(key);

    return result;
  }

  memoized.cache = cache;

  memoized.clear = function () {
    cache.clear();
    freqMap.clear();
    accessOrder = [];
  };

  return memoized;
}