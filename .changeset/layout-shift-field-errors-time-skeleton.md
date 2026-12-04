---
"@medalsocial/meda": minor
---

Nothing moves on the booking details and time steps any more when an error or the openings arrive.

- `Field.Error` takes `lines`: with it the error slot is always rendered at that many lines (`min-height` in `lh`, with a `1.25rem`-a-line fallback where `lh` is not supported), empty until there is a message, so a message that appears pushes nothing below it. The message itself is still mounted with its `id`/`role` when it appears, so an alert is still announced. Without `lines` nothing changes.
- `DetailsScreen` keeps that room under the phone (2 lines), the name (with `requireName`), the e-mail and the terms (1 line each), so leaving the phone or name field no longer pushes the next field and the submit button down mid-tap. New `errorLines` prop to size it per field (`0` keeps no room). The submit-failure box now sits under the submit button instead of above it, and is scrolled into view (`block: 'nearest'`) when it appears.
- `TimeScreenSkeleton` takes the step's own `soonest`, `dayFullness` and `layout` (and a `dayparts` count) and draws the same boxes the step will: the «free soon» cards, two-line day chips, the days column beside the times from `md` and the seven-column week grid from `lg` with `layout="adaptive"`, one group per daypart. Without the new props it draws what it drew before.
- Where the skeleton cannot know what the openings will hold, the step and the skeleton share one reserved size instead: the chosen day's times keep at least `min-h-40` (the skeleton is exactly that, clipped), the week grid at least `26rem` — and so does the day-and-times layout from `lg` when a window the skeleton drew as a week resolves to a single offered day — and the «free soon» row keeps its `count` cards' room (invisible placeholders), or a blank row of that size when nothing is ahead.
