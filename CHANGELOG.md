# @medalsocial/meda

## 3.25.0

### Minor Changes

- [#392](https://github.com/Medal-Social/meda/pull/392) [`748a1e0`](https://github.com/Medal-Social/meda/commit/748a1e0823bd8452629bb2333a703b9d02a7235c) Thanks [@alioftech](https://github.com/alioftech)! - New entry `@medalsocial/meda/social-preview`: how a post will look on 17 networks and chat apps, plus a neutral look for any other.
  
  - `SocialPreview` draws feed posts, carousels, Reels and Stories, Shorts, threads, polls, link cards, documents, offers and embeds, in each network's own light or dark colours, in a phone or desktop frame. Each network loads only when it is shown.
  - `SocialPreviewThumbnail` is a light stand-in for a list. `SnapCarousel` and `DocumentCarousel` also work on their own, in an editor.
  - `SocialPreviewProvider` takes the app's texts, language, date formats, network rules, image component and video player. Everything has a default.
  - `editor` puts a text field in the place of the post's text.
  
  `PostPreview` from `@medalsocial/meda/post-preview` works as before and is now deprecated. It will be removed in the next major version.

## 3.24.0

### Minor Changes

- [#388](https://github.com/Medal-Social/meda/pull/388) [`c818268`](https://github.com/Medal-Social/meda/commit/c818268e4f6688fa2349c6b71869cc45f3b0180f) Thanks [@alioftech](https://github.com/alioftech)! - `Confirmation` (`@medalsocial/meda/booking`) takes `afterActions`: a site's own content, such as a link to an app, drawn right under the calendar links or buttons, before the tip and the manage links.

## 3.23.2

### Patch Changes

- [#389](https://github.com/Medal-Social/meda/pull/389) [`225b5d7`](https://github.com/Medal-Social/meda/commit/225b5d764c76dad46cbd7907c5e7adf9058c14c5) Thanks [@alioftech](https://github.com/alioftech)! - A page that uses `@medalsocial/meda/booking` or `@medalsocial/meda/primitives` loads less JavaScript again: about 47 KB less (gzip) for the whole booking entry. Since 3.22.0 both shipped as React Compiler output, which is larger. They now ship as written, like before 3.22.0. The other entries are still compiled.

## 3.23.1

### Patch Changes

- [#385](https://github.com/Medal-Social/meda/pull/385) [`dadceeb`](https://github.com/Medal-Social/meda/commit/dadceeb67ff12b9db9d741235981a80d24f4e644) Thanks [@alioftech](https://github.com/alioftech)! - The stylesheets for one part of meda (`primitives/styles.css`, `booking/styles.css`, `calendar/styles.css`, `workflow-builder/styles.css`) include the color slot classes again, so the main button and chosen options keep their fill on a site that does not load `styles.css`. The marketing sections hold their own button classes, for a site that scans only `dist/marketing`.

## 3.23.0

### Minor Changes

- [#383](https://github.com/Medal-Social/meda/pull/383) [`012f3bc`](https://github.com/Medal-Social/meda/commit/012f3bc67b54479158889b5d6512633865a2c94d) Thanks [@alioftech](https://github.com/alioftech)! - A theme can now change every color in meda's components. New slots cover the main button (`--action`, its label and its hover form), a control that is on (`--fill`), a chosen place or option (`--selected`), quiet brand tints such as a chosen card (`--soft`), menus (`--raised`, `--overlay-shadow`), the edge and tint of form controls (`--input-edge`, `--input-fill`), the brand accent (`--accent-ink`) and more forms of the success, warning and info colors (`-soft`, `-text`, and `--success-solid`). Each color has a Tailwind utility, such as `bg-action`.
  
  Nothing to change in your app. Every existing token keeps its name, and an unset slot keeps the color meda used before. If your app already defines a variable with one of these names, meda's components now read it.
  
  The exception is an app that styles meda with its own Tailwind theme instead of `styles/bridge.css`: buttons, checkboxes, menus and the shell now read `--primary`, `--accent` and `--popover` directly, so those have to be complete colors (`[#341456](https://github.com/Medal-Social/meda/issues/341456)`, `oklch(…)`), not bare channels such as `222 47% 11%`.
  
  Dark mode and the name of a theme are separate signals: `data-mode="dark"` (or the `dark` class, as before) turns dark mode on, and `data-theme` can hold a theme's name. `data-theme="dark"` still works.
  
  A few components look slightly different, because they used colors outside the tokens:
  
  - Workflow builder: the steps are readable in dark mode, where their titles were white on near-white. In light mode the tints and edges shift a little.
  - Workflow cards and header: the "Paused" label is a shade darker.
  - Chat, timeline and the JSON inspector: green and blue labels use meda's own teal and blue, and are readable in dark mode.
  - Marketing buttons: on hover the fill fades as before, and the label no longer fades with it.

- [#383](https://github.com/Medal-Social/meda/pull/383) [`012f3bc`](https://github.com/Medal-Social/meda/commit/012f3bc67b54479158889b5d6512633865a2c94d) Thanks [@alioftech](https://github.com/alioftech)! - Meda's main purple, `--color-brand-800`, is now `[#341456](https://github.com/Medal-Social/meda/issues/341456)` (it was `#2f1552`), the purple Medal uses. In light mode `--primary` follows it, so main buttons and other primary surfaces are very slightly warmer. The default sign-in gradient uses it too, in light and dark.
  
  An app that sets its own `--primary` and `--color-brand-800` sees no change. To keep the old purple, set `--color-brand-800: #2f1552` after meda's styles.

## 3.22.0

### Minor Changes

- [#377](https://github.com/Medal-Social/meda/pull/377) [`a57831e`](https://github.com/Medal-Social/meda/commit/a57831e1c1151a8f022a07293dd0d879c4153ef4) Thanks [@alioftech](https://github.com/alioftech)! - The package ships compiled with the React Compiler, so components skip work when their props have not changed. Nothing to configure, and no new dependency: the compiled code uses `react/compiler-runtime`, which is part of React 19.
  
  Functions passed to a component (`renderLink`, `PanelView.render`, `renderCard`, a `BookingFormat`, …) must follow React's rules: the same function with the same arguments is no longer called again on every render. If one reads something that changes, pass a new function when it does.
  
  `PanelViewsProvider` now updates an open panel as soon as its `views` change, also when nothing else in the shell renders.

## 3.21.0

### Minor Changes

- [#372](https://github.com/Medal-Social/meda/pull/372) [`f89c8a1`](https://github.com/Medal-Social/meda/commit/f89c8a12ce14b11e5e87515b265de3d4d164cf66) Thanks [@alioftech](https://github.com/alioftech)! - Phone drawers now run on Base UI's Drawer instead of `vaul`.
  
  - The Menu, Module, Panels, AI and custom drawers, the mobile workspace sheet and the email builder's mobile sheets keep their look, swipe direction and focus return. Popovers, menus and selects opened inside a drawer stay tappable and scrollable, and closing a drawer no longer leaves `pointer-events: none` or `position: fixed` on `<body>` (the iOS "frozen page" bug).
  - The Menu drawer closes when anything inside it navigates or opens an overlay outside it, such as a search button that opens a dialog. Before, only a tapped `<a>` closed it. Popups and dialogs rendered from inside the drawer keep it open, wherever they portal to. Mark content `data-meda-drawer-keep-open` to opt it out.
  - `vaul` is no longer a dependency, and `@base-ui/react` now needs `^1.10.0` (Drawer ignores presses from popups portaled inside it).
  - Styling hooks: drawer popups expose `data-drawer-direction` (`top | bottom | left | right`) and Base UI's `data-swipe-direction`. `data-vaul-drawer-direction` is still set but deprecated. The `[data-vaul-drawer][data-state="open"] { will-change: auto }` rule is gone from `styles.css` because Base UI sets no `will-change`.
  - Side drawers pad for the safe areas (top, bottom and their edge) on notched phones.

## 3.20.1

### Patch Changes

- [#362](https://github.com/Medal-Social/meda/pull/362) [`afe7725`](https://github.com/Medal-Social/meda/commit/afe7725bd0932364547d584e06796524abb28bb6) Thanks [@alioftech](https://github.com/alioftech)! - «Free soon» cards without a named stylist keep an empty stylist line, so they are as tall as their loading placeholders and the time step no longer shifts when openings arrive.

## 3.20.0

### Minor Changes

- [#359](https://github.com/Medal-Social/meda/pull/359) [`55b4522`](https://github.com/Medal-Social/meda/commit/55b452241a577dbd11e77cb4fb5e8db44459b594) Thanks [@alioftech](https://github.com/alioftech)! - Nothing moves on the booking details and time steps any more when an error or the openings arrive.
  
  - `Field.Error` takes `lines`: with it the error slot is always rendered at that many lines (`min-height` in `lh`, with a `1.25rem`-a-line fallback where `lh` is not supported), empty until there is a message, so a message that appears pushes nothing below it. The message itself is still mounted with its `id`/`role` when it appears, so an alert is still announced. Without `lines` nothing changes.
  - `DetailsScreen` keeps that room under the phone (2 lines), the name (with `requireName`), the e-mail and the terms (1 line each), so leaving the phone or name field no longer pushes the next field and the submit button down mid-tap. New `errorLines` prop to size it per field (`0` keeps no room). The submit-failure box now sits under the submit button instead of above it, and is scrolled into view (`block: 'nearest'`) when it appears.
  - `TimeScreenSkeleton` takes the step's own `soonest`, `dayFullness` and `layout` (and a `dayparts` count) and draws the same boxes the step will: the «free soon» cards, two-line day chips, the days column beside the times from `md` and the seven-column week grid from `lg` with `layout="adaptive"`, one group per daypart. Without the new props it draws what it drew before.
  - Where the skeleton cannot know what the openings will hold, the step and the skeleton share one reserved size instead: the chosen day's times keep at least `min-h-40` (the skeleton is exactly that, clipped), the week grid at least `26rem` — and so does the day-and-times layout from `lg` when a window the skeleton drew as a week resolves to a single offered day — and the «free soon» row keeps its `count` cards' room (invisible placeholders), or a blank row of that size when nothing is ahead.

## 3.19.2

### Patch Changes

- [#356](https://github.com/Medal-Social/meda/pull/356) [`85277b5`](https://github.com/Medal-Social/meda/commit/85277b5e47d014c32243281df5fce748cd7320ae) Thanks [@alioftech](https://github.com/alioftech)! - The booking details screen hides the shown country code (`details.phone.prefix`) while the phone field holds a number with its own code (`+46 70 123 45 67`, `0046 …`), so a visitor with a foreign mobile no longer reads «+47 | +46 70 …». The prefix comes back when the value is a local number, and `aria-describedby` points at it only while it is drawn.

## 3.19.1

### Patch Changes

- [#354](https://github.com/Medal-Social/meda/pull/354) [`ed2a0ef`](https://github.com/Medal-Social/meda/commit/ed2a0ef628dd2da809243e87f49801979574b860) Thanks [@alioftech](https://github.com/alioftech)! - Dependency sweep: Storybook 10.6.7, Tailwind 4.3.5, Vite 8.3.8 and the other open Dependabot groups, `glob` and `minimatch` pinned above their advisories, and `ws` raised to 8.23 or later. No change to the published components.

- [#354](https://github.com/Medal-Social/meda/pull/354) [`ed2a0ef`](https://github.com/Medal-Social/meda/commit/ed2a0ef628dd2da809243e87f49801979574b860) Thanks [@alioftech](https://github.com/alioftech)! - Public contact examples use hi@medalsocial.com, the Medal Social address, in the marketing contact demo, Storybook story, and unit test.

## 3.19.0

### Minor Changes

- [#346](https://github.com/Medal-Social/meda/pull/346) [`9a15a7b`](https://github.com/Medal-Social/meda/commit/9a15a7b985131d4f8bc9c9f544c0113f13bc77e8) Thanks [@alioftech](https://github.com/alioftech)! - `ManageScreen` can move a booking further, all opt-in so existing callers see no change:
  
  - `reschedule.week` pages the reschedule step a week at a time («Forrige uke» / «Neste uke» and the dates on screen). The booked hour is only marked on the week it falls in.
  - `stylistChoice` offers «Hvem som helst» beside the booked stylist, who stays chosen first. With «anyone», the confirm names the stylist the chosen slot is with.
  - `multiServiceVisit` replaces «Endre tid» with a phone sentence for a visit with several services, instead of the «under X hours left» copy.
  
  Each feature draws only when its new optional labels (`MANAGE_SCREEN_MOVE_LABEL_KEYS`: `manage.week.*`, `manage.stylist.*`, `manage.multiService`) are in the pack.

## 3.18.1

### Patch Changes

- [#347](https://github.com/Medal-Social/meda/pull/347) [`bd22a21`](https://github.com/Medal-Social/meda/commit/bd22a21a39531d90bee10ed49d1e5e539cf21fae) Thanks [@alioftech](https://github.com/alioftech)! - The booking details step's phone field takes a foreign mobile. It is `inputMode="tel"`, so the iPhone keypad has a «+» key for a country code, and `autoComplete="tel"`, so autofill fills the whole number: a Danish `+45 40 12 34 56` is no longer filled as eight digits that read as a Norwegian number. When the filled or typed number starts with the country code the field already shows (`+47`, `0047`), that code is dropped, so it is never written twice. The portal profile form's phone field is `autoComplete="tel"` too. A foreign number is accepted once `@medalsocial/booking` 0.15.0 or later supplies the validator.

## 3.18.0

### Minor Changes

- [#336](https://github.com/Medal-Social/meda/pull/336) [`0305012`](https://github.com/Medal-Social/meda/commit/03050124c8627e4f2d8a6e3d6acf4405e6861fc2) Thanks [@alioftech](https://github.com/alioftech)! - `RightPanel` and `rightPanel` gain an opt-in `swipeToClose`. When it is on, a finger drags the open panel toward its edge to close it. The panel follows the finger 1:1, stays on its edge when pulled inward, and closes past 40% of its width or on a 500 px/s flick; otherwise it springs home, and it can be caught mid-spring. It works for touch only, and is off by default.

## 3.17.0

### Minor Changes

- [#330](https://github.com/Medal-Social/meda/pull/330) [`a8efa27`](https://github.com/Medal-Social/meda/commit/a8efa27f1687efc45b0bb1d4c7dbb4da22a0c065) Thanks [@alioftech](https://github.com/alioftech)! - `DetailsScreen` is easier to fill in with assistive technology (from a site audit, WCAG 2.2 AA 1.3.1, 3.3.1, 3.3.2, 4.1.3):
  
  - Every field error — phone, name, e-mail and the terms box — has an id in its field's `aria-describedby` (after any help text). An error that appears when a field is left is announced with `role="alert"`. A refused submit still focuses the first field to fix, whose error is read as its description; the other errors that press revealed are not alerts, so they do not all speak at once.
  - An unticked terms box on submit now shows a visible message (new opt-in `details.terms.error`, falling back to `details.error.invalidInput`) and is described by it, beside `aria-invalid`.
  - The phone input and the terms box always carry `aria-required="true"`.
  - New `requireName` prop (default `false`): a blank name is refused when the field is left and on submit, with the new opt-in `details.error.nameRequired` (falling back to `details.error.invalidInput`); the input carries `aria-required` and submit focuses it after the phone.
  - New opt-in label keys `details.required` and `details.optional` draw a visible marker after the label of each required / optional field, in the same run of text as the label so it wraps after the last word. Without them nothing is drawn and the labels render as before.
  
  The four new keys are `DETAILS_SCREEN_FORM_LABEL_KEYS`, part of `BookingOptionalLabelKey`.
  
  `BookingPanel` takes `showWho` (default `true`); `showWho={false}` omits the «who» row, for a flow that never asks who the visit is for.

## 3.16.0

### Minor Changes

- [#323](https://github.com/Medal-Social/meda/pull/323) [`ff9b02b`](https://github.com/Medal-Social/meda/commit/ff9b02b013c0e5f090210e92d8ca03efd64ae9df) Thanks [@alioftech](https://github.com/alioftech)! - `DetailsScreen` takes `emailRequired` (default `false`). When set, a blank e-mail is refused on submit with the new `details.email.required` label, the field is focused, and the input carries `required` / `aria-required`; a malformed address still shows `details.email.error`. New opt-in label key `details.email.required` (`DETAILS_SCREEN_EMAIL_REQUIRED_LABEL_KEYS`, part of `BookingOptionalLabelKey`); a pack without it falls back to `details.email.error`. Without the prop nothing changes.

## 3.15.0

### Minor Changes

- [#318](https://github.com/Medal-Social/meda/pull/318) [`16f9813`](https://github.com/Medal-Social/meda/commit/16f98137dcdf2a06555831126bd3d03a640ea061) Thanks [@alioftech](https://github.com/alioftech)! - Booking: three opt-in hooks for the multi-select service step and its buttons. `ServiceScreen` takes a `next` slot class for the sticky bar's «Next» button; `selection.disableUntilReady` holds «Next» back (`disabled`, `aria-disabled`, `data-disabled`, the Material 3 disabled look) while `canContinue` is `false`; and `BookingButton` / `bookingButtonClass` take `radius: 'full'` for pill-shaped corners. Defaults are unchanged.

## 3.14.0

### Minor Changes

- [#205](https://github.com/Medal-Social/meda/pull/205) [`1c424c5`](https://github.com/Medal-Social/meda/commit/1c424c5a890c1150e6e26a902f506db8c4c3fd04) Thanks [@alihousebets](https://github.com/alihousebets)! - Add opt-in `ShellViewportHintProvider` and `ShellViewportHintContext` exports from `@medalsocial/meda/shell`. Apps can pass a request-derived device class as the server and hydration snapshot, so phones receive mobile shell HTML before JavaScript loads. Without a hint, server rendering retains the desktop default; live client behavior continues to use the existing synchronous viewport store. The provider is a client component that can be rendered from an App Router server component.

### Patch Changes

- [#301](https://github.com/Medal-Social/meda/pull/301) [`2963d98`](https://github.com/Medal-Social/meda/commit/2963d98cebbb85648efa2bed9e7ebb0c4c6418ef) Thanks [@alioftech](https://github.com/alioftech)! - `ContextRail` and `RightPanel` no longer animate their `width`. Collapsing the rail (⌘B) and opening, closing or cycling the right panel (⌘I / ⌘E) are keyboard actions used many times a day, and the 200–240 ms width transition re-wrapped the whole main column on every frame. Both now snap, on the keyboard, on a click and while drag-resizing. No API change.

## 3.13.0

### Minor Changes

- [#295](https://github.com/Medal-Social/meda/pull/295) [`ccf57f1`](https://github.com/Medal-Social/meda/commit/ccf57f1238e32242890948fa3dd482b85ad0577f) Thanks [@adaadev](https://github.com/adaadev)! - `WhoScreen`: a logged-in parent's list can count its grown-ups too. With `guestParty.adults` and the new optional `who.family.adults` label, the «myself» check row becomes the «Voksne» stepper — «myself» on seat 1, the guest's seats 2 and 3 after it — so a second grown-up a guest picked survives a login, and a parent can bring one. Without the label the check row stays.

## 3.12.0

### Minor Changes

- [#292](https://github.com/Medal-Social/meda/pull/292) [`4aff65d`](https://github.com/Medal-Social/meda/commit/4aff65d680ceaaf2ef071c911dc87567616b5055) Thanks [@adaadev](https://github.com/adaadev)! - Confirmation: the calendar link only forces a download for a `data:` or `blob:` URL. A calendar file the site serves now opens in place (iOS and macOS go straight to «Add to Calendar» instead of saving it to Files), and a link marked `calendarNewTab` (another calendar's page, such as Google Calendar) opens in a new tab. New optional `calendarAlt` draws a second way into a calendar beside the first, with its own `newTab`.

## 3.11.0

### Minor Changes

- [#289](https://github.com/Medal-Social/meda/pull/289) [`0e1144c`](https://github.com/Medal-Social/meda/commit/0e1144ccc6f33307376a3efd598c050f4daa3963) Thanks [@adaadev](https://github.com/adaadev)! - Booking screens, all opt-in:
  
  - WhoScreen: `guestParty.adults` draws «Adults» as a stepper beside «Children» (two grown-ups in one booking), with the optional `who.party.lead` line under the heading and `who.party.togetherHint` while there are children and no grown-up.
  - ServiceScreen: `searchFor(personIndex)` puts a search field over that person's list (a grown-up's long catalogue), with the `service.search*` labels.
  - Confirmation: `layout="hero"` — the day as a large calendar leaf, a details card (service, stylist, where), calendar and directions as buttons, an optional «before you come» tip, and until when a change is free (`directionsHref`, `freeChangeUntilTs`, `CONFIRMATION_HERO_LABEL_KEYS`).
  - New `BookingPanel` — the desktop's sticky «Your appointment» side panel: who, service, time, stylist (and «first available»), a switch to anyone else free at that minute, the total, «continue» and the small print.
  - SummaryBar: while it shows a hint, it no longer also draws the placeholder beside it.

## 3.10.0

### Minor Changes

- [#286](https://github.com/Medal-Social/meda/pull/286) [`7ba92b1`](https://github.com/Medal-Social/meda/commit/7ba92b12b062873b95f4c7a2da47e1d012f04fd1) Thanks [@adaadev](https://github.com/adaadev)! - WhoScreen: `guestParty.startEmpty` starts a guest's party with nobody instead of one child, for a salon where a grown-up booking for themselves is as common as a child. Children go down to 0 and the grown-up's row is a free choice; «next» waits for an answer. Off by default. Also, the grown-up's note («Samtidig, i stolen ved siden av») now only shows while there is a child in the booking.

## 3.9.1

### Patch Changes

- [#283](https://github.com/Medal-Social/meda/pull/283) [`54f3462`](https://github.com/Medal-Social/meda/commit/54f3462aa8428ae559d7debf5da90172a52d7019) Thanks [@adaadev](https://github.com/adaadev)! - TimeScreen: a simultaneous family time («15:00 (Mia hos Ada · Leo hos Bo)») now wraps inside its chip instead of running past a phone screen, with the seating drawn in muted text in the label pack's own order, and the week grid's narrow columns show only the hour (the whole sentence stays the chip's accessible name and tooltip). `TimeChipProps.label` is unchanged — still the whole sentence — and gains optional `richLabel` and `compactLabel` for a custom chip to opt into.

## 3.9.0

### Minor Changes

- [#279](https://github.com/Medal-Social/meda/pull/279) [`b2d7af2`](https://github.com/Medal-Social/meda/commit/b2d7af2b1b853b27fe56dd90eccb03a38daf29df) Thanks [@adaadev](https://github.com/adaadev)! - `StylistScreen` `party.seats` / `party.onSeat`: when a family is seen at once, each person can keep an optional stylist ("who cuts whom"). There is one select per person, offering «first available» and the stylists who do that person's whole visit, minus any stylist already chosen for someone else. Needs the new optional `stylist.party.seatsHeading` and `stylist.party.seat` labels. Without `seats`, the mode note stands alone as before.

## 3.8.0

### Minor Changes

- [#275](https://github.com/Medal-Social/meda/pull/275) [`29e2d0c`](https://github.com/Medal-Social/meda/commit/29e2d0cbf0d7933c3836b6209352658dc38fbfb1) Thanks [@adaadev](https://github.com/adaadev)! - Booking layouts for wide screens, both opt-in:
  
  - `TimeScreen` `layout="adaptive"`: on a phone the days, month and weekend note stay together with no gap before the first time; from `md` the days are a column beside the chosen day's times; from `lg` the week is a seven-column grid of times (each day headed with how full it is, folding after eight times, «Ingen ledige» or a family's simultaneous time on an empty day). The grid needs the new optional `time.week.none` and `time.week.more` labels and a strip of at most seven days; without them the columns layout is used.
  - `StylistScreen` `row`: the phone's avatar row at every width, so a desktop reaches the times without scrolling past every stylist, with the chosen stylist's bio shown under the row.
  
  The default layouts are unchanged.

## 3.7.0

### Minor Changes

- [#271](https://github.com/Medal-Social/meda/pull/271) [`79f8ce3`](https://github.com/Medal-Social/meda/commit/79f8ce340e7724bd82267d688e2430a7d8e4115b) Thanks [@adaadev](https://github.com/adaadev)! - `WhoScreen` takes `guestParty`: a guest picks how many children (a stepper, starting at one, so «next» is live from the first frame) and whether they come too (a «me too» row), up to `maxPeople` — «a child and me» in one booking without an account. Each change is a live answer (`advance: false`); the caller's «next» moves on. New opt-in label keys `who.party.children`, `who.party.childrenNote`, `who.party.adult`, `who.party.adultNote`, `who.party.fewer`, `who.party.more`, `who.party.count`. Without the prop the chips are unchanged.

- [#271](https://github.com/Medal-Social/meda/pull/271) [`a58f423`](https://github.com/Medal-Social/meda/commit/a58f4237251a7a36c6888073946c8b6051e17d02) Thanks [@adaadev](https://github.com/adaadev)! - `BookingRecap` (`@medalsocial/meda/booking`): what is about to be booked, for the top of the details step — a calendar leaf for the day, the hours, each person's services and stylist, the total, an «edit» back to the time step, and, when «first available» resolved to one stylist while others are free at the same minute, a one-tap swap. New opt-in label keys (`BookingOptionalLabelKey`): `recap.label`, `recap.time`, `recap.line`, `recap.lineFor`, `recap.anyStylist`, `recap.total`, `recap.edit`, `recap.editLabel`, `recap.alsoFree`, `recap.swapTo`. `details.submit` also fills `{day}` and `{time}`, so the button can name what it books.

- [#271](https://github.com/Medal-Social/meda/pull/271) [`ba23699`](https://github.com/Medal-Social/meda/commit/ba236991fba7ed37f29e5fb6134a4d65fcf69876) Thanks [@adaadev](https://github.com/adaadev)! - `StylistScreen` takes `firstAvailableFaces`: «first available» is drawn as the faces of the first three stylists with a photo who can do the whole basket, instead of its badge, falling back to the badge with fewer than two photos. `edgeFade` fades the right edge of the phone's sideways row, so a cut-off card reads as «more this way». `StylistOption` has an optional `faces`. Both are off unless passed.

- [#271](https://github.com/Medal-Social/meda/pull/271) [`9dd73ae`](https://github.com/Medal-Social/meda/commit/9dd73aedcaf3662ad30338d7e8c62a22b59feee8) Thanks [@adaadev](https://github.com/adaadev)! - `SummaryBar` takes an optional `detail`, a second, smaller line under the summary (e.g. the time and the price), so the part a parent checks is not the part an ellipsis eats on a phone; the bar keeps its fixed height. `hideNextWhenDisabled` draws «next» only while it does something and puts the step's hint in its place (opt-in keys `summary.hint.who`, `summary.hint.service`, `summary.hint.when`), for steps that move on by themselves once answered. New class-name slots `detail` and `hint`.

- [#271](https://github.com/Medal-Social/meda/pull/271) [`268c12a`](https://github.com/Medal-Social/meda/commit/268c12a856954b84732ddf569aa0752d166a21a4) Thanks [@adaadev](https://github.com/adaadev)! - `TimeScreen` can answer «when is the first time?» before a day is picked. `soonest` draws a «free soon» row above the days: the earliest starts across the window as one-tap cards with the day, the time and (through `resolveStylist`) who each is with, booking exactly the slot `onPick` would. `dayFullness` gives each day chip marks for how many starts it has free, or «full» (only for an open day asked for everyone), as a 44 px target; a weekend card shows its surcharge. `DefaultDayChip` takes the new optional `free` / `freeLabel`, and `dayFreeMarks` is exported. New opt-in label keys: `time.soonest.heading`, `time.soonest.pick`, `time.soonest.with`, `time.dayChip.free`, `time.dayChip.freeOne`, `time.dayChip.full`. Both are off unless passed.

## 3.6.1

### Patch Changes

- [#263](https://github.com/Medal-Social/meda/pull/263) [`1076129`](https://github.com/Medal-Social/meda/commit/1076129b8ab6856cd0cab3651f0d738e57ae0753) Thanks [@alioftech](https://github.com/alioftech)! - Booking: in a family, a child's service menu also offers the groups meant for anyone (`ServiceScreenCategory.audience: 'any'`, e.g. an ear piercing) besides `childCategory`, never a grown-ups' group. Categories without `audience` behave as before. A finished person's tab is named «Theo · 7 år, ferdig» through `aria-label`, so Chrome no longer reads a space before the comma.

## 3.6.0

### Minor Changes

- [#254](https://github.com/Medal-Social/meda/pull/254) [`52d99cd`](https://github.com/Medal-Social/meda/commit/52d99cd7cdc0c5d2c4d740276218f04f549bbb68) Thanks [@alioftech](https://github.com/alioftech)! - LoginPanel `emailCollapsed` (Vipps and e-mail as two equal choices) and DetailsScreen `emailReadOnly`.
  
  New label keys, which typed label maps must now provide: `login.continueEmail` (LoginPanel) and `details.email.lockedHelp` (DetailsScreen).

## 3.5.0

### Minor Changes

- [#255](https://github.com/Medal-Social/meda/pull/255) [`0e466d4`](https://github.com/Medal-Social/meda/commit/0e466d441646996e0a130a611322a163ef785e5c) Thanks [@alioftech](https://github.com/alioftech)! - Booking: the service step can be multi-select (`ServiceScreen`'s new `selection` prop, which carries its own required `labels: ServiceMultiLabels`) so one person books several services as one visit, and the other screens and the submission (`extraServiceIds`) carry a visit's extra services.

## 3.4.1

### Patch Changes

- [#256](https://github.com/Medal-Social/meda/pull/256) [`e7f118a`](https://github.com/Medal-Social/meda/commit/e7f118a87a5e9a48582438765a775da70165c814) Thanks [@alioftech](https://github.com/alioftech)! - The booking time step shows a week of day chips. Later days in the fetched window are chosen from the month, not from a strip of every open day.

## 3.4.0

### Minor Changes

- [#250](https://github.com/Medal-Social/meda/pull/250) [`fc2b3b3`](https://github.com/Medal-Social/meda/commit/fc2b3b3dc5c0146295491af6e2baf2d48ac53ce4) Thanks [@alioftech](https://github.com/alioftech)! - Booking labels can be a string or an array of strings (`BookingLabel`), and the pack decides where a sentence breaks into text nodes:
  
  - A **string** renders as ONE text node once filled, like a template literal. This reverses 3.3.0, which split every filled label at each `{placeholder}`.
  - A **string array** renders one text node per element, each element filled with the same values: `['Total ', '{total}', ' · ', 'paid at the salon']` is four nodes, the DOM of the sentence written out in JSX. An element that fills to `''` renders nothing.
  - `joinLabelParts(parts, separator, { pieces })`: a line joined from plain strings (the confirmation card, the portal's booking lines) is one text node; it renders in pieces once one of its labels is an array, and `pieces` forces either.
  - `labelParts` keeps a string's text runs whole around element holes and an array's elements apart.
  - `BookingLabels` and every screen's `*Labels` type accept either form for every key. Text-only targets (`aria-label`, placeholders, file names, messages, a value filled into another label, a custom component's `string` prop) read an array joined, through `fillLabel` or the new `labelText`.
  - `LoginPanel`'s `heading` render prop receives the label as `ReactNode` (its pieces), not a `string`.
  - New exports: `BookingLabel`, `labelText`, `fillLabelPieces`, `JoinLabelPartsOptions`.
  
  A pack that relied on 3.3's automatic split writes those labels as arrays.

## 3.3.0

### Minor Changes

- [#247](https://github.com/Medal-Social/meda/pull/247) [`4e3268b`](https://github.com/Medal-Social/meda/commit/4e3268b81f63728ff4e85d54132ace4c55f8801c) Thanks [@alioftech](https://github.com/alioftech)! - Booking screens now render filled labels as their template pieces: the label split around its `{placeholders}`, one text node per literal run and per value, the same DOM as the sentence written out in JSX. A browser lays text out per text node, so one joined string could land a line's glyphs a sub-pixel away from a JSX-composed original and fail a pixel-exact screenshot. Covers every label a screen renders as children (e.g. `stylist.party.parallelNote.*`, `confirmation.party.total`, `confirmation.serviceFor` / `.when`, `service.duration`, `time.empty.*`, `time.weekend.*`, `manage.card.*`, `upcoming.*`, `childCards.*`, `details.submit`); text-only targets (`aria-label`, file names) keep `fillLabel`. The visible text is unchanged.
  
  New, all opt-in:
  
  - `renderLabel(template, values)`, `labelParts(template, parts)` and `joinLabelParts(parts, separator)` are exported from `@medalsocial/meda/booking`, for consumers composing their own booking UI the same way.
  - `StylistScreen` `party.sizeWord`: the party size as the copy spells it («two»), filled into `{sizeWord}` in `stylist.party.parallel.*` / `stylist.party.parallelNote.*` (default: the number), so a pack can keep the word as its own text piece.
  - `ServiceScreen` `classNames.price` (and `ServiceCardProps.priceClassName`): a slot for the service price.
  - `StylistScreen` `classNames.nextAvailable` (and `StylistCardProps.nextAvailableClassName`): a slot for the next-opening line.
  
  Runtime dependencies are now caret ranges (`@base-ui/react ^1.7.0`, `tailwind-merge ^3.6.0`, and the rest at their current floors), so a consumer's lockfile can dedupe them without overrides.

## 3.2.0

### Minor Changes

- [#245](https://github.com/Medal-Social/meda/pull/245) [`ab4cb78`](https://github.com/Medal-Social/meda/commit/ab4cb7826ad51777eccee67d063cdb1c8db16b42) Thanks [@alioftech](https://github.com/alioftech)! - Add `@medalsocial/meda/booking` (and `@medalsocial/meda/booking/styles.css`): unbranded, presentational booking screens — the wizard steps (`WhoScreen`, `ServiceScreen`, `StylistScreen`, `TimeScreen`, `DetailsScreen`, `SummaryBar`, `Confirmation`, `BookingSkeleton`, `AddChildSheet`), `ManageScreen`, login (`LoginSheet`, `LoginPanel`, `OtpSlots`, `VippsButton`) and portal screens (`PortalShell`, `UpcomingBookings`, `VisitHistory`, `ChildCards`, `RebookCards`, `FamilyEditor`, `ProfileForm`, `DataControls`, `AccountCard`, `PortalUnreachable`, `LogoutButton`, `VippsLinkRow`, `AgeConfirmCard`). Screens are props in / callbacks out, take all copy through a typed `labels` record (`BookingLabels`, `BOOKING_LABEL_KEYS`), format dates and prices through an injected `BookingFormat`, accept per-slot `classNames`, and let card renderers be replaced through `components` (defaults exported). Colours come only from the theme bridge's shadcn variables.

## 3.1.0

### Minor Changes

- [#242](https://github.com/Medal-Social/meda/pull/242) [`625b3f6`](https://github.com/Medal-Social/meda/commit/625b3f69f9b41d66329d93dfa215bed8d4a617ee) Thanks [@alioftech](https://github.com/alioftech)! - Add `Checkbox`, `Field` (`Field.Label`, `Field.Description`, `Field.Error`, `Field.Set`, `Field.Legend`), `Textarea` and `Sheet` primitives to `@medalsocial/meda/primitives` (and the root). `Sheet` is built on the native `<dialog>` element (`showModal()`, inert background, focus return, Escape / backdrop dismissal, scroll lock, `prefers-reduced-motion`) and lays out as a bottom sheet on phones and a centred dialog from `md` up. `Checkbox` is a native `<input type="checkbox">` with an `onCheckedChange` callback.

## 3.0.0

### Major Changes

- [#236](https://github.com/Medal-Social/meda/pull/236) [`fc8e0c6`](https://github.com/Medal-Social/meda/commit/fc8e0c64faeb3d22f8a6d20c301efd51d0728743) Thanks [@alioftech](https://github.com/alioftech)! - Lean entry points for customer sites that render only a few meda surfaces (e.g. booking UI), optional feature peers, and booking primitives.
  
  ## Breaking: feature peers are optional — migration
  
  `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` and `@xyflow/react` are now **optional** peers, and `three` moved from `dependencies` to an optional peer (next to the already-optional `@react-three/fiber`). npm and pnpm no longer install them automatically, so a consumer that relied on auto-installed peers fails to resolve them after upgrading.
  
  Anyone importing the root `@medalsocial/meda`, `@medalsocial/meda/shell`, `/email-builder`, `/kanban`, `/workflow-builder` or `@medalsocial/meda/styles.css` must run:
  
  ```bash
  pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @xyflow/react
  ```
  
  and, if using the 3D `VoiceOrb` entry (`@medalsocial/meda/voice`), additionally:
  
  ```bash
  pnpm add three @react-three/fiber
  ```
  
  Lean consumers — `@medalsocial/meda/calendar`, `@medalsocial/meda/primitives`, `styles/bridge.css`, `styles/base.css` and the per-feature stylesheets — need nothing.
  
  Known consumers that do not list all of these peers and need the migration before bumping: `dispatch`, `medal-monorepo/open/pilot-ui`, `pilot-talk/web`, `medal-labs/Picasso/software/dashboard`, `medal-labs/pr-dashboard`.
  
  The unused `@fontsource-variable/geist*` runtime dependencies were dropped; if you `@import` them, list them yourself.
  
  `@xyflow/react`'s stylesheet is now vendored into the package (`dist/styles/vendor/xyflow.css`, pinned to the xyflow version meda is built against), so `styles.css` and `workflow-builder/styles.css` compile even without `@xyflow/react` installed.
  
  ## Lean stylesheets
  
  `@medalsocial/meda/styles.css` still scans every meda component and produces the same CSS as before (~21 KB gzip). New lean entries generate only what you render:
  
  - `@medalsocial/meda/styles/base.css` — tokens + Tailwind theme bridge + base layer; no component scan, no xyflow CSS.
  - `@medalsocial/meda/styles/bridge.css` — the theme bridge only, for sites that bring their own shadcn-style tokens (`--primary`, `--card`, `--muted`, …) so meda parts re-theme to them.
  - `@medalsocial/meda/calendar/styles.css`, `@medalsocial/meda/primitives/styles.css`, `@medalsocial/meda/workflow-builder/styles.css` — per-feature `@source`. xyflow's CSS lives in the workflow-builder sheet (which `styles.css` still imports).
  
  Calendar + primitives on a lean setup adds ~3.6 KB gzip of CSS (bridge) or ~5.2 KB (base), down from ~21 KB. See README "Lean consumer setup".
  
  ## New primitives
  
  Exported from the root and the new `@medalsocial/meda/primitives` subpath; no new runtime deps, semantic tokens only: `Button` (primary / secondary / ghost / outline, sm / md / lg, `loading`, `render` prop), `Input` (`invalid` → `aria-invalid`), `ToggleGroup` (chip single-select radiogroup or multi-select `aria-pressed` group, roving tabindex) and `Avatar` with the letters-only `getInitials` helper.

## 2.8.1

### Patch Changes

- [#217](https://github.com/Medal-Social/meda/pull/217) [`e42eb45`](https://github.com/Medal-Social/meda/commit/e42eb45089eacdb19b0d50cb94c4534f8f4792a5) Thanks [@adaadev](https://github.com/adaadev)! - Close the five live advisories and take the safe patch upgrades.
  
  The existing `sharp` override lifted only to `^0.35.0`, which still permitted
  the vulnerable 0.35.3 — it is retargeted at `^0.35.4`, the version that fixes
  GHSA-rgj7-g3m4-5g8c. Three more transitive advisories get overrides, and
  wrangler moves to 4.130.0 to match the rest of the estate.

- [#225](https://github.com/Medal-Social/meda/pull/225) [`6b1581f`](https://github.com/Medal-Social/meda/commit/6b1581f15fa9250b4fd76925412714d3d0ff41b9) Thanks [@adaadev](https://github.com/adaadev)! - Refresh every dependency to the newest version this package can take. The code this
  package ships is unchanged — all 467 files in `dist/` are byte-identical before and
  after — and no export, no type and no `peerDependencies` range moved, so nothing in a
  consuming app has to change to take this.
  
  Three runtime dependencies do move underneath it: `@base-ui/react` 1.7.0 → 1.8.0,
  `react-resizable-panels` 4.12.4 → 4.13.1 and `tailwind-merge` 3.6.0 → 3.7.0. Those
  resolve in your install rather than being bundled here, so behaviour inherited from
  them can differ even though meda's own output does not.

- [#216](https://github.com/Medal-Social/meda/pull/216) [`46aab63`](https://github.com/Medal-Social/meda/commit/46aab631130d46072b4bfca158deace27c54160e) Thanks [@adaadev](https://github.com/adaadev)! - Remove the unused `fast-glob` devDependency added in [#215](https://github.com/Medal-Social/meda/issues/215).
  
  `scripts/lint-tokens.mjs` on this branch uses Node's built-in
  `glob` from `node:fs/promises`; nothing in the repo imports `fast-glob`.
  The CI wiring from [#215](https://github.com/Medal-Social/meda/issues/215) stays — `pnpm lint:tokens` still runs, and still fails
  on a violation.

- [#215](https://github.com/Medal-Social/meda/pull/215) [`6a846a7`](https://github.com/Medal-Social/meda/commit/6a846a718257059805c0083ccc8f6f1c67c8ca54) Thanks [@adaadev](https://github.com/adaadev)! - Declare `fast-glob`, which `scripts/lint-tokens.mjs` imports, and run
  `lint:tokens` in CI.
  
  The design-token linter has been dead: `fast-glob` was never declared, so
  `pnpm lint:tokens` failed with `ERR_MODULE_NOT_FOUND` on a clean install. It
  went unnoticed because it only ever ran through the `quality` script, and CI
  runs `lint`, `typecheck`, `check:stories`, `build`, `test:coverage`,
  `registry:validate` and `size-limit` — never `quality`.
  
  No runtime change; devDependency and CI only.

- [#210](https://github.com/Medal-Social/meda/pull/210) [`40b56bd`](https://github.com/Medal-Social/meda/commit/40b56bdb21ccb9d1336d130346d2bcbb484a8730) Thanks [@adaadev](https://github.com/adaadev)! - Dependency security refresh: upgrade all dependencies to latest (vitest 4.1.11 clearing three critical @vitest/browser advisories, vite 8.2.2, storybook 10.5.10, biome 2.5.11, wrangler 4.127.1, changesets 3, size-limit 13, jsdom 30, @testing-library/jest-dom 7, chromatic 18, three 0.185, @base-ui/react 1.7, and more), resolving all 31 open Dependabot alerts (undici, js-yaml, postcss, ws, sharp, esbuild, @babel/core, brace-expansion, vite). The mobile dock brand chip now uses the `--color-brand-600` token instead of a hard-coded hex so it follows consumer themes.

## 2.8.0

### Minor Changes

- [#220](https://github.com/Medal-Social/meda/pull/220) [`d9b2abe`](https://github.com/Medal-Social/meda/commit/d9b2abe43c6c7af28c6a337c9bb8b947411b1c9b) Thanks [@adaadev](https://github.com/adaadev)! - Five additive shell capabilities for header and mobile-nav adopters. Every one
  is opt-in: a consumer that passes none of the new props renders exactly as
  before.

  - **`AppShell`/`ShellHeader` `headerLayout?: 'split' | 'rail'`** (default
    `split`, today's markup). `rail` lays the desktop header out as
    `[rail column | fill | actions]`: column 1 is exactly the icon rail's width
    and holds the workspace switcher as a tile on the rail's axis, column 2 is
    `headerLeading` with `min-w-0` and every remaining pixel, column 3 is
    `globalActions` plus the panel toggle. No left padding, `pr-4`.
    `headerCenter` is ignored in this layout. The column width follows the rail's
    own label mode: `AppShell` forwards `iconRail.labelVisibility` into the new
    `ShellHeader` prop `railLabelVisibility`. This fixes header section tabs both
    shifting horizontally with the workspace name and being capped at roughly
    half the window.
  - **`data-meda-shell-header`** on the `<header>` in BOTH layouts, with
    `data-meda-header-layout="split" | "rail"` beside it, so consumers stop
    selecting the header structurally.
  - **`WorkspaceSwitcher` `variant?: 'chip' | 'tile'`** (default `chip`) plus
    `showLabel?: boolean`. The tile is a rail-column button: the mark with the
    same ring and radius, the workspace name beneath it in the icon-rail label
    type, and a chevron hung off the mark so the mark stays on the axis.
    Accessible name is `"<workspace name> workspace menu"`; the dropdown content,
    keyboard handling and dismiss behaviour are the chip's. Its height is
    budgeted to 44px — 28px mark + 2px gap + ONE truncated 14px label line, no
    vertical padding — with `max-h-full` inside an `overflow-hidden` column, so
    it fits any `--shell-header-height` down to 52px instead of spilling past a
    64px one. Because that label truncates, and hides below 700px viewport
    height like every icon-rail label, the tile also renders the rail's
    `Tooltip` carrying the full workspace name.
  - **`rightPanel.showToggle?: boolean`** (default `true`) so a consumer can keep
    its panel views and drop the header toggle, instead of hiding it with CSS.
  - **`mobileNav.activeId?: string`** — the active app's id. The dock lights on
    `item.id === activeId` rather than an exact `to` match, so it stays lit on
    every route inside that app; the workspace sheet opens with that row expanded
    and scrolled into view, resetting on each open and still collapsible by hand.
    Without `activeId` both surfaces keep comparing against `activeTo`.
    **`mobileNav.currentFirst?: boolean`** additionally renders that row first in
    its group.

  Also newly exported: the `ShellHeaderLayout` and `WorkspaceSwitcherVariant`
  types, and the `ShellHeaderProps` / `WorkspaceSwitcherProps` interfaces.

  Two narrow fixes to the existing mobile dock come along with `activeId`, because
  that prop is what finally makes a branded slot reachable as the active one:
  an `emphasis: 'brand'` slot now keeps its brand disc **and** shows an active
  treatment (ring plus a primary label) instead of being forced to the muted tone
  by the brand branch — previously it could carry `aria-current="page"` with no
  visible state at all. In the `pill` variant the glyph inside the brand disc also
  stops overriding the disc's own `text-white` with `text-muted-foreground`, which
  had been painting a grey icon on the purple circle.

## 2.7.2

### Patch Changes

- [#211](https://github.com/Medal-Social/meda/pull/211) [`7e8b9fb`](https://github.com/Medal-Social/meda/commit/7e8b9fb58af32de34552f36d3fed17e20edc7a7a) Thanks [@adaadev](https://github.com/adaadev)! - `cn` no longer imports `clsx` at runtime — the class-value flattener is inlined
  instead. `clsx` remains a dependency for its `ClassValue` type, which is part of
  `cn`'s public signature; `import type` is erased at compile time. No API or
  behaviour change.

  Why a twenty-line inline is worth it: `clsx` is also a dependency of `recharts`,
  so a bundler that keeps the chart vendor graph in one chunk puts the single
  shared `clsx` module in **that** chunk. Every eager importer of `cn` — which is
  nearly every component here — then hard-depends on the whole chart bundle, even
  on surfaces that render no chart.

  Measured in the Medal Social web app (2026-09-06), same commit, only this file
  changed:

  |        | chunks in the `/login` server closure | bytes     | chart chunk reachable          |
  | ------ | ------------------------------------- | --------- | ------------------------------ |
  | before | 165                                   | 4,758,902 | yes (392 kB `vendor-recharts`) |
  | after  | 164                                   | 4,357,355 | no                             |

  That is **−401,547 bytes (−8.4%)** off the login server closure, and the chart
  vendor chunk drops out of the first-request graph entirely. The edge was a
  single `import { x }` — `clsx` — from the shell's `cn`.

  Naming `clsx` into another manual chunk was tried first and does **not** work:
  Rolldown honours the assignment (verified by probing the `manualChunks` return)
  but still emits `clsx` inside the chart chunk, byte-identically, because the
  recharts CommonJS-interop group is kept cohesive. Removing the import is the
  only reliable fix.

  The reimplementation is pinned to the implementation it replaced by an
  equivalence test over nested arrays, dictionaries, falsy values, numbers,
  bigints and tailwind-conflict cases, so any drift in the flattener fails the
  suite rather than silently changing class output.

## 2.7.1

### Patch Changes

- [#206](https://github.com/Medal-Social/meda/pull/206) [`e218be4`](https://github.com/Medal-Social/meda/commit/e218be4921f03eb0dff03c467d1c245c530f040a) Thanks [@adaadev](https://github.com/adaadev)! - Shell perceived-speed fixes from the Medal Social app-shell audit (2026-08-30):

  - `useShellViewport` now resolves the viewport band synchronously on the first
    client render via `useSyncExternalStore` (matchMedia as the store, 'desktop'
    as the server snapshot). Previously the hook seeded `useState('desktop')`
    and corrected itself in a post-mount effect, so phones mounted the full
    desktop shell tree (header, rails, right panel — and whatever subscriptions
    consumers hang off them) and immediately tore it down: throwaway work on the
    mobile critical path on every load. SSR consumers keep the exact previous
    behavior via the server snapshot.

  - `AppShellWorkspace` mobile scroll reserve reduced from 80px to 64px + safe
    area, matching the bar-variant dock's intrinsic height — the old value left
    16px of permanently unreachable space at the bottom of every mobile surface.

## 2.7.0

### Minor Changes

- [#200](https://github.com/Medal-Social/meda/pull/200) [`d39fbeb`](https://github.com/Medal-Social/meda/commit/d39fbeb63914229e6ce8c3af71bbbbd4967ab6e4) Thanks [@alioftech](https://github.com/alioftech)! - feat(shell): full-width `bar` variant for the mobile dock

  `AppShellMobileNavConfig.variant` now accepts `'bar'` alongside the default
  `'pill'`. The `bar` renders a flat, full-width bottom bar of evenly-spread slots
  — each a larger icon + label with a tinted active state — mirroring the native
  mobile app; the brand item (e.g. Pilot) sits inline as the last slot. Fully
  additive: consumers that omit `variant` keep the floating pill.

## 2.6.0

### Minor Changes

- [#195](https://github.com/Medal-Social/meda/pull/195) [`85c3300`](https://github.com/Medal-Social/meda/commit/85c33009975db39d2db1f353c6051b8890d21a7a) Thanks [@alioftech](https://github.com/alioftech)! - feat(shell): opt-in mobile dock + workspace sheet navigation

  Adds a Linear-style mobile navigation as an opt-in alternative to the legacy
  bottom-nav + four drawers. When `<AppShell variant="workspace">` receives a
  `mobileNav` config, the mobile viewport renders:

  - a floating **dock** — a pill of pinned destinations plus a standalone brand
    (e.g. Pilot) circle, with a workspace-selector slot that opens
  - **one workspace sheet** — a calm, scannable list of the whole nav tree
    (modules as groups, submodules as rows), where a row either navigates or
    reveals a slim chip row of preset views (accordion, one open at a time).

  New public types: `AppShellMobileNavConfig`, `MobileDockItem`, `MobileNavTree`,
  `MobileNavGroup`, `MobileNavItem`, `MobileNavView`, `MobileNavLinkArgs`.

  Fully additive — consumers that don't pass `mobileNav` keep the existing
  bottom-nav + drawers unchanged.

## 2.5.3

### Patch Changes

- [#188](https://github.com/Medal-Social/meda/pull/188) [`251c158`](https://github.com/Medal-Social/meda/commit/251c15842b7eee5fb8c67847821d510e0414d37f) Thanks [@alioftech](https://github.com/alioftech)! - IconRail now adapts to short viewports: items compact below 850px viewport height (smaller icon frame, tighter spacing, smaller label) and labels hide below 700px so the rail degrades to icon-only. The rail also scrolls vertically (hidden scrollbar) as a hard guarantee that every menu item stays reachable on small screens — previously items below the fold were unreachable on ~12" displays.

## 2.5.2

### Patch Changes

- [#183](https://github.com/Medal-Social/meda/pull/183) [`dbc0848`](https://github.com/Medal-Social/meda/commit/dbc08486c14ddc1dd9fe5f707297a01e3a4a7a36) Thanks [@alioftech](https://github.com/alioftech)! - Upgrade Base UI to 1.6.0 for the latest primitive fixes and stable OTP field namespace.

## 2.5.1

### Patch Changes

- [#177](https://github.com/Medal-Social/meda/pull/177) [`d453d2b`](https://github.com/Medal-Social/meda/commit/d453d2bebc976030a9cf76a42a4556586c0e7968) Thanks [@alioftech](https://github.com/alioftech)! - fix(shell): make `ShellMain` a flex column (`flex flex-col`).

  Full-height content regions that use `flex-1` to fill the main area need a
  flex-column parent with a definite height. Without it those regions collapse to
  their min content height and, when combined with `overflow-hidden`, clip their
  content — pages such as the posts list/calendar rendered into the DOM but stayed
  visually blank. Adding `flex flex-col` to `<main>` restores the height contract
  those pages rely on (purely additive; padded/scrolling `workspace` layouts are
  unaffected).

## 2.5.0

### Minor Changes

- [#172](https://github.com/Medal-Social/meda/pull/172) [`931569b`](https://github.com/Medal-Social/meda/commit/931569b6568ea37fe18ff8ffbaa970a3d567e1bf) Thanks [@alioftech](https://github.com/alioftech)! - feat(shell): mobile-first chrome, grouped panel-views dropdown, unified context-rail seam, and borderless header.

  App shell additions and refinements (all additive / backwards-compatible):

  - **`headerLeading` slot** — new optional left-region content rendered right after the `WorkspaceSwitcher` (spacing only, no divider). Threaded through `AppShell` (workspace variant), `AppShellWorkspace`, and `ShellHeader`. On mobile it surfaces inside the menu drawer as horizontally-scrolling section tabs.
  - **Grouped panel-views dropdown** — `PanelToggle` now accepts `panelViews` and renders a single grouped pill (panel icon + chevron) that opens a dropdown of registered views; selecting the open view closes the panel, selecting another focuses it. With no views it stays a plain open/close toggle. `ShellHeader` gains `showPanelToggle` + `panelViews`; the workspace shell wires them from the resolved right-panel views.
  - **Borderless unified header** — removed the `border-b` from `ShellHeader` and the mobile header; header height grows to 64px with a new 48px `--shell-mobile-header-height` token. `headerCenter` now lays the desktop header out as a 3-column grid.
  - **Mobile header workspace switcher** — the root mobile header workspace identity is now a button that opens the menu drawer (`mobileDrawer.setOpen('menu-drawer')`), accepts and centers `headerCenter` (e.g. a clock), and uses `bg-background`.
  - **Mobile drawers** — menu drawer renders `sectionTabs` (fed from `headerLeading`) and auto-closes on anchor click; module drawer gains `moduleActiveItemId` + `moduleRenderLink` for active-state and router-link parity with the desktop context rail.
  - **Unified context-rail seam** — the separate resize handle and collapse pull-tab are merged into one `group/seam` element: a single brand-tinted seam line (revealed on rail hover / grip focus) that resizes via pointer drag, with a collapse/expand grip pill. The rail's right border is now hover-only (removed the always-on `border-r`). The collapse grip remains the keyboard-accessible control.
  - **Icon rail `labelVisibility`** — new `'tooltip' | 'visible'` prop; `'visible'` renders a wider labelled rail (`--shell-rail-label-width`) with an icon frame and inline label, active items use a solid `bg-primary` treatment.
  - **`svh` viewport units** — workspace/chat chrome and `AppShellBody` switch from `100vh`/`h-screen` to `100svh`/`h-svh` so mobile browser chrome doesn't clip the layout.
  - **Opt out of the built-in command palette** — new `builtInCommandPalette` prop on the workspace `AppShell`/`AppShellWorkspace` (default `true`, so the auto-mounted `CommandPalette` + `CommandRegistryContext` is preserved — fully backwards-compatible). Host apps that ship their own palette set `builtInCommandPalette={false}` to avoid a duplicate empty dialog.
  - **`workflow-builder` CSS** — `@xyflow/react/dist/style.css` is imported once from the package stylesheet (`@medalsocial/meda/styles`) instead of from the canvas component module, so the styles are bundled with the theme rather than re-imported per consumer build.
  - Dropped `[content-visibility:auto]` from `ShellMain` (it interfered with measured/sticky children).

  New public types: `IconRailLabelVisibility`, `PanelToggleProps`; new config fields `AppShellIconRailConfig.labelVisibility` and `AppShellContextRailConfig.renderLink`.

## 2.4.2

### Patch Changes

- [#167](https://github.com/Medal-Social/meda/pull/167) [`adf3344`](https://github.com/Medal-Social/meda/commit/adf3344baba75f408bd2e298407c05504b812c4e) Thanks [@alioftech](https://github.com/alioftech)! - Ship TanStack Intent agent skills (`skills/brand`, `skills/shell`, `skills/components`) with the package. Consumers running `npx @tanstack/intent install` now get versioned usage guidance for brand tokens, shell regions, and component conventions written into their agent config.

## 2.4.1

### Patch Changes

- [#162](https://github.com/Medal-Social/meda/pull/162) [`a4bd7b4`](https://github.com/Medal-Social/meda/commit/a4bd7b451f6cc9896b90b16829e23f1325cc6a94) Thanks [@alioftech](https://github.com/alioftech)! - Upgrade Base UI to 1.5.0 so Meda primitives pick up upstream popup, focus, form, RTL, and toast fixes.

## 2.4.0

### Minor Changes

- [#154](https://github.com/Medal-Social/meda/pull/154) [`b0bace6`](https://github.com/Medal-Social/meda/commit/b0bace614c8f4e2acd0ec430afd53b12d89f82e9) Thanks [@alioftech](https://github.com/alioftech)! - feat(primitives): add `Card`, `StatusPill`, and `MarkdownView` primitives.

  - `Card` — compound component (`Card`, `Card.Header`, `Card.Body`, `Card.Footer`) replacing the recurring `bg-card border border-border rounded-xl` pattern. All parts accept `className` overrides.
  - `StatusPill` — generic colored pill with `tone` (`neutral` | `info` | `success` | `warning` | `danger`) and `size` (`sm` | `md`) props, leaning on existing meda colour tokens.
  - `MarkdownView` — wraps `react-markdown` + `remark-gfm` + `rehype-highlight` with consistent prose styles. The three markdown libraries are listed as **optional peer dependencies** — install them in your app only if you import `MarkdownView`.

## 2.3.0

### Minor Changes

- [#149](https://github.com/Medal-Social/meda/pull/149) [`9413349`](https://github.com/Medal-Social/meda/commit/9413349f3b00b0e45cb29fb26201dcd38ce3d317) Thanks [@alioftech](https://github.com/alioftech)! - feat(marketing): add v5 landing enrichment — `MarketingHero`, `MarketingAnnouncementBar`, `MarketingNumberedFeatures`, `MarketingCTA`, `MarketingMegaMenu` (feature-listing default). `MarketingHeader` gains internal mega-menu open-state management via the `panel` slot on `MarketingNavMenuItem`. Auth contract via `user?` prop is unchanged from v1.8.

## 2.2.0

### Minor Changes

- [#144](https://github.com/Medal-Social/meda/pull/144) [`ae75f31`](https://github.com/Medal-Social/meda/commit/ae75f3109ca41e6d1ade7fbfbfecfa416944a7e4) Thanks [@alioftech](https://github.com/alioftech)! - feat(marketing): add landing v5 shell skeleton — `MarketingShell`, `MarketingHeader` (logged-out + logged-in defaults, no mega menu yet), `MarketingHeaderLogo`, `MarketingNavItem`, `MarketingFooter`, `MarketingTrustBar`, `MarketingBentoGrid` + `MarketingBentoCard`, `MarketingFAQ`. Slot-based, library-agnostic auth contract via `user?: MarketingHeaderUser | null`. Auth-aware enrichment (mega menu, hero, announcement, CTA) lands in the next minor.

### Patch Changes

- [#141](https://github.com/Medal-Social/meda/pull/141) [`6b7a693`](https://github.com/Medal-Social/meda/commit/6b7a693ed00691f57a8d6f4a3005c584a17fc8d2) Thanks [@alioftech](https://github.com/alioftech)! - chore: expand unit test coverage across email-builder, post-preview, workflow-builder, calendar, and shell. Coverage rises from 71%/69%/63%/74% to 82%/85%/79%/83% (statements/branches/functions/lines). No public API change.

- [#142](https://github.com/Medal-Social/meda/pull/142) [`0cefa60`](https://github.com/Medal-Social/meda/commit/0cefa60a7898d6aa151ae503b24200512334eb07) Thanks [@alioftech](https://github.com/alioftech)! - chore: migrate unit tests from `src/**` to `test/unit/<mirror>/**` to align with `medal-monorepo`'s test layout. No public API change.

## 2.1.0

### Minor Changes

- [#132](https://github.com/Medal-Social/meda/pull/132) [`8295aed`](https://github.com/Medal-Social/meda/commit/8295aedd9df8bd21f3f7f3aef25fff05f3dae76f) Thanks [@alioftech](https://github.com/alioftech)! - Add `EmailBuilder`, `PostPreview`, and `WorkflowBuilder` as the single
  top-level entry points for their respective surfaces.

  `PostPreview` is a new component that accepts a discriminated `platform`
  prop (`instagram`, `twitter`, `facebook`, `linkedin`, `tiktok`, `youtube`,
  `threads`, `bluesky`, `discord`, `telegram`, `google_business`, `generic`)
  plus the existing per-platform props inline. It exposes render-prop slots
  for `renderEditor`, `renderMediaPicker`, `renderEmojiPicker`, and
  `renderMentionPicker` so consumers can plug in their own rich text editor,
  media library, and pickers.

  `EmailBuilder` and `WorkflowBuilder` no longer export internal pieces
  (palettes, inspectors, canvases, headers, toolboxes, node/edge helpers)
  from their barrels — those remain internal. `WorkflowCard` and
  `WorkflowCardCompact` continue to be exported as standalone list-row
  components.

  Note: the Google Business platform identifier is `'google_business'`
  (underscore) rather than the hyphenated form initially proposed in the
  design doc — the underscore matches the existing internal convention
  across `platform-meta.ts`, `data-platform` attributes, and test fixtures.

- [#132](https://github.com/Medal-Social/meda/pull/132) [`02f925e`](https://github.com/Medal-Social/meda/commit/02f925e9670ea11c36f315c9a4ce903aeaf66129) Thanks [@alioftech](https://github.com/alioftech)! - Add `@medalsocial/meda/calendar` surface with `<Calendar>`, `<MonthView>`, `<WeekView>`, `<DayView>`, and `<CalendarToolbar>`. Fully prop-driven (events array + handlers), container-query responsive, dark-mode aware, and i18n via per-component `Labels` props.

### Patch Changes

- [#136](https://github.com/Medal-Social/meda/pull/136) [`a57b434`](https://github.com/Medal-Social/meda/commit/a57b4343c7324eb9ffa92843d60fac4ec70e4d6d) Thanks [@alioftech](https://github.com/alioftech)! - Track code coverage over time via DeepSource. CI now runs
  `pnpm test:coverage` and uploads the `coverage/lcov.info` report to
  DeepSource on every push, so coverage trend, deltas per PR, and
  hotspots become visible in the DeepSource dashboard.

  Internal: fixed a vitest 4 quirk where setting both `coverage.include`
  and `coverage.exclude` arrays on the top-level `coverage` block silently
  zeroed instrumentation. Working around it with `excludeAfterRemap` and
  relaxed thresholds (~5% under current floor) so CI catches regressions
  without blocking PRs on rounding.

  No public API change.

- [#135](https://github.com/Medal-Social/meda/pull/135) [`ac23f35`](https://github.com/Medal-Social/meda/commit/ac23f352db9894cd62ea5f808ef738b2021bef55) Thanks [@alioftech](https://github.com/alioftech)! - Remove dead code left over from earlier refactors. No public API change.

  - Drop the entire `src/post-preview/chrome/` directory (13 components +
    index + test). The chromes (`InstagramChrome`, `TwitterChrome`,
    `PlatformChrome`, etc.) became internal during the PR [#132](https://github.com/Medal-Social/meda/issues/132) PostPreview
    consolidation and are no longer imported by any test, story, or
    platform component. They were not exported from the post-preview
    barrel or `package.json`'s `exports`.
  - Drop `src/email-builder/internal/dnd-data.ts` and `drop-zone.tsx` —
    leftovers from a DnD refactor; both were defined but never imported.
  - Drop `@react-three/drei` from devDependencies — not imported anywhere
    in `src/`, `demo/`, `scripts/`, or `docs/`.

- [#134](https://github.com/Medal-Social/meda/pull/134) [`d095fea`](https://github.com/Medal-Social/meda/commit/d095fea973d56aa35a9af94ac1ff7b56d95ac35f) Thanks [@alioftech](https://github.com/alioftech)! - Upgrade every dependency to its latest version and pin all entries in
  `dependencies` and `devDependencies` to **exact** versions (no caret
  ranges). Peer dependencies stay as ranges per their semantics.

  Pinning to exact versions is a supply-chain hardening practice — caret
  ranges allow malicious-but-semver-valid patch updates to slip in
  between `pnpm install` runs.

  Notable bumps:

  - `@biomejs/biome` `2.4.12` → `2.4.14`
  - `storybook` and `@storybook/*` `10.3.5` → `10.3.6`
  - `vitest` and `@vitest/*` `4.1.4` → `4.1.5`
  - `vite` `8.0.9` → `8.0.10`
  - `chromatic` `16.6.0` → `16.6.3`
  - `jsdom` `29.0.2` → `29.1.1`
  - `wrangler` `4.84.1` → `4.87.0`
  - `react-resizable-panels` `4.10.0` → `4.11.0`
  - `@react-three/fiber` `9.6.0` → `9.6.1`
  - `three` `0.170.0` → `0.184.0`
  - `@changesets/changelog-github` `0.5.2` → `0.6.0`

  Also folds in the strict biome ruleset that was lost from PR [#133](https://github.com/Medal-Social/meda/issues/133):

  - `noExplicitAny`, `noConsole`, `noDebugger`, `noNestedTernary`,
    `useImportType`, `useNumericSeparators`, `useErrorMessage`, plus
    20 other rules — all `error`.
  - Per-folder overrides: `scripts/**` and `demo/**` allow console;
    `**/*.test.{ts,tsx}`, `vitest.setup.ts`, and `.storybook/**` allow
    empty blocks and bare async.

  All existing violations were repaired. No public API changes.

## 2.0.0

### Major Changes

- [#126](https://github.com/Medal-Social/meda/pull/126) [`30be6f4`](https://github.com/Medal-Social/meda/commit/30be6f48c40d819bd1182134d4ce3e1e84732aa5) Thanks [@alioftech](https://github.com/alioftech)! - Update ContextRail defaults and shell stability.

  ContextRail now scrolls overflowing rail content by default. Navigation-style rails still show Meda's visible label header by default, while custom rendered rails hide the automatic visible header so consumers can render their own heading without duplicate labels. Use `header="visible"` to force Meda's header, `header="hidden"` to suppress it, and `scroll="none"` to manage overflow manually.

  This release also stabilizes shell provider action identities and makes `useShellViewport()` fall back to `"desktop"` when `window.matchMedia` is unavailable.

## 1.7.0

### Minor Changes

- [#118](https://github.com/Medal-Social/meda/pull/118) [`38008d7`](https://github.com/Medal-Social/meda/commit/38008d783f21848b7fb88b223a565c73b75d60b7) Thanks [@alioftech](https://github.com/alioftech)! - Add foundation primitives for loading, empty, and filtering surfaces.

  This release adds `Skeleton`, `EmptyState`, and `FilterRail` as root package exports and shadcn-compatible registry entries. These primitives standardize common Meda loading, zero-state, and dense filtering surfaces while leaving application state and query logic with consumers.

## 1.6.0

### Minor Changes

- [#109](https://github.com/Medal-Social/meda/pull/109) [`9fbe80e`](https://github.com/Medal-Social/meda/commit/9fbe80eeff4ae7e240b796098a4f62061ff8210a) Thanks [@alioftech](https://github.com/alioftech)! - Add adoption-friendly workspace shell composition improvements: AppTabs now accepts rendered React node icons and router render links, workspace shells support header center and banner slots, the command palette is mounted automatically in workspace shells, mobile panel tabs are more readable, and auth/mobile drawer styling exposes safer override hooks.

### Patch Changes

- [#109](https://github.com/Medal-Social/meda/pull/109) [`afe8eaa`](https://github.com/Medal-Social/meda/commit/afe8eaa30a8ead4a4e2b62c5e96f59301d586dea) Thanks [@alioftech](https://github.com/alioftech)! - Expose workspace AppShell main layout/class hooks and update the Meda marketing site to use AppShell mobile chrome.

- [#109](https://github.com/Medal-Social/meda/pull/109) [`9fbe80e`](https://github.com/Medal-Social/meda/commit/9fbe80eeff4ae7e240b796098a4f62061ff8210a) Thanks [@alioftech](https://github.com/alioftech)! - Surface workspace menu items, workspace menu footer content, and the theme toggle in the mobile workspace Menu drawer.

- [#109](https://github.com/Medal-Social/meda/pull/109) [`9fbe80e`](https://github.com/Medal-Social/meda/commit/9fbe80eeff4ae7e240b796098a4f62061ff8210a) Thanks [@alioftech](https://github.com/alioftech)! - Replace the `themeAdapter="next-themes"` bridge internals so Meda no longer renders next-themes' inline script through React, avoiding the React 19 script-tag warning in consumer apps.

## 1.5.0

### Minor Changes

- [#80](https://github.com/Medal-Social/meda/pull/80) [`0c32faf`](https://github.com/Medal-Social/meda/commit/0c32faf83ae56e4d44a1ad7003f6e739279ad00c) Thanks [@alioftech](https://github.com/alioftech)! - `<AppShell variant="workspace">` now accepts a `workspace` config that lets consumers replace the WorkspaceSwitcher's package-default dropdown items with their own. Previously the "Manage workspaces / Settings / Profile / Sign out" entries were hardcoded inside `WorkspaceSwitcher` with no `onClick` or `href`, so they did nothing when clicked — a blocker for any real adopter.

  ```tsx
  <AppShell
    variant="workspace"
    workspace={{
      menuItems: [
        { id: 'settings', label: 'Settings', href: '/settings/users' },
        { id: 'profile',  label: 'Profile',  href: '/identity' },
        { id: 'sign-out', label: 'Sign out', onClick: () => signOut(), variant: 'destructive' },
      ],
      menuFooter: <CustomBottomSlot />,
    }}
    iconRail={...}
  >
  ```

  The new `WorkspaceMenuItem` shape supports `href`, `onClick`, optional `icon`, optional `separatorAfter`, and a `variant: 'default' | 'destructive'` tone hint. When `menuItems` is omitted the package-default items render unchanged (1.x behavior), so this is fully additive and non-breaking.

  The theme toggle is preserved automatically — meda still inserts it between the items and the footer so consumers don't need to reimplement theme cycling.

  `WorkspaceSwitcherProps.menuFooter` is the preferred name; `workspaceMenuFooter` is kept as a deprecated alias for backwards compatibility.

### Patch Changes

- [#86](https://github.com/Medal-Social/meda/pull/86) [`36b0ed1`](https://github.com/Medal-Social/meda/commit/36b0ed1f7e827027c5e8d1346cf8a1b4d793a358) Thanks [@alioftech](https://github.com/alioftech)! - fix(shell): preserve icon on `href` workspace menu items and avoid icon-render crash

  - `WorkspaceMenuItem` entries with `href` now render their icon. The previous
    implementation passed `<a href={item.href}>{item.label}</a>` to Base UI's
    `render` prop, and the cloned anchor's own children overrode the
    `DropdownMenuItem` children, silently dropping the icon. The anchor is now
    childless so Base UI merges the menuitem's icon + label children into it.
  - `renderConfiguredIcon` no longer crashes when `icon` is a non-element
    `ReactNode` object (e.g. an array of nodes). Previously any non-primitive,
    non-element value fell through to `createElement`, producing
    "Element type is invalid". The function now only invokes `createElement` for
    callable components and `forwardRef`/`memo`-shaped objects, and renders any
    other `ReactNode` as-is.

- [#80](https://github.com/Medal-Social/meda/pull/80) [`2368241`](https://github.com/Medal-Social/meda/commit/2368241cd014edfa9b1ad64526704bf83db93d31) Thanks [@alioftech](https://github.com/alioftech)! - Fix `<AppShell variant="workspace">` IconRail layout collapsing when consumed via Tailwind v4. Meda's exported `theme.css` now declares `@source "../**/*.js"` so utility classes used only by meda components (e.g. `h-full`, `mt-auto`, `py-3.5`, `bg-shell-rail`) are generated even when the consumer app doesn't reference them itself.

  Without this directive, Tailwind v4 silently dropped those classes and the IconRail rendered with content height instead of full viewport height — utility items stacked tight against the divider near the top of the rail instead of pinning to the bottom, and the first icon sat flush against the header. The directive is resolved relative to the CSS file location at build time, so it scans the package's own dist output regardless of where it's installed.

## 1.4.0

### Minor Changes

- [#73](https://github.com/Medal-Social/meda/pull/73) [`79fb98a`](https://github.com/Medal-Social/meda/commit/79fb98a31c9a29c68da70604169d1e0a8202811c) Thanks [@alioftech](https://github.com/alioftech)! - Adds auth adoption controls, `AppShell` auth branding shorthand, and an optional better-auth adapter subpath.

- [#75](https://github.com/Medal-Social/meda/pull/75) [`439e475`](https://github.com/Medal-Social/meda/commit/439e475e7e1c0c8f2e93fe38456d47d469f43711) Thanks [@alioftech](https://github.com/alioftech)! - Add shell primitive and Next recipe package subpaths, plus registry metadata for copyable AppShell adoption recipes.

- [#74](https://github.com/Medal-Social/meda/pull/74) [`3bb777c`](https://github.com/Medal-Social/meda/commit/3bb777c23ef050a542e4786b2b0da2fcc996d071) Thanks [@alioftech](https://github.com/alioftech)! - Add render-boundary adapter props for auth provider buttons, shell rail links, and right panel tabs so consumers can integrate routers, analytics, and wrapper components while preserving Meda ARIA, state, and event props.

- [#76](https://github.com/Medal-Social/meda/pull/76) [`970a8e6`](https://github.com/Medal-Social/meda/commit/970a8e6d8f8e60c68b199666c67c56f66f6a8dfd) Thanks [@alioftech](https://github.com/alioftech)! - Add a public theme bridge helper for app-scoped Meda token CSS and strengthen Next recipe accessibility/composition contracts.

## 1.3.0

### Minor Changes

- [#68](https://github.com/Medal-Social/meda/pull/68) [`983e648`](https://github.com/Medal-Social/meda/commit/983e6481875787122e65b0087fd05a014018e33c) Thanks [@alioftech](https://github.com/alioftech)! - Document shell adoption helpers with a Storybook workspace example covering `iconRail.renderLink` pass-through, the `panel.open`, `panel.close`, `panel.toggle`, and `contextRail.toggle` helpers, and `CommandDefinition.hotkey` as a display-only alias where `shortcut` wins when both are supplied.

- [#69](https://github.com/Medal-Social/meda/pull/69) [`5a496a2`](https://github.com/Medal-Social/meda/commit/5a496a29b2f87f4fd6fca6daa77fefe71a4e6e8f) Thanks [@alioftech](https://github.com/alioftech)! - Add dynamic shell composition APIs: context modules can render custom content in desktop and mobile rails, and route content can register right-panel views with PanelViewsProvider.

## 1.2.0

### Minor Changes

- [#60](https://github.com/Medal-Social/meda/pull/60) [`801df78`](https://github.com/Medal-Social/meda/commit/801df78fc6aed9d851a6ac2ee897dad5813b3cd4) Thanks [@alioftech](https://github.com/alioftech)! - Add `KanbanBoard` (kanban subpath), `ListRow` (list subpath), `RailDropSlot` (shell), and `LaneTimeline` (timeline). New primitives `Checkbox` and `Collapsible` in `components/ui/`. Kanban accepts a `labels` prop for i18n and per-column `accentClass` + `icon` (no shared status registry). `LaneTimeline` is a swimlane Gantt with built-in time-window math, range selector (1h/6h/24h/7d), date switcher, now-line, and legend; consumer passes pre-grouped `Lane[]`. Adds `@dnd-kit/{core,sortable,utilities}` peer deps.

### Patch Changes

- [#63](https://github.com/Medal-Social/meda/pull/63) [`d588262`](https://github.com/Medal-Social/meda/commit/d58826288d7ec66cfa216eb549b379167a27f6af) Thanks [@alioftech](https://github.com/alioftech)! - Fix `KanbanBoardProps.className` not being applied to the board wrapper. Fix `ListCell.shrink` flag being inverted from its documented behavior — `shrink={true}` now correctly allows shrinking; `shrink={false}` adds `flex-shrink-0`. Backwards-compatible for default usage.

## 1.1.2

### Patch Changes

- [#56](https://github.com/Medal-Social/meda/pull/56) [`8649dc7`](https://github.com/Medal-Social/meda/commit/8649dc753e58bc5a0b835203bfa553b9d723e239) Thanks [@alioftech](https://github.com/alioftech)! - `ShellMain`'s default `workspace` layout now left-aligns content within its `max-w-[1280px]` cap instead of centering it. This removes the unused band that appeared on the left of the work area when `ContextRail` was collapsed. Pages that need horizontally centered reading should opt into `layout="centered"`; pages that want full bleed already use `layout="fullbleed"`.

## 1.1.1

### Patch Changes

- [#50](https://github.com/Medal-Social/meda/pull/50) [`7fdf4bb`](https://github.com/Medal-Social/meda/commit/7fdf4bb30264527de8011e2b1e7cd3d062c82d69) Thanks [@alioftech](https://github.com/alioftech)! - `<ContextRail>` now ships with an always-visible chevron toggle on its right edge that collapses and re-expands the rail. The chevron sits on the rail's edge when expanded and naturally migrates to the IconRail's right edge when collapsed. Width animates with a 200ms ease-in-out transition (or instant snap for users with `prefers-reduced-motion: reduce`). The collapsed state was already persisted per-workspace via `ctx.contextRail.collapsed`; this release adds the UI affordance to flip it. No public API change — works automatically inside `<AppShell variant="workspace">`.

## 1.1.0

### Minor Changes

- [#40](https://github.com/Medal-Social/meda/pull/40) [`b52f514`](https://github.com/Medal-Social/meda/commit/b52f514633e7a404ccf1681fb9067af1259bbff4) Thanks [@alioftech](https://github.com/alioftech)! - Storybook cleanup and AppShell unification. The package is on `1.0.0-rc.1` with no real-world consumers yet, so the API reshape below ships as a `minor` to land before `1.0.0` rather than as a `major`. Treat this as part of the original `1.0.0` API surface — the components removed below were never depended on by any external app.

  **API surface changes (rolled into the `1.0.0` release):**

  - `<AppShell>` now requires a `variant` prop: `"auth" | "workspace" | "chat"`. Composition is config-driven via `iconRail`, `contextRail`, `rightPanel`, `globalActions`, and `auth` props.
  - `MobileHeader`, `MobileBottomNav`, `MobileDrawers`, `ShellAuthFrame`, and `ShellAuthThemeToggle` are removed. Their behavior is now internal to `<AppShell variant="auth">` and `<AppShell variant="workspace">`. The viewport switch is automatic.

  **New:**

  - Chromatic viewport modes (`desktop`, `ipad`, `mobile`) configured in `.storybook/preview.ts`.
  - `pnpm check:stories` lint script enforces story authoring conventions (banned export names, banned parameter shapes, story budget per file).
  - `docs/STORIES.md` authoring guide.

  **Migration:**
  Replace hand-composed shells with the new variant API:

  ```tsx
  <AppShell>
    <ShellHeader />
    <MobileHeader />
    <AppShellBody>
      <IconRail mainItems={items} />
      <ContextRail module={module} />
      <ShellMain>{children}</ShellMain>
      <RightPanel panelViews={views} />
    </AppShellBody>
    <MobileBottomNav />
    <MobileDrawers menuItems={items} module={module} panelViews={views} />
  </AppShell>
  ```

  ```tsx
  <AppShell
    variant="workspace"
    iconRail={{ mainItems: items }}
    contextRail={{ appId: "inbox", module }}
    rightPanel={{ panelViews: views }}
  >
    {children}
  </AppShell>
  ```

### Patch Changes

- [#39](https://github.com/Medal-Social/meda/pull/39) [`28be52b`](https://github.com/Medal-Social/meda/commit/28be52bcef5f198fb0eb917a3e8e94da3e5212ae) Thanks [@alioftech](https://github.com/alioftech)! - Adds Storybook authoring conventions ahead of the larger story-tree cleanup: Chromatic viewport modes (`desktop` 1280, `ipad` 768, `mobile` 390), `pnpm check:stories` lint script (warn-only initially), and `docs/STORIES.md` authoring guide. Declares `engines.node >= 22` since the lint script uses `fs.globSync`. No runtime behavior, exports, or rendered components changed.

- [#41](https://github.com/Medal-Social/meda/pull/41) [`2775ad9`](https://github.com/Medal-Social/meda/commit/2775ad9c6f4ed028d74970251d44ad98759a8921) Thanks [@alioftech](https://github.com/alioftech)! - Storybook navigation polish: AppShell now sits directly under Foundations to match its centrality, and its child stories render in Workspace → Auth → Chat → Docs order. Drops the dead `Shell v2` and `Chat` top-level entries from the storySort and updates the Get Started introduction + demo navigation labels to match the new IA. No runtime or API change.

## 1.0.0

### Major Changes

- [#27](https://github.com/Medal-Social/meda/pull/27) [`e9eac4c`](https://github.com/Medal-Social/meda/commit/e9eac4c0238f615af5b993c08211ea1f2108e842) Thanks [@alioftech](https://github.com/alioftech)! - Shell v2 — breaking rewrite.

  - 4-layer token system shipped in package (canonical contract from
    `00-design-system.lib.pen` — brand purple ramp + neutral zinc + status
    ramps + surface primitives + shell semantic).
  - New components: AppShell, AppShellBody, ShellHeader (opinionated 56px),
    WorkspaceSwitcher, AppTabs, PanelToggle, IconRail (60px no expand,
    hover tooltip), RailDivider, ContextRail (resizable, persisted),
    ResizableShell, ShellMain (3 layouts), RightPanel (4 modes), MobileHeader,
    MobileBottomNav, MobileDrawers, CommandPalette (⌘K), ThemeToggle,
    MedalSocialMark.
  - Removed: ShellFrame, ShellHeaderFrame, ShellAppRail, ShellModuleNav,
    ShellPanelRail, ShellPanelToggle, NavigationArea, ShellState (use the
    new MedaShellProvider + v2 components).
  - Removed types from public surface (preserved at
    `@medalsocial/meda/shell/extras` for apps using ported legacy components):
    ShellContentLayout, ShellViewportBand, ShellTab, ShellNavItem,
    ShellRailItem, ShellModuleDefinition, ShellPanelDefinition,
    ShellCommandDefinition, ShellRouteContext, ShellHostAdapter,
    ShellViewDefinition.
  - Tailwind v4 theme bridge at `@medalsocial/meda/styles` (CSS-first via
    `@theme inline`; consumers `@import` it once). Removed `./styles.css`
    and `./tailwind.preset` exports.
  - Framework support: Vite + React, Next.js 14+ App Router, generic React.
    Optional `next-themes` peer-dep for `themeAdapter='next-themes'`.
  - See PR description for the full breaking-change list and migration
    guide.

### Minor Changes

- [#30](https://github.com/Medal-Social/meda/pull/30) [`4f6035c`](https://github.com/Medal-Social/meda/commit/4f6035c256f544e23988667622fc256360518302) Thanks [@alioftech](https://github.com/alioftech)! - Add the `@medalsocial/meda/marketing` subpath with framework-agnostic marketing components: `MarketingCallout`, `MarketingContact`, `MarketingLeadMagnet`, and shared CTA rendering. Storybook, demo, and registry entries now expose a Marketing category.

- [#30](https://github.com/Medal-Social/meda/pull/30) [`4f6035c`](https://github.com/Medal-Social/meda/commit/4f6035c256f544e23988667622fc256360518302) Thanks [@alioftech](https://github.com/alioftech)! - Bring meda into compliance with Medal-Social's design-system testing policy:

  - **Storybook 10** with `@storybook/react-vite`, `@storybook/addon-a11y`, and `@storybook/addon-themes`. One `*.stories.tsx` colocated next to every primitive in `chat/`, `panel/`, `shell/`, `timeline/`, and `voice/` (~27 stories total, deterministic data so visual review is stable). Storybook now mirrors the demo's Tailwind + tokens pipeline via `src/__stories__/storybook-globals.css` so primitives render with their production styling.
  - **Chromatic visual review** via `.github/workflows/chromatic.yml`, publishing Storybook for pull requests and pushes targeting `dev` or `prod` with the `CHROMATIC_PROJECT_TOKEN` repository secret. Chromatic owns UI diff review state, so PNG snapshot baselines are not committed to the repo.
  - **`size-limit`** with one entry per published export (`main`, `chat`, `panel`, `shell`, `timeline`, `voice`, `styles.css`). Limits set at current measured size + ~15 % headroom; new CI job in `ci.yml` fails the build on a breach. Bump rule documented in `CONTRIBUTING.md`.
  - **Per-folder a11y test files** (`src/<section>/wcag.test.tsx`) covering every primitive with `expect(await axe(container)).toHaveNoViolations()`. Replaces the earlier 3-component `src/__tests__/wcag.test.tsx`. The vitest-axe matcher type augmentation moved to `src/__tests__/vitest-axe.d.ts` and the value-side `expect.extend` to `vitest.setup.ts` so each new test file is a thin import + render.

  No changes to the public component API. Stories and tests are dev-only — `tsconfig.build.json` excludes `*.stories.tsx`, `__stories__/`, `__tests__/`, and `tests/` so they never reach the published `dist/`.

- [#20](https://github.com/Medal-Social/meda/pull/20) [`894d434`](https://github.com/Medal-Social/meda/commit/894d434d469fce6b639a857704d1b39a6de49ff1) Thanks [@alioftech](https://github.com/alioftech)! - Add three new subpath exports backing the pilot-talk Activity surface and any other Medal app needing timeline/chat/inspector primitives:

  - **`@medalsocial/meda/timeline`** — `<TimelineRail>` (composite) plus `<DateSwitcher>`, `<LiveIndicator>`, `<EventCard>`, `<TimelineTape>`, `<ScrubBar>`. Generic over a `TimelineEvent[]` shape; sticky LIVE pinning + auto-follow + jump-to-live built in.
  - **`@medalsocial/meda/chat`** — `<TranscriptStream>` (composite) plus `<TurnCard>`, `<ToolCallBlock>`, `<LatencyBadge>`, `<LatencyBreakdown>`. Per-turn play, per-stage latency, inline tool blocks.
  - **`@medalsocial/meda/panel`** — `<Inspector>` (composite) plus `<InspectorField>`, `<InspectorJSON>`. Tabbed property panel with token-keyed JSON pretty-print.

  All primitives are pure presentational, consume Meda's shadcn-semantic tokens, ship a Storybook-style demo route in `demo/`, and pass `vitest-axe` WCAG AA.

### Patch Changes

- [#30](https://github.com/Medal-Social/meda/pull/30) [`4f6035c`](https://github.com/Medal-Social/meda/commit/4f6035c256f544e23988667622fc256360518302) Thanks [@alioftech](https://github.com/alioftech)! - Add Storybook foundation documentation and token reference pages to the Meda demo site.

## 0.2.0

### Minor Changes

- [#15](https://github.com/Medal-Social/meda/pull/15) [`ea97961`](https://github.com/Medal-Social/meda/commit/ea97961259a94aea35bdd7e211569e05088a0d9d) Thanks [@alioftech](https://github.com/alioftech)! - VoiceOrb rebuilt with Three.js + R3F + GLSL shaders for production-quality audio-reactive animation. Public API preserved; new optional `outputLevel` prop for TTS playback reactivity. Adapted from ElevenLabs UI's MIT-licensed orb component with Meda token-driven theming and 5-phase state model.

- [#15](https://github.com/Medal-Social/meda/pull/15) [`ea97961`](https://github.com/Medal-Social/meda/commit/ea97961259a94aea35bdd7e211569e05088a0d9d) Thanks [@alioftech](https://github.com/alioftech)! - Add `/voice` subpath export with voice interaction primitives:

  - `useMicCapture()` hook for mic capture with AudioWorklet + RMS level
  - `<VoiceOrb>` glass-orb mic button with phase + voice-level reactivity
  - `<VoiceLevel>` level meter (bars / wave / ring variants)
  - `<VoiceStatusPill>` phase indicator badge

  Used by pilot-talk for hold-to-talk UI. The hook ships its AudioWorklet inline via Blob URL so consumers don't need to copy worklet files into their public dir.

## 0.1.1

### Patch Changes

- [#1](https://github.com/Medal-Social/meda/pull/1) [`46b31eb`](https://github.com/Medal-Social/meda/commit/46b31eb0134c1b56dc004d5304dfcf0551b63ecb) Thanks [@alioftech](https://github.com/alioftech)! - Add `.js` extensions to all relative imports in source so the emitted `dist/` is valid under Node ESM and Vitest's ESM loader.

  Previously, bundlers (Vite/rolldown/webpack) would fill in missing extensions at build time, so apps that bundled the library worked fine. But consumers running the library under raw Node ESM — notably Vitest — hit `Cannot find module './shell/public'` because the emitted JS carried bare `./X` imports that Node ESM won't resolve. This patch fixes packaging without changing any runtime behavior or public API.
