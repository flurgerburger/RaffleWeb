window.initOnboardingTour = function initOnboardingTour(helpBtn) {
  const STORAGE_KEY = "coinflip_tour_seen";
  const STEPS = [
    {
      title: "1. Mode Switcher",
      desc: "Switch cleanly between Raffle / Decider (Wheel, Slot, Card Draw), Coin Toss, D&D Dice Roller, Number Caller, and Team Splitter from the top navigation bar."
    },
    {
      title: "2. Adding & Managing Entries",
      desc: "Paste comma- or newline-separated names, or type a single number like 50 to generate 1–50. You can also pause/bench individual entries without deleting them."
    },
    {
      title: "3. Spin / Draw & Instant Removal",
      desc: "Run a draw and use 'Remove Winner & Keep Open' directly in the winner banner, or 'Undo Last Removal' to restore any accidentally removed entry."
    },
    {
      title: "4. Dual History, Fairness & Export",
      desc: "Toggle between Current Tab and All Session history, inspect live probability odds in Fairness & Stats, and Export or Import your session anytime."
    }
  ];

  const backdrop = document.getElementById("tour-backdrop");
  const stepBadge = document.getElementById("tour-step-badge");
  const titleEl = document.getElementById("tour-title");
  const descEl = document.getElementById("tour-desc");
  const skipBtn = document.getElementById("tour-skip-btn");
  const nextBtn = document.getElementById("tour-next-btn");

  let stepIndex = 0;

  function renderStep() {
    const step = STEPS[stepIndex];
    stepBadge.textContent = `Step ${stepIndex + 1} of ${STEPS.length}`;
    titleEl.textContent = step.title;
    descEl.textContent = step.desc;
    nextBtn.textContent = stepIndex === STEPS.length - 1 ? "Got It" : "Next";
  }

  function openTour() {
    stepIndex = 0;
    renderStep();
    backdrop.classList.add("is-open");
    nextBtn.focus();
  }

  function closeTour() {
    backdrop.classList.remove("is-open");
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch (_) {}
  }

  skipBtn.addEventListener("click", closeTour);

  nextBtn.addEventListener("click", () => {
    if (stepIndex < STEPS.length - 1) {
      stepIndex++;
      renderStep();
    } else {
      closeTour();
    }
  });

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeTour();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
      closeTour();
    }
  });

  if (helpBtn) {
    helpBtn.addEventListener("click", openTour);
  }

  let seen = false;
  try {
    seen = localStorage.getItem(STORAGE_KEY) === "1";
  } catch (_) {}

  if (!seen) {
    openTour();
  }
};
