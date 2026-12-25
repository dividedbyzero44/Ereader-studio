# AGENTS.md — Ereader Studio

Instructions and architecture guide for coding agents working in **Ereader Studio** (`ereader-studio`), a 100% client-side browser studio that converts files, makes wallpapers and builds font packs for e-ink readers.

- **Live App:** https://dividedbyzero44.github.io/ereader-studio/
- **Repository:** https://github.com/dividedbyzero44/ereader-studio
- **Stack:** React 19, TypeScript 5.8 (strict), Vite 6 (`base: './'`), Tailwind CSS v4 (`@tailwindcss/vite`), `pdfjs-dist`, `jszip`, `opentype.js`, `lucide-react`, Vitest 3.

---

## Commands

```powershell
# Start local dev server
npm run dev

# Typecheck
npx tsc --noEmit

# Run all unit tests (12 files / 60 tests)
npm test -- --run

# Production build (outputs to dist/)
npm run build

# Build and publish dist/ to the gh-pages branch
npm run deploy
```

> **Windows PATH note:** If `cmd.exe` subshells fail to locate `node` due to malformed quotes in system `PATH`, clean quotes and prepend `C:\Program Files\nodejs` before running npm/vite scripts. Always run `git pull --rebase origin main` before pushing `main` in case files (such as `README.md` or `LICENSE`) were edited directly on GitHub.

---

## Architecture Overview

The app has three tools, chosen in the header (`src/App.tsx`): **Convert files**, **Wallpaper** and **Font pack**. All three stay mounted (switched with `hidden`), so changing the tool never loses files or framing. The reader (and, for the Metalio, its firmware) is one choice in `App.tsx`, shared by the first two tools.

### 1. Pure TypeScript Encoders & Processors (`src/lib/`, no DOM required)
Keep these modules pure so Vitest can test them directly in Node:

