# Tower and impact audition

On prototype/tower-audio, run npm ci, then npm run in-turn -- scripts/tune/towers/run.mjs
and node scripts/tune/towers/listen.mjs. Open http://127.0.0.1:5442/ in Chrome.

A uses the game effects. B layers new details over the current synthesized effects.
C models the shaft, rope, wood, hide and pebbles. D uses playful bends and bouncing percussion.
E uses wind turbulence, wood under tension, a damped impact and bouncing chips. Press 1 through 6 to choose a clip. A through E change the sound. Space pauses or resumes.
Pick saves a choice in this browser only.

The first four clips play three throws or impacts with the same pitch changes across sets.
Volley is staged. Battle uses the final wave simulation at triple speed with 30 towers.
The renderer also checks 12 towers. Each new take targets the original loudness within
a peak cap of 0.655. The refined crash comes out about 1.2 dB quieter.
Only the four named effects vary in battle. The preview does not change the game.
