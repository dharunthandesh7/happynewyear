# Our Little Universe – 2027 ♡

An immersive, playable 3D romantic New Year garden built with **React**, **Vite**, **TypeScript**, **Three.js**, **React Three Fiber**, **Drei**, **React Three Rapier**, **Postprocessing**, **Zustand**, and **Tailwind CSS**.

## ✨ Features

- **Cinematic Opening**: Midnight sky filled with drifting golden particles and a sweeping camera reveal gliding through a rose-covered floral arch toward two characters holding hands.
- **Rich Nighttime 3D Garden**:
  - Twinkling starfield sky shader & glowing full moon.
  - Vintage cast-iron street lamps with hanging fairy-light catenary strings and warm light pools.
  - Dense instanced flower beds (layered roses & daisies in red, pink, white, purple, and peach) and wind-swaying grass blades.
  - Curved rectangular stepping stone pathways & circular mosaic stone plaza with central flower bed.
  - Two animated reflective ponds with lily pads, lotus blooms & an arched wooden footbridge.
  - Floating fireflies & gently falling rose petals.
- **Adorable Articulated Couple**: Stylized adult-chibi boy & girl holding hands, expressive blinking eyes, smooth walk/run cycles, ground alignment, collision detection, and coordinated animations:
  - `1` Hug · `2` Kiss · `3` Propose (with opening ring box!) · `4` Dance · `5` Spin · `6` High Five · `7` Wave · `8` Fireworks
- **12 Monthly Memory Frames (2026)**: Physical rose-garlanded 3D photo frames placed around the garden with custom romantic illustrations included out of the box.
- **Special Pondside Bench**: Wooden platform beside the reflective pond framed by vintage lamps & overhead fairy lights, with the giant floral **2026** sculpture visible behind you.
- **Giant Floral 2026 → 2027 Countdown Finale**: Approach the central plaza and press `E` for a cinematic `3 — 2 — 1` countdown. At zero, the thousands of white flowers forming **2026** burst, swirl into a glowing vortex, and reform into vibrant red, pink, peach & gold **2027**, accompanied by sky fireworks, twin fountain sparks, rising hearts, a shower of rose petals, a warm embrace, and a typewriter love letter.
- **Built-in Web Audio Piano & Ambience**: Soft procedural romantic piano loop, night breeze/water ambience, footsteps, chimes & firework bursts — plus optional custom MP3 support.
- **Desktop & Mobile Controls**: WASD / Arrows + Mouse drag / wheel zoom + Shift run + `E` interact; virtual joystick + touch pinch/swipe + tap buttons on mobile.

## 🎨 How to Personalize

Everything is editable in one file: **`src/config/loveConfig.ts`**

- `boyName` & `girlName`: Your names.
- `websiteTitle`, `openingLines`, `openingSubtext`, `enterButtonText`
- `startingYear` & `celebrationYear` (defaults to `2026` → `2027`)
- `memories`: Replace each month's `caption` or `dateTag`.
- `loveLetterTitle`, `loveLetterBody`, `loveLetterSignOff`
- `musicPath`: Drop your MP3 into `public/audio/our-song.mp3` (if absent, the built-in romantic piano plays automatically!).

### Replace Photographs

Replace any image in **`public/memories/`** keeping the same filename:

```text
public/memories/
  january.jpg
  february.jpg
  march.jpg
  april.jpg
  may.jpg
  june.jpg
  july.jpg
  august.jpg
  september.jpg
  october.jpg
  november.jpg
  december.jpg
```

Recommended aspect ratio: **4:3 landscape** (e.g. `1200 × 900` px).

## 🚀 Local Development

```bash
npm install
npm run dev
```

## 📦 Production Build & Vercel Deployment

```bash
npm run build
npm run preview
```

This repository includes `vercel.json` and is ready to deploy directly to Vercel by importing the repository or running `npx vercel --prod`.
