---
"@medalsocial/meda": minor
---

`ManageScreen` can move a booking further, all opt-in so existing callers see no change:

- `reschedule.week` pages the reschedule step a week at a time («Forrige uke» / «Neste uke» and the dates on screen). The booked hour is only marked on the week it falls in.
- `stylistChoice` offers «Hvem som helst» beside the booked stylist, who stays chosen first. With «anyone», the confirm names the stylist the chosen slot is with.
- `multiServiceVisit` replaces «Endre tid» with a phone sentence for a visit with several services, instead of the «under X hours left» copy.

Each feature draws only when its new optional labels (`MANAGE_SCREEN_MOVE_LABEL_KEYS`: `manage.week.*`, `manage.stylist.*`, `manage.multiService`) are in the pack.
