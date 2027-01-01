---
"@medalsocial/meda": minor
---

New entry `@medalsocial/meda/social-preview`: how a post will look on 17 networks and chat apps, plus a neutral look for any other.

- `SocialPreview` draws feed posts, carousels, Reels and Stories, Shorts, threads, polls, link cards, documents, offers and embeds, in each network's own light or dark colours, in a phone or desktop frame. Each network loads only when it is shown.
- `SocialPreviewThumbnail` is a light stand-in for a list. `SnapCarousel` and `DocumentCarousel` also work on their own, in an editor.
- `SocialPreviewProvider` takes the app's texts, language, date formats, network rules, image component and video player. Everything has a default.
- `editor` puts a text field in the place of the post's text.

`PostPreview` from `@medalsocial/meda/post-preview` works as before and is now deprecated. It will be removed in the next major version.
