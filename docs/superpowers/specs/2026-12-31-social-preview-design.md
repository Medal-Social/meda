# Social preview: one version of the post previews

Date: 2026-12-31
Replaces: `2026-05-02-post-preview-design.md`

## Why

`src/post-preview` was copied from an app in May 2026. The app kept its own version and improved it; nothing used the copy. This module is the app's version, made free of the app, so there can be one.

## The two versions

| | `post-preview` (May) | App's version, now `social-preview` |
|---|---|---|
| Networks | 11 and a generic one | 17 and a generic one: adds Pinterest, Snapchat, Substack, Slack, Teams, Google Chat |
| Post types | Mostly one look per network | Threads, polls, quotes, albums, link cards, documents, Reels, Stories, Shorts, offers, embeds |
| Text | Shown whole, Latin tags only | Folded where the network folds it, tags in every script |
| Media | Images only | Photos and videos, cropped as each format is |
| Theme | One per network | The network's own light and dark |
| Like, share, … | Buttons that do nothing | Decoration: not focusable, not announced |
| Loading | All networks at once | One lazy chunk per network |

Kept from `post-preview`: editing in place (`editor`), other networks (`generic`), X's dim theme (`X_DIM_PALETTE`), Discord authors, fields and footers, and pinned Telegram posts.

Not carried over: made-up like counts, quiz polls, the media, emoji and mention picker slots (an app can put its own toolbar beside the preview or inside `editor`), and the character counter.

## Decisions

**A new entry, not a new `PostPreview`.** The old props describe a flat post and a class of dead buttons. Mapping them onto the new model would change how existing screens look in a minor version. `PostPreview` stays as it is, deprecated, until the next major. The new entry is not in the package root, so no page gets heavier by importing something else.

**Network rules are passed in.** An app that publishes posts has a table of what each network accepts, and its server needs that table too. Moving it here would make a server depend on a component package; copying it would let a preview promise what the app does not publish. So the app passes its own table (`rules`), and the type is only the part a preview reads. Meda has a small default with folds and crops for an app without a table. An app that has one should test that the two agree.

**Everything else from outside comes through one provider:** texts, language, date formats, the image component and the video player. Link cards are data: `linkCardUrl(post)` says which link, the app loads it and passes `link`.

**Network colours are fixed.** A preview copies a network's look, so its palette lives in `theme.ts` as plain values. Meda's own parts (the frame switch, the thumbnail, the generic network) use the color slots.

**Not compiled with the React Compiler.** The heavy parts are already memoized by hand. Compiled, all networks together are 62 KB gzip against 44 KB as written.
