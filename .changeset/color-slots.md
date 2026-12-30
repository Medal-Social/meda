---
'@medalsocial/meda': minor
---

A theme can now change every color in meda's components. New slots cover the main button (`--action`, its label and its hover form), a control that is on (`--fill`), a chosen place or option (`--selected`), quiet brand tints such as a chosen card (`--soft`), menus (`--raised`, `--overlay-shadow`), the edge and tint of form controls (`--input-edge`, `--input-fill`), the brand accent (`--accent-ink`) and more forms of the success, warning and info colors (`-soft`, `-text`, and `--success-solid`). Each color has a Tailwind utility, such as `bg-action`.

Nothing to change in your app. Every existing token keeps its name, and an unset slot keeps the color meda used before. If your app already defines a variable with one of these names, meda's components now read it.

The exception is an app that styles meda with its own Tailwind theme instead of `styles/bridge.css`: buttons, checkboxes, menus and the shell now read `--primary`, `--accent` and `--popover` directly, so those have to be complete colors (`#341456`, `oklch(…)`), not bare channels such as `222 47% 11%`.

Dark mode and the name of a theme are separate signals: `data-mode="dark"` (or the `dark` class, as before) turns dark mode on, and `data-theme` can hold a theme's name. `data-theme="dark"` still works.

A few components look slightly different, because they used colors outside the tokens:

- Workflow builder: the steps are readable in dark mode, where their titles were white on near-white. In light mode the tints and edges shift a little.
- Workflow cards and header: the "Paused" label is a shade darker.
- Chat, timeline and the JSON inspector: green and blue labels use meda's own teal and blue, and are readable in dark mode.
- Marketing buttons: on hover the fill fades as before, and the label no longer fades with it.
