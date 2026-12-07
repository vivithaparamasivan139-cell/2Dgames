# G1132: Herbarium Planisphere

A 2D HTML5 Canvas botanical puzzle-action game set inside tidal glass conservatories. Control pressed-flora planisphere networks to reveal star constellations that open sky portals as tide currents reverse between **Ebb** and **Flood** intervals, timing every adjustment around **spore-drift contamination**.

## Conservatory Levels

1. **The Seedbed Atrium** — Controlled tutorial conservatory; master single-ring planisphere alignment before spore-drift cycling begins.
2. **The Ebb-Flow Arcade** — Active reversing **Ebb ↔ Flood** tidal sluices and tide-riding spore-drift wisps.
3. **The Twin-Gear Solarium** — Two-ring concentric planispheres, one-way brass gear coupling, and pulsing spore vents.
4. **The Tidal Astrolabe Gallery** — Phase-locked constellations (Flood-only & Ebb-only dials) and pursuing Hunter Spore-Motes.
5. **The Overgrown Orrery** — Multi-ring coupled tide dials, orbiting spore-cyclones, and spore-haze dial slowing.
6. **The Zenith Conservatory (Final Boss)** — Shatter the **Mycelial Apex**'s 4 Blight Shields by aligning all 4 Zenith Planispheres across reversing tides to open the Grand Sky Portal.

## Controls

- **Desktop:** `WASD` / `Arrow Keys` move • `Q` / `E` or `Z` / `X` spin planisphere • `Space` / `F` switch inner/outer ring • `P` / `Esc` pause • `R` quick restart • `M` mute audio • Mouse drag directly on nearby dials.
- **Android / Touch:** Virtual left thumbstick moves • `⟲` / `⟳` spin dial • `RING` switches inner/outer ring • Direct touch-drag on nearby dials.

## Running & Testing

```bash
# Start built-in zero-dependency static server
node server.mjs

# Run automated 6-level engine & geometry test suite
node tests/verify_game.mjs
```

Open `http://localhost:4173` in Chrome/Edge or on Android Chrome over the same Wi-Fi, or open `index.html` directly.

## Android & GitHub Pages

- **Android PWA:** Open the served URL in Android Chrome and tap **Add to Home screen** to install it as a standalone fullscreen app with touch controls (`manifest.json`).
- **GitHub Pages:** Enable **Settings → Pages → Deploy from `main` branch** in your GitHub repository to host the game directly with zero build step.
