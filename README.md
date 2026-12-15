# CoinFlip

A zero-dependency, dark-mode randomizer and probability toolkit built with vanilla HTML, CSS, and JavaScript.
# Website Link: 
https://coinflipweb.vercel.app/

## Features

- **Raffle / Decider:** Paste comma- or newline-separated entries (or a single number `N` for `1..N`), spin via **Wheel**, **Slot**, or **Card Draw**, pause/bench entries without deleting, run sequential **Draw K** draws, toggle **Suspense Finish**, eliminate winners in place with **Remove Winner & Keep Open** or **Auto-Eliminate**, pin top finishes to the **Winner Podium** (1st–3rd), and **Send to** the **Team Splitter**, **Tournament Bracket**, or **Turn-Order Queue**.
- **Coin Toss:** Customize **Side A / Side B** labels (with `Heads / Tails`, `Yes / No`, and `Option A / B` presets), flip `1`, `2`, `3`, or `5` coins at once, run **Single Flip**, **Best of 3**, or **Best of 5** series with a live scoreboard, and enable **Call It** predictions.
- **Dice Roller:** Standard `d4`–`d20` presets, `+ / -` modifiers, **Advantage / Disadvantage**, dice notation (`2d6+3`), multi-dice `Qty` stepper, **Drop Lowest 1**, **Drop Highest 1**, **Exploding (`!`)** dice, **Saved Dice Macros** with a macro editor, and a **Custom Die Builder** to define face counts and custom face values.
- **Number Caller:** Configurable `Min`–`Max` range (default `1–75`) with **Auto-Eliminate Drawn Numbers**, optional **B-I-N-G-O Headers (1–75)**, and a visual number board.
- **Team Splitter & Tournament Maker:** Shuffle and split names into `N` balanced teams or groups of size `M` (importing from the Raffle Pool or JSON/CSV), choose Numbered, Colors, or Random Squad Names, assign random captains (`★`), enforce **Keep Apart** constraints, click players to swap them across teams, or switch to **Tournament** mode for **Single Elimination**, **Double Elimination**, and **Round-Robin** brackets (`Bo1` / `Bo3` / `Bo5`, optional 3rd Place Match).
- **Stage Mode, History & Fairness:** Toggle **Stage Mode** (`F`, `Esc` to exit) for a clean presentation view and use keyboard shortcuts (`1`–`5` switch tabs, `Space` runs the primary action); track **Current Tab** and **All Session** audit-stamped history (`#seq`, timestamp, remaining pool, exact odds) with **Undo Last Removal**, collapsible **Fairness & Stats** (powered by `crypto.getRandomValues()`) including an outcome **Distribution Table** with 10k-run simulation, Web Audio sound effects toggle, JSON/CSV **Export / Import**, and a 4-step onboarding tour (`?`).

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
    ├── tournament.js
    └── utils.js
```

## Usage

Open `index.html` directly in any modern browser, or serve the folder with any static web server.
