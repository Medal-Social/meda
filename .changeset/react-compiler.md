---
'@medalsocial/meda': minor
---

The package ships compiled with the React Compiler, so components skip work when their props have not changed. Nothing to configure, and no new dependency: the compiled code uses `react/compiler-runtime`, which is part of React 19.

Functions passed to a component (`renderLink`, `PanelView.render`, `renderCard`, a `BookingFormat`, …) must follow React's rules: the same function with the same arguments is no longer called again on every render. If one reads something that changes, pass a new function when it does.

`PanelViewsProvider` now updates an open panel as soon as its `views` change, also when nothing else in the shell renders.
