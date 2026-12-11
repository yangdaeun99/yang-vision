# yang — vision & plan

Personal vision / plan page. Layout follows the aircord renewal demo 01 (C direction): one horizontal track pinned from the first screen; the vertical scroll moves it sideways; the ruler at the bottom (with the moving A) marks the place.

## Open

Double-click `index.html`, or serve the folder:

```
python3 -m http.server 8791 --bind 127.0.0.1
```

then open http://127.0.0.1:8791/

## Edit

- **Text**: `content.js` holds all copy — Korean (`ko`, the original text) and Japanese (`ja`) side by side. `**text**` = bold, `\n` = line break. The language switch (KO / JA) is remembered in the browser.
- **Look**: `style.css`. Colours and sizes are in the `:root` block at the top. Latin text uses the Aircord typeface (`fonts/Aircord-Regular.otf`); Korean / Japanese use Noto Sans KR / JP.
- **Behaviour**: `main.js` builds the pages from `content.js` and runs the scroll.

## Structure

Intro (Vision & Plan — 2026.12, yang) → 01–07 → 파트 2. 구체적 플랜 → 01–03. One full page per topic: number + title at the top (it sticks to the left edge while its page passes, as the year numbers on the reference site), something in the middle (`mid` in content.js: logos, a sequence, a big Latin line with a link/note, or an image), the text at the bottom. 07 is a half-width page.

- On wide screens (≥ 720 px) the text of 01–07 and of the residency never runs past three lines: the block widens instead and the page grows sideways.
- Images: with `href` a click opens that link; without, a click enlarges it. Image files are in `images/`. On phones a picture moves to a column right of the text.
- Plan pages continue to the right with a roadmap: one timeline (2026 → 1 / 3 / 5 years, spaced to scale) and 주장 / 근거 keywords. These are Claude's drafts (`road` in content.js, marked DRAFT) for the user to edit.
- `index.html` links `style.css?v=N`, `content.js?v=N`, `main.js?v=N`: raise N after edits so browsers don't show a cached copy.
- Logos (Claude, ChatGPT, Gemini, Grok from @lobehub/icons-static-svg; Genspark drawn after its app icon) are `<symbol>`s in `index.html`.

Ruler: 생각 · 01 … 07 · 플랜 · 01 … 03 (numbers only); the A moves over the page in view.

Links use `#name` (e.g. `#future`, `#residency`); pages carry `id="p-name"` so the browser's own anchor scroll doesn't fight the track.

If a page would spill on a short screen, `main.js` first widens its longest text block, then lowers that page's type scale (`--k`).
