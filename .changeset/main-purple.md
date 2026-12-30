---
'@medalsocial/meda': minor
---

Meda's main purple, `--color-brand-800`, is now `#341456` (it was `#2f1552`), the purple Medal uses. In light mode `--primary` follows it, so main buttons and other primary surfaces are very slightly warmer. The default sign-in gradient uses it too, in light and dark.

An app that sets its own `--primary` and `--color-brand-800` sees no change. To keep the old purple, set `--color-brand-800: #2f1552` after meda's styles.
