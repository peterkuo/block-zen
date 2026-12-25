# Block Zen

**Live app:** https://peterkuo.github.io/block-zen/

A calm, offline-first 9×9 wooden block puzzle inspired by minimalist stationery and natural wood craft. Drag pieces from the tray onto the board to complete rows, columns, or 3×3 boxes with no timer and automatic local saving.

## Features

- **9×9 board with 3×3 box guides:** Subtle alternating paper-wood tint makes 3×3 clearing targets readable at a glance.
- **Zero-gravity clearing & combos:** Complete any full row, column, or 3×3 box—or several at once—to clear them immediately and build your Combo bonus.
- **Thumb-friendly touch drag:** Touch and pen drags lift each piece **40px upward** so your thumb never hides the placement preview. Tap-to-select + tap-to-place and keyboard arrow keys are also supported.
- **Endless & Daily modes:** Endless tracks your personal best across sessions; Daily generates a deterministic seeded block sequence from the current date.
- **No timer & auto-save:** Every placement, tray, score, combo, and single-step undo snapshot saves locally so locking your screen or closing the tab never loses progress.
- **Zero external runtime dependencies:** Works completely offline as a PWA or standalone `offline.html` download (`Ctrl+S` / `⌘S`).
- **18 languages:** English, Traditional Chinese, Simplified Chinese, Japanese, Korean, Spanish, Portuguese, French, German, Italian, Russian, Turkish, Arabic (RTL), Hindi, Bengali, Indonesian, Vietnamese, and Thai.

## Add to Home Screen

- **iPhone / iPad (Safari):** Open the live app, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** Open the live app, tap **⋮** → **Install** or **Add to Home screen**, then follow the prompts.

## Privacy & Analytics

- All board state, scores, undo history, and preferences stay strictly in your browser’s `localStorage`. Nothing is uploaded to any server.
- On the live GitHub Pages site only, page views are counted via GoatCounter (`https://taione.goatcounter.com/count`) using a fixed path (`/block-zen/`). URL parameters, hash fragments, scores, and offline usage are excluded.

## Development

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/smoke.mjs
node tools/preview.mjs
```

## Author & License

Created by **TaiOne** (sounds like Taiwan — hope these quiet little tools bring Taiwan a little closer to your heart).
Released under the [MIT License](LICENSE).
More apps: https://peterkuo.github.io/webApps/
