---
"@medalsocial/meda": patch
---

A page that uses `@medalsocial/meda/booking` or `@medalsocial/meda/primitives` loads less JavaScript again: about 47 KB less (gzip) for the whole booking entry. Since 3.22.0 both shipped as React Compiler output, which is larger. They now ship as written, like before 3.22.0. The other entries are still compiled.
