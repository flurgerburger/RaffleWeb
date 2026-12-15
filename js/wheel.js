window.createRaffleWheel = function createRaffleWheel(canvas, wrapper) {
  const ctx = canvas.getContext("2d");
  const { secureRandom, easeOutQuart, getSliceColors, getContrastTextColor } = window.RaffleUtils;

  let currentRotation = 0;

  function resetRotation() {
    currentRotation = 0;
  }

  function resize(entries) {
    const size = wrapper.clientWidth;
    if (size <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(entries, size);
  }

  function draw(entries, displaySize) {
    const size = displaySize || wrapper.clientWidth;
    if (size <= 0) return;
    const cx = size / 2;
    const cy = size / 2;
    const radius = Math.max(10, size / 2 - 8);

    ctx.clearRect(0, 0, size, size);

    if (entries.length === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#082b10";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#1f6e34";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#1f6e34";
      ctx.fill();
      return;
    }

    const count = entries.length;
    const sliceAngle = (Math.PI * 2) / count;
    const colors = getSliceColors(count);

    for (let i = 0; i < count; i++) {
      const startAngle = currentRotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();

      if (count > 1 && count <= 180) {
        ctx.lineWidth = count > 60 ? 0.75 : 1.5;
        ctx.strokeStyle = "#0a3615";
        ctx.stroke();
      }

      if (count <= 72) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startAngle + sliceAngle / 2);

        const fontSize = Math.max(
          9,
          Math.min(15, Math.floor((radius * 0.42) / Math.max(1, count * 0.16)))
        );
        ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.fillStyle = getContrastTextColor(colors[i]);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";

        const maxTextWidth = radius * 0.68;
        let label = entries[i];
        if (ctx.measureText(label).width > maxTextWidth) {
          while (label.length > 1 && ctx.measureText(label + "...").width > maxTextWidth) {
            label = label.slice(0, -1);
          }
          label += "...";
        }

        ctx.fillText(label, radius - 14, 0);
        ctx.restore();
      }
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#f4c430";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#0a3615";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#f4c430";
    ctx.stroke();
  }

  function spin(entries, winnerIndex, onComplete) {
    const count = entries.length;
    const sliceAngle = (Math.PI * 2) / count;
    const offsetWithinSlice = (0.15 + secureRandom() * 0.7) * sliceAngle;
    const desiredMod = -Math.PI / 2 - (winnerIndex * sliceAngle + offsetWithinSlice);

    const twoPi = Math.PI * 2;
    const currentMod = ((currentRotation % twoPi) + twoPi) % twoPi;
    const targetMod = ((desiredMod % twoPi) + twoPi) % twoPi;
    let deltaMod = targetMod - currentMod;
    if (deltaMod <= 0) {
      deltaMod += twoPi;
    }

    const extraSpins = (5 + Math.floor(secureRandom() * 3)) * twoPi;
    const startRotation = currentRotation;
    const totalDelta = extraSpins + deltaMod;
    const duration = 4200 + Math.floor(secureRandom() * 800);
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      currentRotation = startRotation + totalDelta * easeOutQuart(progress);
      draw(entries);

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        currentRotation = startRotation + totalDelta;
        draw(entries);
        onComplete(winnerIndex);
      }
    }

    requestAnimationFrame(frame);
  }

  return {
    draw,
    resize,
    resetRotation,
    spin
  };
};
