function memoize(fn, options = {}) {
  const { maxSize = Infinity, policy = "lru", ttl = null, evict = null } = options;

  const cache = new Map();
  const freqMap = new Map();
  const timestamps = new Map();
  let accessOrder = [];

  function makeKey(args) {
    return JSON.stringify(args);
  }

  function isExpired(key) {
    if (!ttl) return false;
    const t = timestamps.get(key);
    return t !== undefined && Date.now() - t > ttl;
  }

  function pruneExpired() {
    for (const key of [...cache.keys()]) {
      if (isExpired(key)) {
        cache.delete(key);
        freqMap.delete(key);
        timestamps.delete(key);
        accessOrder = accessOrder.filter(k => k !== key);
      }
    }
  }

  function evictOne() {
    if (evict) {
      const entries = [...cache.entries()].map(([k, v]) => ({ key: k, value: v }));
      const target = evict(entries);
      if (target !== undefined) {
        const k = target.key ?? target;
        cache.delete(k);
        freqMap.delete(k);
        timestamps.delete(k);
        accessOrder = accessOrder.filter(x => x !== k);
      }
      return;
    }

    if (policy === "lru") {
      const oldest = accessOrder.shift();
      if (oldest !== undefined) {
        cache.delete(oldest);
        freqMap.delete(oldest);
        timestamps.delete(oldest);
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
        timestamps.delete(minKey);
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
    pruneExpired();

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
    timestamps.set(key, Date.now());
    touch(key);

    return result;
  }

  memoized.cache = cache;

  memoized.clear = function () {
    cache.clear();
    freqMap.clear();
    timestamps.clear();
    accessOrder = [];
  };

  return memoized;
}

const add = memoize((a, b) => a + b, { maxSize: 3, policy: "lru" });

console.log(add(1, 2));
console.log(add(3, 4));
console.log(add(1, 2));

const fib = memoize(function(n) {
  if (n <= 1) return n;
  return fib(n - 1) + fib(n - 2);
});

console.log(fib(10));
console.log(fib(20));

const withTTL = memoize((x) => x * 2, { ttl: 500 });

console.log(withTTL(5));
setTimeout(() => console.log(withTTL(5)), 600);

const withLFU = memoize((x) => x ** 2, { maxSize: 2, policy: "lfu" });

console.log(withLFU(2));
console.log(withLFU(2));
console.log(withLFU(3));
console.log(withLFU(4));
console.log(withLFU(2));