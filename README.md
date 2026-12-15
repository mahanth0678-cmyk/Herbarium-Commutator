# Herbarium Commutator

A browser-based botanical-industrial puzzle platformer built with HTML, CSS, JavaScript, Canvas 2D, and Web Audio.

## Run

Open `index.html` in a modern browser. For localStorage and module-free stability, serve the folder with any static server:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Controls

| Action | Input |
|---|---|
| Move | A/D or Left/Right arrows |
| Jump | Space or Up arrow |
| Interact/rotate commutator | E or left-click |
| Restart | R |
| Pause/resume | Escape |
| Mute | M |
| Toggle debug overlay | F1 |
| Level skip (debug) | F2 |
| Invincibility (debug) | F3 |
| Collision boxes (debug) | F4 |
| Network state (debug) | F5 |

## Objective

Rotate commutators to power the electrical network, start linked rotors and mechanisms, avoid spores and hazards, cross unstable tiles, and restore the industrial exit door. Levels 1-5 are saved in `localStorage` as levels are unlocked.

## Balance Table

| Level | Move speed | Spore speed | Fragile tile time | Critical timer |
|---|---:|---:|---:|---:|
| 1 | 300 | 24 | 2.0 s | 25 s |
| 2 | 300 | 34 | 2.0 s | 20 s |
| 3 | 320 | 46 | 2.0 s | 18 s |
| 4 | 330 | 68 | 2.0 s | 12 s |
| 5 | 340 | 78 | 2.0 s | 10 s |

## Manual Test Checklist

- Canvas fills the window while preserving 1280x720 logical dimensions.
- FPS and state remain visible and stable near 60 FPS.
- Keyboard, mouse, pressed, held, and released states register correctly.
- Player accelerates, decelerates, jumps, coyote-jumps, and jump-buffers.
- Solid, one-way, and elevated surfaces have stable AABB collision.
- R restarts the current level without stale timers or network state.
- Escape pauses and resumes; pause freezes gameplay timers.
- Commutator E/click interaction rotates smoothly through every position.
- Network logs list all newly powered nodes after rotation.
- Green wires are active, red wires disconnected, and yellow wires disrupted.
- Rotors spin up and coast down smoothly.
- Elevators move with rotor power and carry the player.
- Fragile tiles collapse exactly 2 seconds after first contact.
- Leaving a fragile tile does not cancel its countdown.
- Spore clouds visibly disrupt wires and recover after leaving.
- Spore damage grants invulnerability, hazards fail health, and falling fails immediately.
- A required circuit dead beyond its timer triggers critical failure.
- Exit remains locked until every required circuit is active.
- Level-complete, pause, game-over, and victory screens work.
- HUD, hearts, rotor status, objective, countdown, and buttons update live.
- Mute toggles WebAudio; F1-F5 debug controls operate correctly.
- Window resize and localStorage unlocked-level persistence work.
