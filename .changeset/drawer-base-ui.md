---
"@medalsocial/meda": minor
---

Phone drawers now run on Base UI's Drawer instead of `vaul`.

- The Menu, Module, Panels, AI and custom drawers, the mobile workspace sheet and the email builder's mobile sheets keep their look, swipe direction and focus return. Popovers, menus and selects opened inside a drawer stay tappable and scrollable, and closing a drawer no longer leaves `pointer-events: none` or `position: fixed` on `<body>` (the iOS "frozen page" bug).
- The Menu drawer closes when anything inside it navigates or opens an overlay outside it, such as a search button that opens a dialog. Before, only a tapped `<a>` closed it. Popups the drawer owns keep it open: Base UI popups nested in the drawer, and any popup whose trigger declares it (`aria-haspopup`, `aria-expanded` or `aria-controls`), even if it portals to `<body>`. Mark content `data-meda-drawer-keep-open` to opt it out.
- `vaul` is no longer a dependency, and `@base-ui/react` now needs `^1.10.0` (Drawer ignores presses from popups portaled inside it).
- Styling hooks: drawer popups expose `data-drawer-direction` (`top | bottom | left | right`) and Base UI's `data-swipe-direction`. `data-vaul-drawer-direction` is still set but deprecated. The `[data-vaul-drawer][data-state="open"] { will-change: auto }` rule is gone from `styles.css` because Base UI sets no `will-change`.
- Side drawers pad for the safe areas (top, bottom and their edge) on notched phones.
