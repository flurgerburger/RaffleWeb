window.RaffleUtils = (function () {
  const SLICE_PALETTE = [
    "#1b7a34",
    "#d62828",
    "#f4c430",
    "#ffffff",
    "#0f5223",
    "#9ef01a"
  ];

  function parseInput(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    if (/^\d+$/.test(trimmed)) {
      const n = parseInt(trimmed, 10);
      if (n <= 0) return [];
      const list = [];
      for (let i = 1; i <= n; i++) {
        list.push(String(i));
      }
      return list;
    }

    return trimmed
      .split(/[,\r\n]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / (0xffffffff + 1);
    }
    return Math.random();
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function wrapIndex(idx, count) {
    return ((idx % count) + count) % count;
  }

  function getSliceColors(count) {
    const colors = [];
    const len = SLICE_PALETTE.length;
    for (let i = 0; i < count; i++) {
      let colorIndex = i % len;
      if (i === count - 1 && count > 1 && colorIndex === 0) {
        colorIndex = 1;
      }
      colors.push(SLICE_PALETTE[colorIndex]);
    }
    return colors;
  }

  function getContrastTextColor(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? "#0a3615" : "#ffffff";
  }

  return {
    parseInput,
    secureRandom,
    easeOutQuart,
    wrapIndex,
    getSliceColors,
    getContrastTextColor
  };
})();
