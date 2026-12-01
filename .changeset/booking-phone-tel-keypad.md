---
"@medalsocial/meda": patch
---

The booking details step's phone field takes a foreign mobile. It is `inputMode="tel"`, so the iPhone keypad has a «+» key for a country code, and `autoComplete="tel"`, so autofill offers the whole number with its country code rather than the national part alone. The portal profile form's phone field is `autoComplete="tel"` too. Pair with `@medalsocial/booking`'s strict Norwegian rule, which now accepts a number written with its own `+`/`00` country code.
