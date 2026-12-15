window.initOnboardingTour = function initOnboardingTour(helpBtn) {
  const STORAGE_KEY = "coinflip_tour_seen_v2";
  const STEPS = [
    {
      title: "1. Multi-Tool Switcher",
      desc: "Switch between Raffle / Decider (Wheel, Slot, Card Draw), Coin Toss, D&D Dice Roller, Number Caller, and Team Splitter from the top bar."
    },
    {
      title: "2. Raffle Pool, Reset & Sequential Draw K",
      desc: "Paste comma/newline entries or a number N, pause entries without deleting, use 'Reset List' to start fresh, or set Draw K > 1 for suspenseful back-to-back winner draws."
    },
    {
      title: "3. Custom Dice, Qty & Advantage",
      desc: "Roll multiple dice with − / +, toggle Advantage/Disadvantage (Normal restores your previous Qty), type notation like 2d6+3, or open '+ Custom Die' to customize individual faces and weights."
    },
    {
      title: "4. Dual History, Fairness & Export",
      desc: "Toggle Current Tab vs. All Session audit-stamped history, restore entries with 'Undo Last Removal', inspect live odds in Fairness & Stats, or Export/Import your session."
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
