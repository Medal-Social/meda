---
"@medalsocial/meda": patch
---

The booking details step's phone field takes a foreign mobile. It is `inputMode="tel"`, so the iPhone keypad has a «+» key for a country code, and `autoComplete="tel"`, so autofill fills the whole number: a Danish `+45 40 12 34 56` is no longer filled as eight digits that read as a Norwegian number. When the filled or typed number starts with the country code the field already shows (`+47`, `0047`), that code is dropped, so it is never written twice. The portal profile form's phone field is `autoComplete="tel"` too. A foreign number is accepted once `@medalsocial/booking` 0.15.0 or later supplies the validator.
