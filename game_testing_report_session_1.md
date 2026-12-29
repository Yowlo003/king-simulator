# Game Testing Report

**Testing Session:** 1  
**Date:** 2026-12-28  
**Game Title:** King Simulator  
**Game URL Tested:** `http://200.200.200.126:8009/` *(loaded HTTP 200 OK; note that the prompt's closing line referenced `http://localhost:5173/`, which was not visited because the primary Game URL loaded cleanly)*  
**Game Version:** Not displayed in UI  
**Genre:** Top-down 2D pixel-art autonomous colony / kingdom management simulator

> [!NOTE]
> Testing was performed by interacting with the live running build in the browser (no source files were read or modified). Architecture observations in Section H are strictly based on observable runtime behavior (network responses, DOM structure, Web Worker execution, asset reporting, and layout/input behavior).

![King Simulator desktop view at 1280x800 after Session 1 testing](C:/Users/MPIbaoc/.gemini/antigravity/brain/4f5cbf9e-2295-4a09-beae-efa90ab3bc54/browser_evidence/168ba728-5d64-4a42-bb6a-c097b6ac268e/final_step_114.png)

---

### A. Testing Activities

- **Initial Load & Network Health:** Loaded `http://200.200.200.126:8009/`, checked network status (50/50 initial requests returned HTTP 200/304, 0 failed requests, no surfaced console errors), and documented initial layout behavior before and after viewport resize.
- **Menus, Panels & Controls Explored:**
  - Top HUD (`#hud`): date/time, `Pause`, `1x`, `3x`, `10x`, `New map`, `Seed`, `Food`, `Wood`, `Stone`, `Weather`, `Treasury`, `Food price`, `Homeless`, active construction status, and `Game menu`.
  - `Game menu`: `Save`, `Load my save`, `Continue (newest save)`, `Export to file` (`kingdom-save.json`, 88,083 bytes), `Import a file` (tested malformed JSON `{invalid json`), `Volume (0 mutes)` slider (`0` and `0.8`), and `Missing assets`.
  - Side panel (`#side`): `»`/`«` collapse toggle, `?` onboarding toggle (`"You rule, they work"`), `Citizens`, `Government`, `Realm`, and `History` tabs.
- **Gameplay Played (Seed 1, Y1 Spring 1 through Y1 Winter 3 — ~4 in-game seasons):**
  - Speed controls (`Pause`, `1x`, `3x`, `10x`, `Space` toggle, and untested/non-functional `1`/`2`/`3` speed hotkeys).
  - Map interactions: drag-panning, scroll-wheel zooming, clicking citizens on the map vs clicking buildings (school).
  - Economy & Autonomous Simulation: builders reducing `Homeless` from 9 → 5 → 1 → 0, autonomous guardpost (Y1 Spring 5) and school (Y1 Autumn 9) construction, forest regrowth from stumps into pines.
  - Citizen Inspection: individual stat views (`food`, `rest`, `health`, `happiness`, `Age`, `coins`, `Skill`, `Thefts`, marital status, `"Why they feel this way"` breakdown), child entries (`Theron`, `Elswyth`), and `Esc` back navigation.
  - Governance: `Income tax` increases (10% → 15% → 20% → 25%, 5-day cooldown), `Demands` (`Grant` / `Refuse`), `Decrees`, heir selection (`Cecily, 14`), `Officials`.
  - Diplomacy & Military: Varholm gifts (+30 relation), `Trade treaty`, buying 50 food (200 coins); Esk `Insult` confirmation flow, `Declare war`, battle win (45 → 35 strength), `Offer peace` (100 coins); Morrow war with 6 soldiers (70 → 60 → 50 strength), disbanding army to 0 soldiers and triggering treasury raids (Y1 Autumn 6 & Y1 Winter 1).
  - Map Reset: triggered `New map` (generated Seed 635604) and verified `Load my save` restored Seed 1.
- **Responsiveness & Edge Cases:** Tested viewports at `1280x800` (desktop), `768x1024` (tablet), and `390x844` (mobile portrait), plus rapid resize round-trip (`768x1024` → `1280x800`), malformed JSON import, and mid-cooldown demand grants.

---

### B. Player Experience Rating

| Category | Rating | Notes |
|---|---|---|
| Gameplay | 7/10 | Engaging autonomous colony loop with meaningful diplomacy, war, and economy consequences. |
| Controls | 5/10 | `Space`, pan, zoom, and map citizen clicks work; `«` expand ignores mouse clicks, side tabs are flaky, `1`/`2`/`3` hotkeys do nothing. |
| Game Mechanics | 6/10 | Rich interlocking systems, held back by non-functional `Refuse`, tax-cooldown demand conflict, theft spam, and hidden happiness penalty. |
| Difficulty & Balance | 6/10 | Disbanding the army meaningfully invites raids; poverty/theft convictions escalate too noisily in Year 1. |
| User Interface | 5/10 | Cohesive medieval palette, but broken initial layout before resize, wrapped HUD, clipped dropdown, raw keys, and unstyled scrollbar. |
| User Experience | 5/10 | Good breakdown panel and save/error handling; hurt by no `New map` confirmation, weak citizen list scannability, and stuck panel toggle. |
| Visual Design | 6/10 | Charming pixel-art aesthetic, but blocky biome edges, look-alike structures, no snow/night visuals, and ghosted doorway sprites. |
| Performance | 8/10 | Smooth Web Worker simulation at `10x` speed with 0 failed initial requests and no surfaced console errors. |
| Overall Enjoyment | 6/10 | Strong core fantasy and promising prototype; needs layout, input, and UX polish to shine. |

---

### C. Issues and Bugs Discovered

#### 1. Broken Initial Page Layout Until Window Resize
- **Severity:** Critical
- **Description:** On initial page load or reload, the entire layout collapses into a broken state until the browser window is manually resized.
- **Steps to Reproduce:** Open or reload `http://200.200.200.126:8009/` at `1123x984` or `1280x800` without triggering a window resize afterwards.
- **Expected Behavior:** Full-viewport canvas, horizontal top `#hud` bar, and visible right-hand `#side` panel immediately on load.
- **Actual Behavior:** `<html>`/`<body>` report `width: 0`, `#hud` collapses to `width: 24px` wrapping items vertically down the left edge (`x=12, y=101..742`), the canvas stays at `800x600`, and `#side` is completely hidden. Any viewport resize immediately fixes all three (`#hud` → `1280x46`, canvas → `1280x800`, `#side` → visible).
- **Suggested Solution:** Ensure CSS sets explicit `html, body { width: 100%; height: 100%; margin: 0; overflow: hidden; }` and trigger the layout/canvas sizing routine synchronously on mount (and via `ResizeObserver`) rather than relying solely on a `window` `resize` event.

#### 2. Mouse Clicks Ignored on `#side` Expand Button (`«`) & Intermittently Flaky on `#side` Tabs
- **Severity:** High
- **Description:** After collapsing the side panel, mouse clicks cannot reopen it, and switching between `Realm`/`History` tabs intermittently fails on click.
- **Steps to Reproduce:**
  1. Click `»` to collapse `#side`.
  2. Click `«` with the mouse (tested both paused and running).
  3. Repeat clicks on `Realm` and `History` tabs.
- **Expected Behavior:** Clicking `«` expands `#side`; every tab click switches immediately.
- **Actual Behavior:** Mouse clicks on `«` left `#side` permanently collapsed (`sideText: "«"`). Tab clicks intermittently left `aria-pressed="false"`. Activating the focused button via keyboard `Enter` succeeded.
- **Suggested Solution:** Audit pointer-event overlays, z-index stacking (especially canvas vs `#side` wrapper), and duplicate hidden DOM nodes (see Section H). Confirm click handlers aren't swallowed by a drag/pan handler or Preact re-render race during fast simulation ticks.

#### 3. `Refuse` Button on Citizen Demands Does Nothing
- **Severity:** High
- **Description:** Refusing an active demand in the `Government` tab produces no state change, dismissal, penalty, or history log.
- **Steps to Reproduce:** Open `Government` with active Demands (tested with `"7 people want action on poverty"` and `"25 people want action on taxes"`), then click `Refuse` (tested paused, running, mouse click, and `Enter`).
- **Expected Behavior:** The demand is dismissed/resolved as refused, applying the intended happiness/unrest consequence and recording an entry in `History`.
- **Actual Behavior:** Both Demand entries remain unchanged and nothing is logged.
- **Suggested Solution:** Verify the `Refuse` button action payload reaches the Web Worker handler, matches the demand ID schema, and updates both state and the event log.

#### 4. `Grant: lower tax to 10%` Demand Fails Silently During Tax Cooldown
- **Severity:** High
- **Description:** Granting a tax-lowering demand is blocked or fails inconsistently when the manual tax change cooldown is active.
- **Steps to Reproduce:** Raise income tax to `25%` (triggers 5-day cooldown). When citizens demand lowering tax to `10%`, click `Grant: lower tax to 10%` while `Wait 4 more day(s)` or `Wait 1 more day(s)` is displayed.
- **Expected Behavior:** Either royal demand grants bypass the manual cooldown and immediately set tax to `10%`, or the button is clearly disabled with a tooltip/reason explaining the cooldown.
- **Actual Behavior:** Tax remained at `25%` (in one case dismissing the demand temporarily without changing the tax rate, and later failing completely until the cooldown expired on Autumn 3).
- **Suggested Solution:** Separate royal decree/demand resolution from the player's manual tax adjustment cooldown, or guard the button with clear disabled state messaging.

#### 5. Raw Internal Keys Leaked in `History` Log
- **Severity:** Medium
- **Description:** Resolved demand group events display raw internal key strings instead of readable labels.
- **Steps to Reproduce:** Play through Spring–Autumn until demand groups resolve, then open the `History` tab.
- **Expected Behavior:** Friendly messages such as `"Resolved: housing demand"`.
- **Actual Behavior:** Logged raw strings: `Y1 Spring 3: Resolved: group: housing`, `Y1 Autumn 4: Resolved: group: taxes`, `Y1 Autumn 10: Resolved: group: poverty`.
- **Suggested Solution:** Map event/group keys through a display-label formatter before logging or rendering in `History`.

#### 6. Child Role Mismatch & Confusing Happiness Breakdown
- **Severity:** Medium
- **Description:** Child citizens are labeled `child` in the list but `unemployed` in their detail header.
- **Steps to Reproduce:** Open `Citizens` and click a child (`Theron, child` or `Elswyth, child`).
- **Expected Behavior:** Detail view displays `Theron, child` consistently.
- **Actual Behavior:** Detail header shows `Theron, unemployed` / `Elswyth, unemployed`, while `"Why they feel this way"` shows `A child: +10`.
- **Suggested Solution:** Use a shared role-display selector that prioritizes life-stage (`child`) over job status (`unemployed`).

#### 7. Theft Conviction Spam & Hidden Happiness Penalty
- **Severity:** Medium
- **Description:** Low-coin citizens generate massive duplicate-day theft conviction logs, and theft penalties do not appear in the citizen's happiness breakdown.
- **Steps to Reproduce:** Advance to Spring 7 / Summer / Autumn when several citizens have `0–5` coins, inspect `History`, and open a convicted citizen such as `Yara` (`Thefts 6`).
- **Expected Behavior:** Reasonable theft cooldowns/escalation per citizen and full transparency in `"Why they feel this way"`.
- **Actual Behavior:** Guards Yara and Zeb were convicted 6 times each on a single day (Y1 Spring 7), and Orla/Rosa/Wim/Sten/Tova spammed repeated convictions daily. Yara showed `happiness 7%` even though her visible breakdown entries summed to `+32.5`.
- **Suggested Solution:** Add a per-citizen theft cooldown or aggregate daily convictions into a single history summary, and expose the theft/conviction penalty inside `"Why they feel this way"`.

#### 8. `Missing assets` Reports Valid Loaded PNG Sprites Alongside Audio Keys
- **Severity:** Medium
- **Description:** The `Missing assets` list in `Game menu` grew from 26 → 27 → 29 entries and falsely included all 25 PNG sprites that loaded with HTTP 200 and render on canvas.
- **Steps to Reproduce:** Open `Game menu` → expand `Missing assets`.
- **Expected Behavior:** Only genuinely missing/failed assets (e.g., missing `.ogg` audio files like `sfx.building.complete`) are listed.
- **Actual Behavior:** All 25 PNG sprites were listed alongside missing audio keys (`sfx.building.complete: /assets/audio/sfx_building_complete.ogg`, `sfx.ui.click`, etc.).
- **Suggested Solution:** Fix the asset loader registration/reporting check so successfully loaded textures are cleared from the missing-asset registry; either ship the missing `.ogg` files or remove dead audio key references.

#### 9. HUD Wrapping & Left-Edge Clipping of `Game menu` Dropdown
- **Severity:** Low–Medium
- **Description:** Dynamic status text inside the `Game menu` button label (e.g. `Game menu: Saved (auto1)` or `Saved (manual)`) or long construction status text forces `Game menu` onto a second row on the left edge, clipping its right-aligned dropdown menu offscreen.
- **Steps to Reproduce:** Trigger a save or construction message at `1280x800` so `Game menu` wraps to row 2 at `x=0`, then click `Game menu`.
- **Expected Behavior:** `Game menu` stays pinned on a single stable HUD row, and its dropdown dynamically clamps inside the viewport bounds.
- **Actual Behavior:** Left portion of menu text is clipped offscreen (`"ort a file:"`, `"oose file"`, `"me (0 mutes)"`, `"issing assets (27)"`).
- **Suggested Solution:** Move save notifications out of the button label into a subtle toast/status badge, use fixed/flex-nowrap HUD layout with dropdown edge clamping (`left: 0` when near left edge or viewport collision check).

#### 10. Minor Issues (Low Severity)
- **HUD/Alert Homeless Count Desync:** Top HUD showed `Homeless 5` while `#side` alert still read `9 people have no home. Construction is under way with 3 builders.`
- **No `New map` Confirmation:** Clicking `New map` immediately destroys the active session (generating Seed 635604) with zero confirmation dialog.
- **No Visual Snow/Day-Night Feedback:** `Weather: snow` in Winter 1 rendered no snow particles or wintry tiles; `04:52` (seen in screenshot above) displays full midday brightness.
- **Stale Resize Gap:** Resizing from `768x1024` back to `1280x800` left `#side` at `y=96` while `#hud` shrunk to `height=71`, creating a 25px empty gap.
- **Mobile Panel Overlap:** At `390x844`, the fixed `323px` `#side` panel covers ~83% of the screen width and `#hud` consumes `156px` (~18.5% height), leaving only a `67px` vertical strip of map. The canvas bounding box stayed `1281x800`.

---

### D. Improvement Suggestions

1. **Gameplay**
   - **Clickable buildings & resource nodes:** Clicking the warehouse, school, guardpost, farms, or houses should inspect occupancy, output, upkeep, or assigned workers—players naturally expect this in colony sims.
   - **Speed hotkeys (`1`, `2`, `3`, `4` or `1`/`2`/`3`):** Since `Space` already toggles pause, binding number keys to `Pause`/`1x`/`3x`/`10x` makes macro management much smoother.
   - **Confirmation modal for `New map` (and destructive war/disband actions):** Prevents accidental loss of multi-season saves.
   - **Day/Night & Seasonal Atmosphere:** Subtle blue dawn/night tinting at `04:52`, falling snow particles in Winter, and rain streaks in storms will dramatically elevate immersion.

2. **UI/UX**
   - **Redesign Top HUD into scannable groups/pills:** Replace plain inline text (`Seed 1 Food 715 Wood 56 Stone 40 ...`) with icons, consistent tabular numerals (`font-variant-numeric: tabular-nums`), subtle pill dividers, and a compact clock/speed cluster so it stays cleanly on **1 single row** at `1280x800`.
   - **Upgrade `Citizens` list:** Add search/job filter chips, sortable columns, and compact inline indicators (tiny health/happiness bar or unhappy warning icon, coin count) so players can instantly spot the `"5 people grumbling about poverty"` without clicking through 25 rows.
   - **Keep `Government` tab on 1 line:** Replace wrapped `Government (1)` text with a small gold/red circular notification dot or inline badge.
   - **Update outdated microcopy:** Change `"Click a name, or a dot on the map."` to `"Click a name, or a citizen on the map."`
   - **Theme the scrollbar:** Style `#side`'s scrollbar to match the dark slate/gold theme instead of the stark default white OS scrollbar.
   - **Mobile/Tablet Drawer:** Convert `#side` into a bottom sheet or collapsible overlay drawer below `900px` width so the map remains playable on smaller screens.

3. **Visual Presentation**
   - **Biome transitions & props:** Soften the hard 90-degree rectangular edges between grass, dirt, and forest tiles with simple autotile edges, dirt paths connecting cottages to the warehouse, pebbles, flowers, and clearer stump silhouettes.
   - **Distinct building silhouettes:** Give the guardpost a tiny tower/flag/shield and the warehouse a sign/crates so players recognize civic structures at a glance without memorizing wall colors.
   - **Inspect doorway sprite transparency:** In the desktop screenshot, multiple citizens standing directly at cottage doorways appear semi-transparent/ghosted; clarify whether that represents "inside/exiting" (if so, add a subtle offset or hide/fade smoothly) or a rendering layering bug.

4. **Controls & Accessibility**
   - Fix `«` mouse click and tab flakiness so keyboard workarounds aren't required.
   - Add clear tooltips on locked/disabled actions (e.g., `Trade treaty` requirement, tax cooldown) and ARIA labels on icon-only controls (`»`, `«`, `?`).

5. **Performance & Balancing**
   - Tune poverty/theft rate so citizens don't trigger 6 convictions per day in Year 1; consider a progressive warning or jail/fine cooldown so the `History` tab remains readable.
   - Aggregate repetitive `History` entries (e.g., `"6 thefts recorded today"` or expandable day buckets) to prevent unbounded log bloat over multi-year saves.

---

### E. Positive Observations

- **Smooth Web Worker architecture:** Multi-season simulation at `10x` speed ran smoothly without UI lockups, crashes, or failed initial network requests.
- **Cohesive core theme:** The Georgia serif typography paired with dark slate/teal (`#14232b` / `#23343b`), gold borders (`#b8923f`), and cream text (`#f2ead3`) gives *King Simulator* a clear, charming medieval identity.
- **Strong autonomous colony loop:** Watching citizens farm, fish, mine, build housing, establish families, construct civic buildings, and regrow forests creates real "living town" appeal.
- **Meaningful risk/reward diplomacy:** Sending gifts → `Trade treaty`, buying emergency food, war strength attrition, and treasury raids when disbanding your army all tie together logically.
- **Transparent citizen breakdown:** `"Why they feel this way"` is an excellent colony-sim UX pattern (once the missing theft penalty is added).
- **Reliable Save/Export/Validation:** Manual save/load cleanly restores previous seeds, export outputs `kingdom-save.json` (88 KB), and invalid JSON import shows a friendly error message (`"That file is not a save"`).

---

### F. Overall Assessment

- **Overall Score:** **6.0 / 10** (Average across all 9 categories)
- **Current Quality Assessment:** Promising, genuinely playable early prototype with a solid autonomous simulation core and charming visual direction, currently held back by a **critical initial-load layout bug**, broken/flaky side-panel mouse interactions, two Demand system bugs (`Refuse` no-op and tax cooldown conflict), and UI polish gaps.
- **Biggest Strengths:** Smooth Web Worker simulation, rich interconnected kingdom systems, cohesive medieval palette, transparent citizen mood breakdown, and working save/export/error handling.
- **Biggest Weaknesses:** Broken pre-resize initial layout, unresponsive `«` expand button and flaky tabs, silent `Refuse` / cooldown-blocked `Grant` demand bugs, duplicate hidden DOM layer, and cluttered single-string HUD / citizen list.
- **Most Important Next Improvements:** Fix initial sizing on mount, remove/fix duplicate hidden DOM container and pointer-event swallowing on `#side`, make `Refuse` and `Grant` demands reliable, and tighten the HUD + `Citizens` list readability.

---

### G. Recommended Priorities

1. **Critical (Must fix immediately)**
   - Fix broken initial page layout (`width: 0` / `24px` `#hud` / hidden `#side`) that persists until window resize.
2. **High Priority (Significantly improves gameplay & usability)**
   - Fix mouse clicks ignored on `#side` expand button (`«`) and intermittent click failures on `Realm`/`History` tabs.
   - Fix non-functional `Refuse` button on citizen Demands.
   - Resolve `Grant: lower tax to 10%` conflict with the 5-day manual tax cooldown.
   - Investigate and remove/consolidate the duplicate hidden container in `<body>` (~37 duplicate hidden buttons and second `<summary>`).
   - Add a confirmation dialog before `New map` discards an active game.
3. **Medium Priority (Improves quality & polish)**
   - Replace raw `group:` keys in `History` with human-readable labels.
   - Fix child role header mismatch (`child` vs `unemployed`).
   - Reduce theft conviction spam and expose the theft penalty in `"Why they feel this way"`.
   - Fix `Missing assets` falsely flagging valid HTTP 200 PNG sprites; supply or clean up missing `.ogg` audio keys.
   - Keep `Game menu` on a single stable HUD row and clamp its dropdown inside the viewport.
   - Sync HUD `Homeless` count with the `#side` alert text and fix the 25px `#side` gap after tablet→desktop resize.
   - Redesign Top HUD with icons/separators and add search/filter/status bars to `Citizens`.
4. **Low Priority (Optional enhancements)**
   - Bind `1`/`2`/`3` speed hotkeys and allow inspecting buildings on map click.
   - Style the `#side` scrollbar to match the medieval theme, keep `Government` tab single-line, and update `"dot on the map"` copy.
   - Add responsive mobile/tablet drawer behavior below `900px`.
   - Add snow/rain/day-night visual effects, biome edge transitions, dirt paths, and distinct building silhouettes.

---

### H. Software & Architecture Observations (Black-Box)

- **Stack Observed:** Vite dev server serving Preact + Pixi.js + Web Worker (`sim.worker.ts`). Offloading simulation ticks to a Web Worker is a strong architectural choice that keeps rendering responsive at `10x`.
- **Duplicate Hidden DOM Tree:** Inspection of the rendered `<body>` revealed a hidden duplicate container holding ~37 duplicate hidden buttons and a second `<summary>` element. Besides breaking accessibility/screen-readers and strict DOM selectors, duplicate mounts can cause event-target confusion and extra memory/diffing overhead. Recommend confirming whether this is an unintended double render, CSS-hidden legacy view, or StrictMode/HMR leftover.
- **Asset Loader Registry:** `Missing assets` reports HTTP 200 PNG sprites alongside missing `.ogg` audio URLs, indicating the manifest/missing-tracker likely records keys prematurely or fails to clear loaded entries.
- **State Sync & Single Source of Truth:** Three symptoms point to minor state-sync/coupling issues: `Homeless` count desync between HUD and `#side` alert, `child` vs `unemployed` label divergence, and `#side`'s `y` offset lagging behind `#hud` height after resize. Centralizing derived display selectors and driving layout height purely with CSS flex/grid (instead of hardcoded resize-calculated pixel offsets) will eliminate these cleanly.
- **Save Serialization & Error Handling:** Exported save (`kingdom-save.json`, 88 KB) is compact, and malformed JSON import is caught gracefully without crashing—good defensive handling.

---

### I. Untested / Open Items for Session 2

- **Audio Playback:** Could not verify real audio output in the headless browser; missing `.ogg` SFX entries should be verified once assets are present.
- **Valid Save File Re-Import:** Tested export and malformed JSON rejection; re-importing the exported `kingdom-save.json` remains to be verified with staged upload input.
- **Long-Term Progression & Endgame:** Tested through Y1 Winter 3; monarch death/succession (heir `Cecily, 14`), settlement tier upgrade beyond `Hamlet`, late-game performance/memory at high population, and Game Over states should be tested in Session 2.
