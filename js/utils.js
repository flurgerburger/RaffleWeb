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

  function randInt(min, max) {
    return Math.floor(secureRandom() * (max - min + 1)) + min;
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

  return {
    secureRandom,
    randInt,
    easeOutQuart,
    wrapIndex,
    parseInput,
    getSliceColors,
    getContrastTextColor
  };
})();