- `src/lib/xtcEncoder.ts` — Little-Endian binary encoder, decoder (`decodeXtcPage`), and container parser (`parseXtcContainer`) for `.xtc` (1-bit `XTG`) and `.xtch` (2-bit 4-level grayscale `XTH`).
- `src/lib/pngEncoder.ts` — Compact true-grayscale PNG (Color Type 0: `1`, `2`, `4`, or `8`-bit) encoder using Web `CompressionStream('deflate')` with CRC-32 verification and uncompressed zlib fallback.
- `src/lib/bmpEncoder.ts` — Uncompressed Windows BMP encoder (`24bit` BGR, `8bit` grayscale indexed, `1bit` monochrome indexed) with 4-byte padded bottom-up scanlines.
- `src/lib/epubEncoder.ts` — Fixed-Layout EPUB 3 (`pre-paginated`) builder with uncompressed first `mimetype`, KCC-compatible comic metadata (`fixed-layout`, `original-resolution`, `book-type: comic`, `zero-margin`, `zero-gutter`), and chapter TOC (`nav.xhtml` + `toc.ncx`).
- `src/lib/epubParser.ts` — Pure-TS EPUB classifier (`comic` vs `reflowable`) and `repackReflowableEpub` for editing reflowable text EPUB metadata, reading direction, and spine chapter order without modifying chapter XHTML/CSS/fonts.
- `src/lib/imageProcessing.ts` — `detectCropBounds`, `applyAutoLevels`, `applyToneAdjustments`, `applyUnsharpMask`, `applyDithering` (`none`, `floyd-steinberg`, `atkinson`, `sierra-lite`, `ordered` across 2/4/16/256 levels), and `processImageBuffer`.
- `src/lib/pageSplitter.ts` — Target-device framing (`getTargetFrameDimensions`), wide-spread detection (RTL/LTR), `none`/`half`/`thirds` overlap slicing, Webtoon long-strip slicing, Keep Cover Portrait, and Landscape `cw90`/`ccw90`/`none` rotation.
- `src/lib/readerRules.ts` — **The only place that knows which format belongs to which reader.** `ownFormat` / `formatsForReader` (Metalio with Skelfih Reader → EPUB, Metalio with stock firmware and Xteink → `.xtch`, all others → EPUB), `formatProblem`, `convertibleDocuments`, `isTextBook`, `isExactCopy`.
- `src/lib/conversionQueue.ts` — `runConversionQueue` calls `runConversionBatch` once per file, so a damaged file or Cancel never costs the finished files.
- `src/lib/fileIntake.ts`, `src/lib/pageCounts.ts` — Sorting dropped files, page ranges, plain error texts, unique names in a `.zip`; how many pages come out.
- `src/lib/fontPackEncoder.ts`, `fontPackLayout.ts`, `fontCharsets.ts` — The `.sfont` format (identical to the e-reader's `reader_font_pack.cc`), its size math and the letter sets. `LARGE_SIZE_BYTES` is measured on the e-reader and lives only there.
- `src/lib/wallpaperProcessor.ts` — `computeWallpaperDrawRect` (Fit/Fill/Stretch + 3×3 Align + Zoom/Pan), `processWallpaperPixels` (Grayscale & per-channel Colour with `keepOriginalTone`), preview-only `applyEinkSimulation`, and BMP/PNG export.

### 2. Browser Loaders, Pipeline & UI
- `src/constants/devices.ts` — Target device presets. **Metalio E-Ink 4 Plus** (`ED047TC2_1216`, portrait UI `684×1216` / native `1216×684`, 4.7", 297 PPI) is the first and default preset, followed by Xteink X4/X3, Boox Palma, Kindle Paperwhite, Kobo Clara/Libra, and Custom Display.
- `src/lib/documentLoader.ts` — Unified loader for `.pdf` (`pdfjs-dist` with local `?url` worker), `.cbz`/`.zip` (with `extractSubfolderChapters` TOC detection), raw image bundles (`loadRawImageFiles`), `.epub` (comic or reflowable), and `.xtc`/`.xtch`.
- `src/lib/conversionPipeline.ts` — Orchestrates batch conversion, lossless `.xtc`/`.xtch` → `.epub` passthrough, reflowable EPUB repacking, Comic EPUB Profile rendering (`eink-16gray`, `eink-4gray`, `eink-1bit`, `full-color`), and live progress previews.
- `src/lib/fontRasterizer.ts`, `fontSample.ts`, `download.ts` — Drawing a font into a pack, drawing the sample from the finished pack, offering a file.
- `src/hooks/` — What the tools know and do, without how it looks: `useDocuments.ts` (files and pages), `useWallpapers.ts`, `useFontBuilder.ts`.
- `src/components/ui/` — `controls.tsx` (choice, check, slider, fields, buttons, notes, fold) and `layout.tsx` (`Bench`: the light table with its left side, middle, settings and bottom bar; `Tabs`; `FileButton`) and `Start.tsx` (the start page of a tool; its pictures are in `src/assets/`). **Use these instead of new markup.**
- `src/components/ReaderStage.tsx`, `ReaderPicker.tsx` — The reader's frame and screen in true proportions; choosing the reader and a custom size.
- `src/components/converter/` — `ConverterTool`, `ConverterSettings`, `FileList`, `PageStrip`, `PageView` (original / reader), `PageGrid`, `JobBar` (convert, progress, results).
- `src/components/wallpaper/`, `src/components/font/` — `WallpaperTool`, `WallpaperStage`, `WallpaperSettings`; `FontTool`.
- `src/types/` — `converter.ts`, `wallpaper.ts`, `reader.ts`.
- `scripts/deploy-pages.mjs` — Builds `dist/`, writes `dist/.nojekyll`, and force-pushes `dist/` to `origin gh-pages` using a temporary repo inside `dist/`.

---

## Critical Technical Invariants & Pitfalls

Do **not** break any of these invariants when modifying encoders, pipelines, or UI:

1. **Metalio `684×1216` Non-Multiple-of-8 Stride (`xtcEncoder.ts`)**
   - `684 % 8 === 4`. Always use `Math.ceil(dim / 8)`:
     - `XTG` (1-bit row-major): `rowBytes = Math.ceil(width / 8)` (`86` bytes for `684`). Trailing bits pad to `1` (white).
     - `XTH` (2-bit column-major): `colBytes = Math.ceil(height / 8)` (`86` bytes for `1216×684` native landscape). Trailing bits pad to `0b00` (white).
2. **XTH 2-Bit Grayscale LUT & Scan Order (`xtcEncoder.ts`)**
   - Scanned **column-major right-to-left** (`x = width - 1` down to `0`), MSB = topmost pixel, stored as two sequential bit planes (`plane1` then `plane2`).
   - Exact code mapping: `0b00 = White (255)`, `0b10 = Light Gray (170)`, `0b01 = Dark Gray (85)`, `0b11 = Black (0)` where `plane1 = (code >> 1) & 1` and `plane2 = code & 1`.
   - `parseXtcContainer` must remain defensive when `hasMetadata === 0` or `metadataOffset === 0`.
3. **BMP 4-Byte Alignment (`bmpEncoder.ts`)**
   - Rows are bottom-up (`height > 0`), 24-bit pixels are `BGR`, and every scanline stride MUST be `Math.ceil((width * bitsPerPixel) / 32) * 4`.
4. **Web `CompressionStream` Backpressure Deadlock (`pngEncoder.ts`)**
   - Always start consuming `new Response(stream.readable).arrayBuffer()` **before** writing/closing `stream.writable.getWriter()`. Awaiting `writer.write(...)` first deadlocks on buffers larger than ~64 KB.
5. **Offline PDF.js Worker (`documentLoader.ts`)**
   - Always bundle the worker locally via `import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`. Never point `workerSrc` to an external CDN.
6. **Lossless XTC → EPUB & `keepOriginalTone`**
   - When `preserveXtcLossless` is enabled on `.xtc`/`.xtch` → `.epub` (without XTC output), export decoded bitmaps directly as native-resolution PNGs—no auto-crop, resize, tone, or re-dithering.
   - In the **Wallpaper** tool, `keepOriginalTone: true` MUST skip brightness/contrast/gamma while keeping `depth`, `dithering`, `invert`, and `screenColor` (`grayscale`/`color`) fully functional.
   - `applyEinkSimulation` is **preview-only** and must never mutate or alter exported BMP/PNG pixels.
7. **Interface rules**
   - **White, light sky blue, blue for what is chosen**, and one yellow sun on the start pages (plus red for problems, yellow for warnings). Around a page on the reader only the pale blue of `bg-bench` shows, so its grays can still be judged; no strong colors there. Colors have names in `src/index.css` (`bg-panel`, `text-mute`, `bg-chosen` …) and differ between light and dark only there; Tailwind's own palette is switched off.
   - Corners are round, in four sizes: `rounded-xs` (pictures), `rounded-sm` (inside a box), `rounded-md` (buttons, fields, cards), `rounded-xl` (large panels). Do not add `rounded-[...]`.
   - A tool without a file shows its **start page** (`Start`), nothing else. Whatever the user must still see there goes into it: problems with a file, the size fields of a custom screen, finished files (`keepBar`).
   - Dark theme is `html.dark` (saved under `localStorage` key `ereader-studio-theme`, set in `index.html` before the first paint). The reader's screen stays white paper in both themes.
   - **No format is ever added or changed silently.** Only a choice of the user (reader, firmware, file type) changes it, and the bottom bar always names it.
   - Few usual settings first; rare ones go into a `Fold`. Short, plain English in every text.
   - Everything works with the keyboard: real buttons and inputs, visible focus, a name for every control. Text contrast at least 4.5:1.
   - A slider must not redraw the lists of pages: they get `cutSettings` (see `useCutSettings` in `ConverterTool.tsx`), which changes only when the cuts change.
   - Revoke all `URL.createObjectURL` URLs on removal and unmount.
8. **GitHub Pages Deployment**
   - Do not commit `.github/workflows/*.yml` directly to `main` unless the user's CLI token has `workflow` scope (the workflow template lives in `docs/deploy.yml`). Use `npm run deploy` to update `gh-pages`.

---

## Verification Checklist Before Committing

1. Add or update unit tests in `src/lib/__tests__/` for any encoder, parser, splitter, or image-processing change.
2. Run all three checks with zero errors:
   - `npx tsc --noEmit`
   - `npm test -- --run`
   - `npm run build`
3. If pushing UI or functional updates to production, pull/rebase `main`, push `main`, and run `npm run deploy` to refresh `gh-pages`.
