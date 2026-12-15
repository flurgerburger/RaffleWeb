window.initSnowflakes = function initSnowflakes(containerId) {
  const snowLayer = document.getElementById(containerId);
  if (!snowLayer) return;

  const count = 52;
  const svgNS = "http://www.w3.org/2000/svg";

  for (let i = 0; i < count; i++) {
    const size = 16 + ((i * 5) % 19); // 16px to 34px
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("class", "snowflake");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute(
      "d",
      "M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"
    );
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.7");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("fill", "none");
    svg.appendChild(path);

    const leftPct = ((i * 29 + 7) % 97) + 1;
    const duration = 12 + (i % 7) * 2;
    const delay = -((i * 2.3) % duration);
    const opacity = 0.35 + (i % 9) * 0.05; // 0.35 to 0.75

    svg.style.left = `${leftPct}%`;
    svg.style.opacity = opacity.toFixed(2);
    svg.style.animationDuration = `${duration}s`;
    svg.style.animationDelay = `${delay.toFixed(2)}s`;

    snowLayer.appendChild(svg);
  }
};
