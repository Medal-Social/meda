---
"@medalsocial/meda": patch
---

The booking details screen hides the shown country code (`details.phone.prefix`) while the phone field holds a number with its own code (`+46 70 123 45 67`, `0046 …`), so a visitor with a foreign mobile no longer reads «+47 | +46 70 …». The prefix comes back when the value is a local number, and `aria-describedby` points at it only while it is drawn.
