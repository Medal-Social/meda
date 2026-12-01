---
"@medalsocial/meda": patch
---

The booking details step's phone field takes a foreign mobile. It is `inputMode="tel"`, so the iPhone keypad has a «+» key for a country code. Autofill stays `tel-national` while the country-code prefix is shown (the whole number would repeat it) and is `tel` when the pack shows none. The portal profile form's phone field, which has no prefix, is `autoComplete="tel"`. A foreign number is accepted once `@medalsocial/booking` 0.15.0 or later supplies the validator; with an older booking the field behaves as before, the keypad aside.
