<div align="center">

<img src="./public/assets/brand/afripop-logo.webp" alt="AfriPop Kenyan Craft Sodas" width="220" />

# AfriPop — Kenyan Craft Sodas

**Interactive 5-flavour product hero showcase built with React, TypeScript, Tailwind CSS, and GSAP.**

[![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15-0AE448?style=flat-square&logo=greensock&logoColor=0B1011)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)

[Overview](#overview) · [The 5 Flavours](#the-5-flavours) · [Key Features](#key-features) · [Quick Start](#quick-start) · [Swapping Assets](#swapping-flavour-assets) · [Structure](#project-structure)

</div>

---

## Overview

**AfriPop** is a full-viewport landing hero for a Kenyan-owned craft soda brand featuring five signature drinks: **Cola**, **Orange**, **Ginger**, **Lemon Lime**, and **Blackcurrant**.

Each flavour transforms the entire stage with a custom pastel colour system, radial spotlight separation, oversized display typography behind a centred chilled bottle, layered botanical cutouts across three depth planes, and interactive shopping bag and registration flows.

---

## The 5 Flavours

Every palette is tuned for visual warmth and verified for **WCAG AA (`>= 4.5:1`)** text contrast across both the flat background and radial bottle glow.

| # | Flavour | Theme | Tagline | Background | Spotlight Glow | Ink |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| `01` | **Cola** | `Rebuild` | Kenyan owned. Bold, classic, unapologetically African. | ![](https://img.shields.io/badge/%23D68C78-D68C78?style=flat-square) | ![](https://img.shields.io/badge/%23F4C8B8-F4C8B8?style=flat-square) | ![](https://img.shields.io/badge/%23461810-461810?style=flat-square) |
| `02` | **Orange** | `Rejoice` | Bring the light. Taste the warmth of African sunshine. | ![](https://img.shields.io/badge/%23F4C28C-F4C28C?style=flat-square) | ![](https://img.shields.io/badge/%23FFE4C2-FFE4C2?style=flat-square) | ![](https://img.shields.io/badge/%235A2A06-5A2A06?style=flat-square) |
| `03` | **Ginger** | `Reignite` | Rooted in heritage. The fire inside of us. | ![](https://img.shields.io/badge/%23DFB68F-DFB68F?style=flat-square) | ![](https://img.shields.io/badge/%23F8DFC2-F8DFC2?style=flat-square) | ![](https://img.shields.io/badge/%234A270B-4A270B?style=flat-square) |
| `04` | **Lemon Lime** | `Refresh` | So cool. So fresh. So bright. | ![](https://img.shields.io/badge/%23B4D58A-B4D58A?style=flat-square) | ![](https://img.shields.io/badge/%23E8F7CF-E8F7CF?style=flat-square) | ![](https://img.shields.io/badge/%231B3B14-1B3B14?style=flat-square) |
| `05` | **Blackcurrant** | `Reimagine` | Creative. Bold. Unexpected. Feel the hype. | ![](https://img.shields.io/badge/%23C2B0DC-C2B0DC?style=flat-square) | ![](https://img.shields.io/badge/%23E4D8F5-E4D8F5?style=flat-square) | ![](https://img.shields.io/badge/%232D194A-2D194A?style=flat-square) |

---

## Key Features

- **GSAP Choreographed Transitions** — Smoothly slides and rotates outgoing and incoming bottles simultaneously, paired with staggered letter-by-letter display reveals, staggered ingredient entrances, and `@property` colour crossfades.
- **60fps Cursor Parallax & Idle Float** — Single `requestAnimationFrame` loop combining eased-lerp pointer tracking and independent sine-wave float/sway per cutout across **far**, **mid**, and **near (depth-of-field blurred)** planes while keeping the bottle anchored (`depth: 0.08`).
- **Depth & Atmospheric Lighting** — Radial bottle spotlight, subtle rim halo, two-layer contact shadows, dynamic ground shadows on lower floating ingredients, and a lightweight tiled film grain overlay.
- **Balanced Giant Typography** — Uniform horizontal sizing in self-hosted **Baloo 2 ExtraBold** + **Poppins**, including a CSS Grid split (`Lemon` / `Lime`) that frames the centred Lemon Lime bottle cleanly without overlap.
- **Interactive Shopping & Account Modals** — Native `<dialog>` flows for flavour bottle selection (`Shop Now`), live quantity bag controls (`KES 80 / 300 ml PET`), and community registration.
- **Accessible & Responsive (`360px` – `1440px+`)** — Full keyboard navigation, touch swipe & `deviceorientation` tilt support, `prefers-reduced-motion` compliance, `aria-live` flavour announcements, sliding nav indicator, and curated 4-cutout mobile framing at `<= 768px`.

### Controls

| Input | Action |
| :--- | :--- |
| **Header Flavour Tabs** | Jump directly to any flavour with sliding underline tracking |
| **`←` / `→` Buttons or Arrow Keys** | Cycle between previous and next flavours |
| **Horizontal Swipe** | Switch flavours on touchscreens |
| **Mouse Move / Device Tilt** | Drive 3-layer depth parallax |
| **`Shop Now` / Bag / `Register`** | Open bottle selector, shopping bag, or community signup modal |

---

## Quick Start

### Prerequisites

- **Node.js** `20+`
- **npm** `10+`

### Installation & Scripts

```bash
# 1. Install dependencies
npm install

# 2. Start local development server on http://localhost:3000
npm run dev
```

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server (`0.0.0.0:3000`) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run strict TypeScript typechecking (`tsc --noEmit`) |
| `npx tsx --test src/blendy.test.ts` | Run unit tests for contrast, copy, layout math, and asset integrity |

---

## Swapping Flavour Assets

All product bottles and floating ingredient cutouts are organized per flavour under `public/assets/flavours/` as transparent `.webp` files so studio photography swaps require zero component changes:

<details>
<summary><strong>View full asset inventory (28 flavour files + brand logo & grain)</strong></summary>

```text
public/assets/
├── brand/
│   └── afripop-logo.webp
├── grain.png
└── flavours/
    ├── cola/
    │   ├── bottle.webp
    │   ├── cinnamon-stick.webp
    │   ├── cola-droplets.webp
    │   ├── ice-cube-1.webp
    │   ├── ice-cube-2.webp
    │   ├── kola-nut-1.webp
    │   └── kola-nut-2.webp
    ├── orange/
    │   ├── bottle.webp
    │   ├── orange-droplets.webp
    │   ├── orange-leaf.webp
    │   ├── orange-slice.webp
    │   └── orange-wedge.webp
    ├── ginger/
    │   ├── bottle.webp
    │   ├── ginger-root-1.webp
    │   ├── ginger-root-2.webp
    │   ├── ginger-splash.webp
    │   ├── ice-cube.webp
    │   └── star-anise.webp
    ├── lemon-lime/
    │   ├── bottle.webp
    │   ├── lemon-slice.webp
    │   ├── lemon-wedge.webp
    │   ├── lime-slice.webp
    │   └── mint-leaf.webp
    └── blackcurrant/
        ├── bottle.webp
        ├── blackcurrant-cluster.webp
        ├── blackcurrant-halved.webp
        ├── blackcurrant-leaf.webp
        └── blackcurrant-single.webp
```

> **Tip:** If replacement bottle images have different transparent margins, update `bottleBox` (`[minX, minY, contentW, contentH]`) or individual cutout `x` / `y` / `size` values inside `src/data/flavours.ts`.

</details>

---

## Project Structure

```text
.
├── index.html                    # Entry HTML & social meta tags
├── package.json                  # Scripts and dependencies (React 19, GSAP, Tailwind v4)
├── public/
│   └── assets/                   # Self-contained brand logo, grain texture, and flavour cutouts
└── src/
    ├── App.tsx                   # Flavour state, keyboard shortcuts, and CSS theme variables
    ├── main.tsx                  # App mount + self-hosted fonts import
    ├── fonts.css                 # Local Poppins & Baloo 2 ExtraBold @font-face declarations
    ├── index.css                 # @property colour transitions, spotlight glow, grain, & typography styles
    ├── blendy.test.ts            # Node test suite (WCAG AA contrast, layout math, asset checks)
    ├── components/
    │   ├── HeaderNav.tsx         # Logo, flavour tabs + sliding indicator, bag badge, Register trigger
    │   ├── FlavourStage.tsx      # Hero stage, GSAP transitions, split display word, 60fps parallax loop
    │   └── ActionModal.tsx       # Native <dialog> modals for Shop Now, Shopping Bag, and Register
    ├── data/
    │   └── flavours.ts           # Palette tokens, copy, bottle crop boxes, and 8 cutouts per flavour
    └── utils/
        └── heroMath.ts           # Pure layout scaling, crop geometry, lerp, shadow, and contrast helpers
```

---

<div align="center">

Crafted with warmth and bold Kenyan flavour.

</div>
