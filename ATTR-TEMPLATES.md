# Video Template Attribution

## Sources

All templates below are derived from open-source projects under MIT license.

### hyperkuy (github.com/muhrifqie/hyperkuy)
- License: MIT
- 66 vertical 9:16 templates built for HyperFrames (same render engine as Mashhad)
- Original files copied to `render/compositions/<name>/index.html`

## Templates in Mashhad

### Legacy (CSS-based, kept for compatibility)

| Template | Arabic Name | Source | Notes |
|----------|------------|--------|-------|
| auto | تلقائي | - | auto |
| bold | جريء | hyperkuy bold-poster (inspired) | bold |
| story | حكاية | hyperkuy drafting-light (inspired) | story |
| cards | بطاقات | code-reels card layouts (inspired) | cards |
| ad | إعلان | alias → bold | - |
| edu | تعليمي | alias → story | - |
| trailer | تريلر | alias → bold | - |
| kids | أطفال | alias → story | - |
| shorts | شورتس | alias → cards | - |

### New (real designs from hyperkuy, 8 templates)

| Template | Arabic Name | Source File | Visual Style |
|----------|------------|-------------|--------------|
| bold-poster | بوستر جريء | hyperkuy/templates/bold-poster.html | white bg, red+black, stacked headline, masthead |
| drafting-dark | مخطط داكن | hyperkuy/templates/drafting-dark.html | navy bg, blue grid, corner ticks, framed image |
| drafting-light | مخطط فاتح | hyperkuy/templates/drafting-light.html | light bg, dashed frame, blueprint grid |
| bento-box | بنتو | hyperkuy/templates/bento-box.html | warm dark, terracotta, bento tiles |
| card-catalog | بطاقة كتالوج | hyperkuy/templates/card-catalog.html | cream bg, catalog card with tab |
| terminal-noir | طرفية | hyperkuy/templates/terminal-noir.html | dark terminal, green mono, code style |
| split-flap | لوحة تقليب | hyperkuy/templates/split-flap.html | black bg, amber split-flap display |
| data-annotation | بيانات | hyperkuy/templates/data-annotation.html | white bg, blue callouts, annotation lines |

## Previews

Preview MP4s (4s, no audio) are in `app/public/templates/previews/` for all 8 new templates.
Preview images (SVG) are in `app/public/templates/` for legacy templates.

## Render Test Results

4 renders tested with different templates (15s, 3 scenes):
- bold-poster: 2.87 MB, h264, visually distinct
- drafting-dark: 2.87 MB, h264, visually distinct
- bento-box: 2.89 MB, h264, visually distinct
- terminal-noir: 3.01 MB, h264, visually distinct
- drafting-light: 3.02 MB, h264, visually distinct
- data-annotation: 2.85 MB, h264, visually distinct
- card-catalog: 4.49 MB, h264, visually distinct
- split-flap: 3.08 MB, h264, visually distinct
All first frames at 1.5s are different (verified by md5 hash).
"""