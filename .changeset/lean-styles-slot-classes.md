---
"@medalsocial/meda": patch
---

The stylesheets for one part of meda (`primitives/styles.css`, `booking/styles.css`, `calendar/styles.css`, `workflow-builder/styles.css`) include the color slot classes again, so the main button and chosen options keep their fill on a site that does not load `styles.css`. The marketing sections hold their own button classes, for a site that scans only `dist/marketing`.
