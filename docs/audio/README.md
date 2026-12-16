# Music recordings

Background music for Nightclubbing, made in code with the Web Audio API (`src/audio/`). These are 28-second offline recordings, mono, 22.05 kHz, 16-bit WAV.

| File | Style | Tempo | First variation change |
| :--- | :--- | :---: | :--- |
| [house.wav](house.wav) | House | 124 BPM | about 15.5 s |
| [techno.wav](techno.wav) | Techno | 132 BPM | about 14.5 s |
| [disco.wav](disco.wav) | Disco | 118 BPM | about 16.3 s |
| [dnb.wav](dnb.wav) | Drum and bass | 174 BPM | about 11 s, and again near 22 s |
| [hiphop.wav](hiphop.wav) | Hip hop | 90 BPM | about 21.3 s |
| [minimal.wav](minimal.wav) | Minimal | 124 BPM | about 15.5 s |
| [trance.wav](trance.wav) | Trance and hard dance | 138 BPM | about 13.9 s |

Each recording raises the crowd intensity from 0.15 to 1 over its first 20 seconds or so, so you hear layers come in: drums and bass first, then hats, chords, lead and extra percussion. Each style has three 8-bar variations that rotate through the night.

In the game, the music is the style booked on the pre-night screen. On the music step, tapping a style plays a 4-bar loop of it at full intensity, switching at once; the loop stops when the player moves on to the door policy or goes back. The music is sound only and never changes the night's numbers. It starts after the player's first tap (phones block sound before one), gets busier as the room fills, stops at closing or a police shutdown, and has a Music on/off button over the scene that is remembered in this browser.

## Listening live

Run `pnpm dev` and open `/audio-demo.html` (on a phone on the same wifi, use the Network address Vite prints). Tap a style, move the intensity slider, and use "Download 28 s WAV" to export a new recording. The page is dev only; `pnpm build` leaves it out.

## CPU

Measured offline in Chrome on an Apple M4: 30 seconds at 22.05 kHz renders 45 to 111 times faster than real time (disco at full crowd is the heaviest, about 2% of one core). The live player runs at 22.05 kHz where the browser allows it. Not yet measured on a phone.
