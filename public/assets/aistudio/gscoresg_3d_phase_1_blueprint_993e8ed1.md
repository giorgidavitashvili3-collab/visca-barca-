# GScoresG 3D – Ultimate Penalty Challenge
## Phase 1: Game Design, Architecture & Development Blueprint

---

## 1. Short Game Design Document (GDD)

* **Title:** GScoresG 3D – Ultimate Penalty Challenge
* **Genre:** 3D Sports / Football Penalty Simulator
* **Platform:** Desktop & Mobile Web Browsers (GitHub Pages compatible, no installation required)
* **Visual Theme:** Professional stadium atmosphere inspired by FC Barcelona—lush green pitch, vibrant *Blaugrana* (deep blue and garnet red) UI accents, stadium banners, and Gigi's kit, all illuminated by dramatic night-match floodlights.
* **Core Objective:** Step up to the penalty spot as Gigi and score as many penalties as possible against an increasingly intelligent 3D goalkeeper, unlocking achievements and climbing through endless difficulty levels.
* **Core Game Loop:**
  1. **Prepare:** Camera positions behind Gigi at the penalty spot.
  2. **Aim & Configure:** Player chooses a target inside (or around) the goal, selects a shooting technique, and sets shot power.
  3. **Shoot:** Player triggers the kick; Gigi's kick animation plays and the ball launches with realistic 3D physics.
  4. **Action & Reaction:** The broadcast-style camera follows the ball while the goalkeeper AI reacts, dives, or jumps to make a save.
  5. **Resolve:** The game detects a **Goal**, **Save**, or **Miss**, triggers sound effects and crowd reactions, updates live stats/streaks/achievements, and checks for a level-up.
  6. **Repeat:** Reset to the penalty spot for the next kick (or view results/pause at any time).

### Interface Screens
1. **Start Menu:** *GScoresG 3D* logo, *Ultimate Penalty Challenge* subtitle, Start Game, Statistics, How to Play / Football Facts, and Settings buttons.
2. **Game Screen:** Fullscreen 3D stadium canvas with a clean HUD (Scoreboard, Current Level & Difficulty badge, Shot Power meter, Technique selector, Live Stats bar, and Pause button).
3. **Pause Screen:** Resume, Restart Session, and Return to Main Menu.
4. **Result Screen:** Session summary (Goals, Shots, Saves, Accuracy %, Current Level, Personal Best) and Play Again button.
5. **Statistics Screen:** Lifetime totals (Goals, Attempts, Goal %, Best Streak), Achievement badges, and Historical Personal Records loaded from `localStorage`.
6. **How to Play & Football Facts:** Controls guide plus an educational **Football Facts** section exploring real-world penalty data (clearly separated from your in-game stats).
7. **Settings Screen:** Sound effects/ambience volume toggles, camera sensitivity, and option to reset saved stats.

---

## 2. Gameplay Mechanics

### A. Aiming, Power & Controls
* **Desktop:** Move the mouse to position the 3D/HUD aiming reticle across the goal mouth; use keyboard keys (`1`–`4`) to switch shooting techniques and arrow keys / hold-to-charge (or power selector) to adjust shot power; press **Left Click** or **Spacebar** to shoot.
* **Mobile:** Drag on the touchscreen to aim; use touch-friendly buttons to pick a technique; slide the **Power Slider** to set force; tap the large **SHOOT** button to strike.

### B. Shooting Techniques
Each technique alters ball velocity, accuracy spread (error margin), and lateral curve:

| Technique | Ball Speed | Accuracy Spread | Curve / Spin | Difficulty & Best Use |
| :--- | :--- | :--- | :--- | :--- |
| **1. Normal Shot** | Medium | Low–Medium | None | Beginner-friendly, reliable all-around strike. |
| **2. Powerful Shot** | Very High | High (riskier) | Minimal | Hard for the keeper to react to, but harder to keep on target if aimed near the posts. |
| **3. Curved Shot** | Medium–High | Medium | High (Magnus spin) | Bends away from or around the keeper's dive path; requires compensating your aim for the curve. |
| **4. Precision Shot** | Low–Medium | Very Low (pinpoint) | Slight | Slower ball, but ideal for placing right into the top or bottom corners ("top bins"). |

*Physics Note:* During flight, the ball will be governed by gravity ($g = 9.81\text{ m/s}^2$), air drag, and—for curved shots—a sideways Magnus acceleration ($a_{\text{curve}}$) perpendicular to the ball's forward velocity.

### C. Goalkeeper AI
The goalkeeper is designed to feel smart and athletic without ever becoming unfair or unbeatable:
* **Visual Awareness:** Subtly shifts stance based on the player's aiming zone before the kick.
* **Reaction Delay:** Waits a brief, realistic reaction window (in milliseconds) after the ball is kicked before committing to a dive, so well-placed, fast shots can genuinely beat the keeper.
* **Trajectory Reading:** Estimates where the ball will cross the goal line ($z = z_{\text{goal}}$), then chooses between standing tall, diving left/right, or jumping high.
* **Skill-Based Balance:** Even at high levels, the keeper has a human-like maximum dive speed and reach, meaning a well-aimed corner shot or deceptive curved shot will always give you a fair chance to score.

