---
'@medalsocial/meda': minor
---

A theme can now change every color in meda's components. New slots cover the main button (`--action`, its label, hover and disabled forms), a control that is on (`--fill`), a chosen place or option (`--selected`), quiet brand tints (`--soft`), raised layers (`--raised`, `--overlay-shadow`), the edge and tint of form controls (`--input-edge`, `--input-fill`), the brand accent (`--accent-ink`) and three more forms of each status color (`-soft`, `-text`, `-solid`). Each one has a Tailwind utility, such as `bg-action`.

Nothing to change in your app. Every existing token keeps its name and value, and an unset slot keeps the color meda used before. If your app already defines a variable with one of these names, meda's components now read it.

Dark mode and the name of a theme are separate signals: `data-mode="dark"` (or the `dark` class, as before) turns dark mode on, and `data-theme` can hold a theme's name. `data-theme="dark"` still works.

A few components look slightly different, because they used colors outside the tokens:

- Workflow builder: the steps are readable in dark mode, where their titles were white on near-white. In light mode the tints and edges shift a little.
- Workflow cards and header: the "Paused" label is a shade darker.
- Chat, timeline and the JSON inspector: green and blue labels use meda's own teal and blue, and are readable in dark mode.
