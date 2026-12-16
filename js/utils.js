window.CoinFlipUtils = (function () {
  const SLICE_PALETTE = [
    "#e11d48",
    "#27272f",
    "#f4f4f6",
    "#9f1239",
    "#3f3f46",
    "#fb7185"
  ];

  function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / (0xffffffff + 1);
    }
    return Math.random();
  }

  // Rejection sampling with crypto.getRandomValues to guarantee unbiased uniform integers
  function randInt(min, max) {
    const range = max - min + 1;
    if (range <= 1) return min;
    if (window.crypto && window.crypto.getRandomValues) {
      const maxValid = Math.floor(0x100000000 / range) * range;
      const arr = new Uint32Array(1);
      let val;
      do {
        window.crypto.getRandomValues(arr);
        val = arr[0];
      } while (val >= maxValid);
      return min + (val % range);
    }
    return Math.floor(Math.random() * range) + min;
  }

  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function wrapIndex(idx, count) {
    return ((idx % count) + count) % count;
  }

  function parseInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n <= 0) return [];
      const list = [];
      for (let i = 1; i <= n; i++) list.push(String(i));
      return list;
    }
    return trimmed
      .split(/[,\r\n]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  function parseWeightedInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n <= 0) return [];
      const list = [];
      for (let i = 1; i <= n; i++) list.push({ name: String(i), weight: 1 });
      return list;
    }
    return trimmed
      .split(/[,\r\n]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .map((item) => {
        const match = item.match(/^(.+?)\s*[:*]\s*(\d+(?:\.\d+)?)$/);
        if (match) {
          const w = parseFloat(match[2]);
          if (w > 0) {
            return { name: match[1].trim(), weight: w };
          }
        }
        return { name: item, weight: 1 };
      });
  }

  function getSliceColors(count) {
    const colors = [];
    const len = SLICE_PALETTE.length;
    for (let i = 0; i < count; i++) {
      let idx = i % len;
      if (i === count - 1 && count > 1 && idx === 0) idx = 1;
      colors.push(SLICE_PALETTE[idx]);
    }
    return colors;
  }

  function getContrastTextColor(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? "#0b0b0d" : "#f4f4f6";
  }

  function formatPct(numerator, denominator) {
    if (!denominator || denominator <= 0) return "0.00%";
    return ((numerator / denominator) * 100).toFixed(2) + "%";
  }

  return {
    secureRandom,
    randInt,
    shuffleArray,
    easeOutQuart,
    wrapIndex,
    parseInput,
    parseWeightedInput,
    getSliceColors,
    getContrastTextColor,
    formatPct
  };
})();
