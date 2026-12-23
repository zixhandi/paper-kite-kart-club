# Paper Kite Kart Club — dossier notes

Top-down kart racer, whole circuit on one screen: Kite Meadow Circuit
(harbour pond infield, lighthouse, grandstand, paper kites), six karts
on a staggered grid behind a chequered start/finish line, 3 laps.
Player starts 6th; five AI rivals follow personal racing lines with
overtaking, curvature braking, item brains and mild rubber-banding.
? crates in rows across the track draw position-weighted items:
Chili Boost (flames, +speed), Bubble Shield (blocks a hit, shoves),
Paper Dart (homing, spins the kart ahead). Countdown lights with a
rev-start boost, drift, off-track grass slowdown, kart contact,
live lap/position/standings/item/speed HUD, confetti finish and a
results board with gaps. Synthesized WebAudio engine + effects.
Keyboard (arrows/WASD, Shift, Space, P/M/R) and mouse (buttons, or
hold-to-steer toward the pointer). Fully offline static files.
Self-test: headless full races on 3 seeds all finish (default seed
P1 in 44.7s, best lap 13.9s, items picked up/used, hits taken);
item unit checks pass; node main.ts writes dossier.json.
Screenshots are the game's own ?shot= poses rendered to JPEG.
