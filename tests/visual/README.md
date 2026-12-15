# Cookie notice references

These PNGs were rendered with Chromium from the supplied Claude HTML artboards, not captured from the React implementation:

- Light desktop: `0dff8722-12b0-4601-bc7e-f163194ce5ca`
- Light mobile: `cf8e4db7-8f8d-491b-8809-e572a5cf28bd`
- Dark desktop: `6c92274e-0cb5-45e3-84cc-dedd3c84162a`
- Dark mobile: `89150168-76b1-4961-9729-b18a6b4b7bd5`

Desktop viewport: 1280 × 1000. Mobile viewport: 390 × 844. Each screenshot is cropped to the cookie region after fonts load. `isolate-cookie.css` hides unrelated page content behind the rounded corners during the React comparison. It does not change the notice's styles.

Do not update these baselines from the app to hide a mismatch. Regenerate from an approved source design when that design changes.

Welcome-card baselines were rendered from the signed-out feed artboards:

- Light desktop: `d9bccf20-31f5-4c23-999a-4d206c9d7f21`
- Light mobile: `b93702e4-335f-4ed0-a3fa-5b2339448514`
- Dark desktop: `02d982cd-3872-43eb-8dfe-3e6fbcd1c224`
- Dark mobile: `b0700a20-3efd-4bb9-8f52-16353fb6cde7`

Appearance baselines come from the profile artboards:

- Light desktop: `0c617bed-c88f-43c1-88ee-7cd61d4b586e`
- Light mobile: `0e43cabe-f22a-4aa0-b4c5-d5bc89cbd513`
- Dark desktop: `d5ce5153-203d-49aa-a3b7-3b9afb16dddb`
- Dark mobile: `f478678a-67c9-4613-8187-859a1018596d`

The source light artboards select System; the dark artboards select Dark. Both the source and app appearance regions are placed at integer coordinates (0, 0), retaining their original width, typography and styling, and surrounding content is hidden. This isolates the component from the variable height of profile data above it and from background text behind rounded corners. Desktop viewport: 1280 × 1700; mobile: 390 × 1420.

## Portable comparisons

`references.json` contains the resolved HTML from those original artboards, with their inherited font and colors. The pinned Inter font is the supplied design font. Tests render this source HTML in the same browser and viewport as the app, then compare with **zero differing pixels**. Generated reference renders live in ignored `tests/.visual-output/`. The committed PNGs are original Mac renders for human inspection; Linux does not compare its font rasterization to Mac rasterization. Never replace source HTML with app output.

Cookie references use fixed viewport positioning during comparison, matching the live notice while retaining the artboard’s coordinates. This keeps Chromium’s text compositing consistent on Linux.