### D. Endless Level & Difficulty Progression
You level up every **10 goals**:
* **Level 1 (0–9 goals):** *Beginner Goalkeeper* – Slower reaction time, shorter dive reach, minimal anticipation.
* **Level 2 (10–19 goals):** *Amateur Goalkeeper* – Faster reaction speed after the kick.
* **Level 3 (20–29 goals):** *Semi-Pro Goalkeeper* – More agile, quicker dive velocity, better high-shot jumping.
* **Level 4 (30–39 goals):** *Elite Goalkeeper* – Begins anticipating your aiming habits and curved trajectories.
* **Level 5 (40–49 goals):** *Professional Goalkeeper* – Sharp reflexes, strong coverage of central zones.
* **Level 6+ (50+ goals):** *Endless Mastery* – Difficulty continues to scale gradually using a smooth cap so the game remains intense but always winnable with great placement.

### E. Scoring, Achievements & Persistence
* **Tracked Metrics:** Total Goals, Total Shots, Total Saves, Total Misses, Current Level, Consecutive Goals (Streak), Best Streak, and Goal Percentage:
  $$\text{Goal Percentage} = \left(\frac{\text{Total Goals}}{\text{Total Shots}}\right) \times 100\%$$
* **Achievements:**
  * **First Goal:** Score your very first penalty.
  * **Hat-Trick:** Score 3 consecutive goals.
  * **Perfect Ten:** Score 10 consecutive goals.
  * **Penalty Master:** Reach 50 total goals.
  * **Legendary Striker:** Reach 100 total goals.
* **Saving Data:** All lifetime statistics, personal bests, unlocked achievements, and settings are saved locally in the browser using `localStorage` so your progress stays intact after refreshing.

### F. Football Facts (Educational Section)
Inside the game menu, a dedicated **Football Facts** panel will teach real-world penalty analytics:
* What **penalty conversion rate** means and how it is calculated.
* Why **placement zones** (especially upper corners vs. mid-height) dramatically change scoring odds.
* Why **shot accuracy** often beats raw power.
* How professional goalkeepers read hip angle, run-up speed, and eye gaze.
* *Clear Separation:* Real-world verified football statistics (citing reputable sources like Opta / FIFA / UEFA data) will be visually labeled as **"Real-World Pro Data"** so they are never confused with your **"Gigi's In-Game Stats."**

---

## 3. Complete Project File Structure

To keep our codebase clean, modular, and easy to learn from, here is the exact folder structure we will build (compatible with GitHub Pages using relative paths):

```text
GScoresG-3D/
│
├── index.html              # Main HTML5 entry point, Three.js importmap, and UI screens
├── style.css               # Responsive CSS3 styling (FC Barcelona Blaugrana theme)
├── README.md               # Project documentation & how to run/deploy on GitHub Pages
│
├── js/
│   ├── main.js             # App entry point: initializes modules and starts the game loop
│   ├── settings.js         # Game configuration constants, physics tuning, & user settings
│   ├── scene.js            # Three.js renderer, stadium environment, lighting, & dynamic camera
│   ├── game.js             # Core game state machine (aiming, kicking, flight, resolution)
│   ├── player.js           # Gigi's 3D character controller, aiming reticle, & kick animations
│   ├── goalkeeper.js       # Goalkeeper 3D model, AI decision logic, dive/jump animations
│   ├── ball.js             # 3D football mesh & flight physics (gravity, drag, Magnus curve)
│   ├── levels.js           # Endless level definitions & difficulty scaling formulas
│   ├── statistics.js       # Stat tracking, achievement unlocks, & localStorage save/load
│   ├── controls.js         # Unified desktop (mouse/keyboard) & mobile (touch/slider) inputs
│   ├── audio.js            # Sound effect & stadium ambience manager
│   ├── facts.js            # Verified real-world Football Facts educational content
│   └── screens.js          # UI/HUD controller (menus, scoreboard, pause, results, stats)
│
└── assets/
    ├── models/             # 3D models (.glb / .gltf)
    ├── textures/           # 2D image textures (.png / .jpg)
    ├── animations/         # Separate animation clips if not embedded in models (.glb / .gltf)
    └── sounds/             # Audio files (.mp3 / .ogg / .wav)
```

