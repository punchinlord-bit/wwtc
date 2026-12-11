# The Black Pearl — Wrath of the Kraken: handoff

A cinematic Bitcoin battle chart. The Black Pearl (bullish) and the Kraken (bearish) fight over the Kalshi 15-minute strike, which is called **the Battle Line**. A stable, strike-centred price chart sits below the battle. The battle reacts to where the price sits; the chart only ever shows raw observations.

**This build is not live.** It was made as a standalone web page, and the page sandbox blocks all outside connections. The reference price, the Coinbase Ghost Trail and the Kalshi contract are all **simulated**, and the page says so everywhere: the header badge, the stats subtitles, the legend and the footer. It was not built inside your repository; I had no access to it.

## Embeddable panel (`panel.html`)

`panel.html` is the battle scene and the chart only, for dropping into a multi-panel layout. It fills whatever box it's given: an iframe, a flex cell, or a desktop window pane. It loads `data.js`, `battle.js`, `scene.js`, `chart.js` and `panel.js`, and does not load `ui.js` or `audio.js`.

- Inside the scene: a compact readout (reference, line, distance, clock), the battle state, and SIM / FINAL STAND / PROXY / REPLAY chips.
- Toolbar: Line or Candles, interval, Contract or History, Ghost Trail, Flow, Lock, Reset.
- Under the price pane is a **Distance to the Line** flow strip on the same clock. Each bar is one observation's distance from its own contract's strike: teal above the line, crimson below.
- A draggable divider (keyboard arrows also work; double-click resets it) trades scene height for chart height. The position is remembered per viewer.
- Tested at 990×530 (the panel size in your screenshot), 620×420 and 1400×800.

## Files

| File | Role |
|---|---|
| `index.html` | Layout and styles: header, instruments, scene, chart, advantage gauge, contract strip, drawers |
| `js/data.js` | **Financial data engine.** Runs on its own 100 ms timer. Holds the 1-second ticks `{t, ref, cb}` and the contract lifecycle (open → closed → settled). Contains `SimFeed`, which is the part to swap out for real adapters |
| `js/battle.js` | **Battle state engine.** Reads market data, never writes it. Uses volatility-scaled distance (z), hysteresis, a 4 s minimum hold, event cooldowns, settlement sequences, stale-feed detection, proxy mode and the replay clock |
| `js/scene.js` | **Cinematic renderer** (Canvas 2D in layers, with its own animation loop): sky, clouds, moon, sea, underwater cut-away, Kraken body and 8 tentacle rigs, ship, 12 crew, cannons, particles, fog, rain and lightning. Quality adapts to frame rate |
| `js/chart.js` | **Price chart** with its own draw loop. Strike-centred scale that only expands, locked scale, manual zoom, panning, crosshair inspection, line mode and candles (5 s–15 min) |
| `js/audio.js` | Optional sound, synthesised with Web Audio (no audio files). Muted by default; sounds are triggered by events, with cooldowns |
| `js/ui.js` | Instruments, modes, drawers and the Battle Chronicle replay |
| `panel.html` + `js/panel.js` | The embeddable scene-plus-chart panel |
| `tests/engine.test.js` | Headless engine tests: `node tests/engine.test.js` |

## Guarantees built in (keep these)

- The ship never moves with the price; it only rocks with the waves. The chart never rotates, never zooms on its own and never smooths data. Per-pixel min/max decimation keeps every extreme visible.
- The axis is centred on the strike. It eases outward when the price nears the edge and resets only at a new contract or when the user presses Reset. With the scale locked, a price that goes off scale shows an arrow and a label instead of disappearing.
- The battle uses distance ÷ 60 s volatility, with thresholds of 0.6σ (advantage) and 2.2σ (dominance). Both can be changed in Captain's Orders. There is a ±0.15σ hysteresis band and a 4 s minimum before the state can change.
- Market events use real momentum: a 10 s move greater than 1.9σ fires a volley or an attack, with a 4.5 s cooldown. A strike crossing of at least 0.5σ fires a reversal. Between events, the animation adds visual-only pressure; it never feeds back into the data.
- Victory or defeat comes **only from the contract's settlement**, never from the last displayed price. While a closed contract is pending, the scene shows "THE FINAL RECKONING AWAITS". The next contract's chart is live the whole time.
- If the reference feed has no value for 5 s, the scene shows "THE SEAS HAVE GONE SILENT", keeps the last valid observation and stops market-driven events. A proxy battle on Coinbase only runs if the user opts in, and it is labelled as a proxy.
- The advantage gauge shows the exact price position. It never shows an invented chance of winning. The YES and NO quotes in the footer are simulated contract prices, labelled as such.

