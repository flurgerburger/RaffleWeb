# CoinFlip

A zero-dependency, dark-mode randomizer and probability toolkit built with vanilla HTML, CSS, and JavaScript.
# Website Link: 
https://rafflewebsite.vercel.app/

## Features

- **Raffle / Decider:** Paste comma- or newline-separated entries (or a single number `N` for `1..N`), spin via **Wheel**, **Slot**, or **Card Draw**, pause/bench entries without deleting, run sequential **Draw K** draws, and eliminate winners in place with **Remove Winner & Keep Open** or **Auto-Eliminate**.
- **Coin Toss:** Flip `1`, `2`, `3`, or `5` coins at once with Heads vs. Tails tallies.
- **Dice Roller:** Standard `d4`–`d20` presets, `+ / -` modifiers, **Advantage / Disadvantage** (`2d20`), dice notation (`2d6+3`), multi-dice `Qty` stepper, and a **Custom Die Builder** to define face counts and custom face values.
- **Number Caller:** Configurable `Min`–`Max` range (default `1–75`) with **Auto-Eliminate Drawn Numbers** and a visual number board.
- **Team Splitter:** Shuffle and split names into `N` balanced teams or groups of size `M`.
- **Dual-Scope History & Fairness:** Toggle between **Current Tab** and **All Session** audit-stamped history (`#seq`, timestamp, remaining pool, and exact odds), **Undo Last Removal**, collapsible **Fairness & Stats** (powered by `crypto.getRandomValues()`), Web Audio sound effects toggle, JSON/CSV **Export / Import**, and a 4-step onboarding tour (`?`).

## Project Structure

```text
.
├── index.html
├── styles.css
└── js/
    ├── app.js
    ├── bingo.js
    ├── coin.js
    ├── dice.js
    ├── raffle.js
    ├── sound.js
    ├── teams.js
    ├── tour.js
    └── utils.js
```

## Usage

Open `index.html` directly in any modern browser, or serve the folder with any static web server.
