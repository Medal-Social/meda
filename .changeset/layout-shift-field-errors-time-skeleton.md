---
"@medalsocial/meda": minor
---

Nothing moves on the booking details and time steps any more when an error or the openings arrive.

- `Field.Error` takes `lines`: with it the error slot is always rendered at that many lines (`min-height` in `lh`), empty until there is a message, so a message that appears pushes nothing below it. The message itself is still mounted with its `id`/`role` when it appears, so an alert is still announced. Without `lines` nothing changes.
- `DetailsScreen` keeps that room under the phone (2 lines), the name (with `requireName`), the e-mail and the terms (1 line each), so leaving the phone or name field no longer pushes the next field and the submit button down mid-tap. New `errorLines` prop to size it per field (`0` keeps no room). The submit-failure box now sits under the submit button instead of above it.
- `TimeScreenSkeleton` takes the step's own `soonest`, `dayFullness` and `layout` (and a `dayparts` count) and draws the same boxes the step will: the «free soon» cards, two-line day chips, the days column beside the times from `md` and the seven-column week grid from `lg` with `layout="adaptive"`, one group per daypart. Without the new props it draws what it drew before.
