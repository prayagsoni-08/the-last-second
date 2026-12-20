# The Last Second

[![CI](https://github.com/prayagsoni-08/the-last-second/actions/workflows/ci.yml/badge.svg)](https://github.com/prayagsoni-08/the-last-second/actions/workflows/ci.yml)

A narrative-driven browser puzzle game combining memory, logic, pattern recognition, reflex and precision-timing challenges. Players progress through ten levels and attempt a final timing test.

**[Play the game](https://the-last-second-three.vercel.app)** · Built with HTML, CSS, vanilla JavaScript and Supabase.

## Gameplay preview

![Challenge board showing ten levels and the final test](docs/screenshots/challenge-board.png)

## Gameplay

Complete the challenges in sequence to unlock the final test. Progress is saved locally so a player can resume on the same browser.

| Level | Challenge |
| --- | --- |
| 1 | Robots |
| 2 | Cards |
| 3 | Pattern Lock |
| 4 | Reflex |
| 5 | Two Doors |
| 6 | Memory Test |
| 7 | Riddles |
| 8 | Observation |
| 9 | Logic |
| 10 | Pattern Recall |

The final challenge asks the player to stop a timer at ten seconds, within a tolerance of 0.05 seconds. Successful players can submit their results to the global leaderboard.

## Engineering highlights

- **Level lifecycle:** A common level entry/exit flow, run identifiers and cleanup callbacks manage transitions between asynchronous challenges.
- **Timing:** `performance.now()` measures elapsed time independently of timer display updates.
- **Persistent state:** `localStorage` stores level completion, accumulated time and player progress.
- **Game mechanics:** Randomized questions, memory sequences, grid interactions and difficulty-based selection.
- **Leaderboard:** Supabase stores and retrieves results, prioritizing recorded miss counts, then faster completion and greater final timing accuracy. Historical scores with unknown miss counts are ordered last.
- **Audio:** A separate audio module coordinates background tracks, sound effects and mute preferences.

### Architecture

```mermaid
flowchart LR
    UI[Browser screens] --> Controller[Level controller]
    Controller --> Games[Challenge logic]
    Controller <--> Save[Local progress]
    Games --> Final[Final timing test]
    Final --> DB[(Supabase leaderboard)]
    UI --> Audio[Audio manager]
```

## Run locally

Requirements: Git, a modern browser, Python 3 (or another static HTTP server) and internet access for the Supabase client library.

```bash
git clone https://github.com/prayagsoni-08/the-last-second.git
cd the-last-second
python -m http.server 8000
```

Open `http://localhost:8000`. No package installation or compilation is required.

### Leaderboard configuration

To connect your own Supabase project, replace `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` near the beginning of `script.js`. Use only a browser-safe publishable key.

The current client expects a `leaderboard` table with these fields:

| Column | Expected value |
| --- | --- |
| `name` | Player display name |
| `gender` | Selected character label |
| `total_time` | Total completion time in seconds |
| `accuracy` | Absolute final timing error in seconds |
| `missed` | Reflex miss count (0–40); historical scores may be null |

Configure appropriate data access, row-level security, validation and submission controls for your own deployment. For an existing leaderboard table, apply [the leaderboard validation migration](supabase/migrations/20261220_leaderboard_validation.sql) to add the miss count and constrain anonymous submissions. Existing rows are preserved. The browser persists a per-run submission UUID so network retries cannot create duplicate rows. This is not proof of game completion. Do not expose secret or service-role keys in the frontend.

## Repository structure

```text
the-last-second/
├── index.html    # Game screens and challenge interfaces
├── style.css     # Layout, effects and visual styling
├── script.js     # Screens, story, timing and level controller
├── src/
│   ├── challenges.mjs   # Ten challenge mechanics
│   ├── game-data.mjs    # Challenge definitions and question banks
│   ├── game-utils.mjs   # Shared helper functions
│   ├── progress.mjs     # Local save and progression rules
│   └── leaderboard.mjs  # Supabase reads, validation and score submission
├── tests/        # Validation, progression and puzzle tests
├── audio.js      # Sound and music management
└── sounds/       # Audio assets
```

## Manual verification

1. Start a new player and check that levels unlock sequentially.
2. Reload and confirm that completed levels and progress persist.
3. Leave and restart a challenge; check that old timers and interactions do not interfere with the new attempt.
4. Complete the final test and verify leaderboard submission and ordering.
5. Toggle sound, navigate between screens and confirm the setting persists.

These are suggested end-to-end checks. Automated tests import the actual modules and can be run with Node.js (22.13 or newer):

```bash
node --test tests/validation.test.cjs
```

GitHub Actions runs JavaScript syntax checks and these tests on every push and pull request, using Node.js 24. No package installation or Supabase credentials are required.

## Current limitations

- Timing and score calculation are client-side; leaderboard results are not independently verified by an authoritative server.
- Progress is stored on the current browser, not synchronized across devices.
- Challenge mechanics share a single module; full per-challenge browser tests remain future work.
- Score validation and duplicate retry handling have focused automated tests; full gameplay and authoritative verification are not yet automated.

## Author and assets

Original game concept and development by [Prayag Soni](https://github.com/prayagsoni-08) as a personal software engineering project. The author reports using royalty-free audio; exact source terms remain to be documented. See [asset provenance and licensing](ASSET-LICENSES.md) for verified dependency licenses and unresolved media rights.