*(Note: I added `scene.js` so 3D stadium/camera setup doesn't clutter `game.js`, and `facts.js` so the Football Facts educational data stays neatly organized.)*

---

## 4. Required Artwork & Audio Assets Checklist

Per your rule, **I will not generate character artwork or guess any filenames.** Below is the complete checklist of assets our game is designed to support.

### A. 3D Models (`assets/models/`) — Recommended: `.glb` (preferred) or `.gltf`
* [ ] **Footballer Model (Gigi):** 3D character wearing an FC Barcelona-inspired blue & red kit.
* [ ] **Goalkeeper Model:** 3D goalkeeper character (contrasting kit + gloves).
* [ ] **Football Model:** 3D soccer ball mesh *(optional if using a Three.js sphere + football texture)*.
* [ ] **Football Goal & Net:** 3D goalposts, crossbar, and net mesh.
* [ ] **Stadium Environment:** 3D stands/seating, floodlights, or modular stadium pieces.

### B. Textures (`assets/textures/`) — Recommended: `.png` or `.jpg`
* [ ] **Grass / Pitch Texture:** Seamless green football pitch grass texture (and optional normal/roughness map).
* [ ] **Football Texture:** Classic/modern football panel texture map.
* [ ] **Additional Stadium/Banner Textures:** *(Optional)* *Blaugrana* ad boards, crowd textures, or goal net alpha texture.

### C. Animations (`assets/animations/` or embedded inside `.glb` models)
* [ ] **Player (Gigi) Animations:** Idle/ready stance, Run-up & Kick, Goal Celebration, Disappointment/Miss.
* [ ] **Goalkeeper Animations:** Idle/ready bounce, Dive Left (low & high), Dive Right (low & high), Jump Up (center high save), Save/Catch stance.

### D. Sound Effects & Audio (`assets/sounds/`) — Recommended: `.mp3`, `.ogg`, or `.wav`
* [ ] **Football Kick:** Crisp leather-ball strike sound.
* [ ] **Ball Hitting the Net:** Satisfying net swish/rustle on a goal.
* [ ] **Goalkeeper Save:** Glove impact/thud sound.
* [ ] **Crowd Cheering:** Loud stadium roar when Gigi scores.
* [ ] **Crowd Disappointment:** Collective groan/sigh on a save or miss.
* [ ] **Stadium Ambience:** Looping background stadium chatter/atmosphere.
* [ ] **Goal Celebration:** Short celebratory sting/chant for big goals or level-ups.

---

## 5. Technical Architecture

1. **Zero-Build Native ES Modules:**
   * We will use standard browser `<script type="module" src="./js/main.js"></script>`. No Node.js, Webpack, or Vite is required.
   * Every file path will be strictly relative (`./js/...`, `./assets/...`) so you can deploy directly to **GitHub Pages** with zero broken links.
2. **Fixed-Version Three.js via CDN Import Map:**
   * In `index.html`, we will define an `<script type="importmap">` pointing to a pinned version of Three.js (e.g., **Three.js `0.160.0`** via jsDelivr CDN), giving us clean imports like `import * as THREE from 'three';` and `import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';`.
   * Pinning the version guarantees our game won't suddenly break if Three.js releases future updates.
3. **Clean Separation of Concerns (Game Loop Pattern):**
   * `main.js` runs a `requestAnimationFrame` loop using `deltaTime` (time between frames in seconds) so ball speed and goalkeeper dives behave identically on 60Hz, 120Hz, and mobile screens.
   * `game.js` manages a clear **Finite State Machine**: `MENU` → `AIMING` → `RUNUP` → `BALL_IN_FLIGHT` → `OUTCOME` → `PAUSED`.
   * `screens.js` handles all DOM/HTML updates, keeping UI code completely separate from 3D WebGL code.
4. **Dynamic Camera System:**
   * **Aiming Camera:** Positioned behind Gigi looking toward the goal.
   * **Action Camera:** Smoothly interpolates (`lerp`) to track the ball's flight toward the goal line.
   * **Outcome Camera:** Brief dramatic angle on the net or goalkeeper before resetting cleanly.

---

## 6. Step-by-Step Development Plan

Here is how we will build **GScoresG 3D** together, phase by phase:

* **Phase 1 – Planning (Current Phase):** Review and approve this blueprint, file structure, asset list, and exact filenames.
* **Phase 2 – Project Foundation:** Build `index.html`, `style.css`, `settings.js`, `scene.js`, `screens.js`, and `main.js`. Set up Three.js, lighting, stadium pitch foundation, camera, and the Start Menu / HUD layout.
* **Phase 3 – Football Gameplay:** Build `ball.js`, `player.js`, `goalkeeper.js`, `controls.js`, and `game.js`. Load your assets (using exact filenames you provide), implement aiming, all 4 shooting techniques, 3D ball physics, goalkeeper AI, and goal/save/miss collision detection.
* **Phase 4 – Progression & Education:** Build `levels.js`, `statistics.js`, and `facts.js`. Wire up endless difficulty scaling, all 5 achievements, `localStorage` saving/loading, the Statistics screen, and the verified Football Facts section.
* **Phase 5 – Polish & Atmosphere:** Build `audio.js`, enhance the stadium atmosphere (floodlights, crowd/stands, *Blaugrana* details), connect animations smoothly, refine the dynamic camera, and optimize for both desktop and mobile screens.
* **Phase 6 – Full Testing & Deployment Prep:** Walk through a complete QA checklist (shooting angles, curves, saves, level scaling, achievements, reload persistence, mobile controls, pause/restart) and prepare `README.md` for GitHub Pages.