## Hooking up real data (the work left to do)

1. **Kalshi:** discover the active market in the BTC 15-minute series. The prompt expects the series `KXBTC15M`; **I have not verified this ticker format or the settlement rules.** From the market, map strike, open and close times, status, YES/NO bid and ask, last price, volume, settlement value and result into the `D.markets` objects. Then emit `open`, `close` and `settle` the same way `data.js` does.
2. **Official reference (CF Benchmarks BRTI):** put it in `ref`, but only if your existing infrastructure is licensed for it. If it isn't, leave `ref` null and use the explicitly labelled proxy mode. Never substitute Coinbase silently.
3. **Coinbase BTC-USD:** put it in `cb`, taken from your existing backend stream. Use the existing endpoints (`/api/candles`, `/api/market-summary`, `/api/btc-15m/telemetry`) instead of opening new connections from the browser.
4. Replace `D.now()` with server-synchronised time, and set the battle clock from the official close timestamp.
5. Do not connect any of this to the Shark, Whale-Shark, Quartermaster or Kraken trading bots. The cinematic Kraken is visual only.

## Modes and controls

- **Modes:** Cinematic, Tactical (smaller scene, larger chart, plus σ, momentum, z, Trail − Ref and FPS) and Pure chart. Switching mode keeps the data and history.
- **Chart:** Line or Candles; Active contract or History view; toggles for Reference and Ghost Trail; Lock scale; zoom with + and −; Reset view; Fullscreen. Scroll over the plot to zoom time, scroll or drag on the price axis to zoom price, drag to pan, and double-click to reset.
- **Battle Chronicle:** a replay of any settled battle at 1×, 2×, 5× or 10×, with pause and scrubbing. Replays are labelled REPLAY, and the result stays hidden until the replay reaches the close.
- **Dev simulation** (in Captain's Orders, clearly labelled): bull surge, bear surge, chop at the line, strong reversal, stall reference, drop Ghost Trail, jump to the final 20 s, and 1×/5×/20× speed.

## Art: what is temporary

All artwork is **procedural Canvas 2D drawing done by me**: the ship, the crew, the Kraken's body texture, the tentacles, the sky and the water. It works, it animates independently and it reacts to the battle states. It is **not** the premium painted, game-studio art in your reference images, and it should not be treated as final. To reach that level:

- `assets/wrath-of-the-kraken/ship/`: a painted galleon (about 2400×1800, transparent PNG or WebP) split into hull, 3 masts, 9 sails (each with 3 damage states), flag, lanterns and gunport lids. Anchor point: the waterline centre.
- `crew/`: a Spine or sprite-sheet rig for each role (captain, first mate, gunners, defenders, rope puller, repairer, lookout, climber). Animations needed: idle, run, slash, guard, load, fire, duck, pull, hammer, cheer, point, look, climb. 12–24 frames each, about 256 px tall.
- `kraken/`: a painted head and mantle (about 2000×1500) with separate eye and maw layers. `tentacles/`: a skin texture strip and a sucker texture, used for mesh deformation along the existing rig (48 points per arm).
- `environments/`, `ocean/` and `effects/`: cloud layers, a wave normal map, and sprite sheets for smoke, muzzle flash, splash and debris.
- `audio/`: original or licensed ocean, thunder, cannon, growl, clash and bell sounds, plus victory and defeat stings. These replace the synthesised placeholders.

`scene.js` is laid out so each drawing function (`drawShip`, `person`, `drawKrakenBody`, `drawTentacle`, `drawSkyAndSea`) can be swapped for sprite or mesh drawing without changing the battle engine. For production quality, the recommended route is still PixiJS or WebGL for the scene and Lightweight Charts for the chart.

## Tested

- `node tests/engine.test.js` (13 checks, all passing): backfill, 1-second timestamps, settlement correctness, aligned 15-minute windows, bear and bull states, hysteresis under chop, stale-feed silence with no invented values, pending settlement, Final Reckoning, and rollover to the next contract.
- Browser check in headless Chromium at 1440×900, 1600×900 and 390×844, with no console errors: every state, Tactical and Pure modes, candles, crosshair, stall, settlement, Chronicle and replay. Headless frame rate was about 40–55 FPS on software rendering.

## Known limitations

- There are no live feeds, so everything is simulated (see above).
- The settlement rule in the simulation (the average of the last 60 s) is a placeholder. Use Kalshi's official result.
- Volume is disabled because the simulation has no reference volume.
- Fullscreen may be blocked inside some embedded viewers.
