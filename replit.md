# Silicon Curator — AI Laptop Recommendation Platform

## Overview
A premium, production-grade AI-powered laptop recommendation web application for the Indian market. Uses Google Gemini AI for personalized recommendations, image generation, and chat. Fully functional in demo mode — no login required.

## Tech Stack
- **Frontend**: React 19 + TypeScript + Vite 6
- **Styling**: Tailwind CSS 4
- **AI**: Google Gemini 2.0 Flash (chat, recommendations, image generation, simulations)
- **Auth**: Firebase Google Sign-In (optional — demo mode works without login)
- **Database**: Firestore (chat history, user preferences for logged-in users)
- **Animations**: Motion (Framer Motion)

## Architecture
```
src/
  App.tsx          — Main app with all views and state management
  types.ts         — Shared TypeScript interfaces
  index.css        — Dark/Light mode theme system + animations
  firebase.ts      — Firebase initialization
  main.tsx         — Entry point
  services/
    geminiService.ts  — All Gemini AI interactions with offline fallbacks
  data/
    laptopsData.ts    — 39 laptop entries with local image paths
    mockData.ts       — Static laptop data for homepage sections
  lib/
    utils.ts          — Tailwind class utility
public/
  images/
    laptops/          — 50 local laptop images (5 real Apple JPEGs + 45 branded SVGs)
scripts/
  download-images.mjs    — Downloads real images from manufacturer CDNs, SVG fallback
  update-image-paths.mjs — Updates data files from image-mapping.json
```

## Key Features
- **Full Demo Mode** — all features work without login; banner shown on Home + Search tabs
- **Dark/Light mode** — toggle with localStorage persistence
- **Smart Filter Panel** — budget range, usage type, brand (Dell priority), RAM, GPU, portability slider
- **AI Recommendations** — weighted scoring with Dell boost, confidence score display
- **Auto-loaded Search** — search tab populates with local results on tab entry
- **Laptop Cards** — glow on Top Pick cards, insight chip, badges, favorites, compare
- **"Top 3 for You" Section** — highlighted cards for top 3 results in SearchView
- **Compare Feature** — side-by-side comparison of up to 3 laptops with offline verdict fallback
- **Case Simulations** — AI-generated real-world usage scenarios per laptop with offline fallbacks
- **Explain Like I'm 5** — simplified AI explanation of any laptop with offline fallback
- **Why This Laptop** — contextual AI reasoning for each recommendation with offline fallback
- **Price Drop Alerts** — mock notification system
- **Favorites/Bookmarks** — localStorage + Firestore for logged-in users
- **Search History** — tracked per session in localStorage
- **Premium Home Sections** — Trending, Best Under ₹50k, Best for Coding
- **AI Chat** — ChatGPT-style conversational laptop advisor with follow-up suggestion chips
- **Image Lab** — AI-generated laptop design visualizations

## CSS Animations (index.css)
- `top-pick-glow` — pulsing green border glow for top pick cards
- `shimmer` — horizontal shimmer sweep for skeletons
- `typing-dot` — staggered bounce for chat typing indicator
- `.card-top-pick` — glow border utility class
- `.insight-chip` — small insight badge below laptop card
- `.demo-banner` — demo mode indicator pill
- `.top-3-card` — highlighted card in search results

## AI Service Fallbacks (geminiService.ts)
All AI functions have offline fallbacks so the app works even without a Gemini API key:
- `generateCompareVerdict` — score-based offline verdict
- `generateWhyThisLaptop` — spec-based offline explanation
- `generateCaseSimulations` — GPU-aware canned simulations
- `generateELI5` — generic child-friendly explanation

## Configuration
- Port: 5000 (Vite dev server)
- Theme: Dark by default, light mode via `html.light` class
- Secrets required: `GEMINI_API_KEY`, Firebase config in `firebase-applet-config.json`

## Running
```bash
npm run dev   # Starts on port 5000
```
