function memoize(fn, options = {}) {
  const { maxSize = Infinity, policy = "lru" } = options;

  const cache = new Map();
  let accessOrder = [];

  function makeKey(args) {
    return JSON.stringify(args);
  }

  function evictOne() {
    if (policy === "lru") {
      const oldest = accessOrder.shift();
      if (oldest !== undefined) {
        cache.delete(oldest);
      }
    }
  }

  function touch(key) {
    accessOrder = accessOrder.filter(k => k !== key);
    accessOrder.push(key);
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
    accessOrder = [];
  };

  return memoized;
}