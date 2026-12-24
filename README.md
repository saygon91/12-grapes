# 12 Grapes: Find Love

<img src="images/icon.png" width="200" alt="A cartoon girl holding a green grape, red heart balloons around her">

A New Year mini-game for TikTok, made in Effect House with EffectHouse AI. It is based on the tradition of
eating twelve grapes at midnight, one for each month.

1. Open your mouth to start.
2. The clock chimes twelve times. Each chime drops a grape, and you catch it with your mouth.
3. Every catch puffs up your cheeks.
4. At the end a roulette runs over the months you caught and gives a playful prediction: the first letter
   of their name, the month and the place you will meet.

## How it works

All the game logic is in [`src/GrapeGame.ts`](src/GrapeGame.ts):

- **Mouth.** The distance between the lips is measured against the distance between the eyes, so the game
  works the same close to the camera and far from it.
- **Cheeks.** Each cheek is a small spring. Grapes go left and right in turn, and a cheek turned away
  from the camera is hidden smoothly.
- **Difficulty.** Grapes fall faster with every month. The chime interval, spread and cheek size are sliders
  in the editor.
- **Roulette.** It hops only over the months you caught and slows down before it stops.

## What is in this repository

The game script, the pictures (generated with AI) and the sounds (synthesized with ffmpeg).

The button, the gold text style and the scene file are not included: they rely on the Effect House library.
So this is code to read and reuse, not a project that opens in one click.
