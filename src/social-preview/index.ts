/**
 * `@medalsocial/meda/social-preview`: how a post will look on each network.
 *
 * Importing this loads no network: each renderer is a lazy chunk, fetched when
 * its preview is first shown. It is not part of the package root on purpose.
 */

export {
  type MediaSize,
  type PreviewImageProps,
  type PreviewVideoProps,
  type SocialPreviewConfig,
  SocialPreviewProvider,
} from './config.js';
export type { PreviewDuration, PreviewFormatters } from './formatters.js';
export { linkCardUrl } from './link-card.js';
export { previewAspect, resolvePreviewFormat } from './model/format.js';
export { type RichTextToken, tokenizeRichText } from './model/rich-text.js';
export { networkLabel } from './network-label.js';
export { preloadSocialPreview } from './registry.js';
export {
  type AspectRatio,
  DEFAULT_PREVIEW_RULES,
  type PreviewNetworkFormat,
  type PreviewNetworkRules,
  type PreviewRules,
  type SeeMoreCutoff,
  type TextRange,
} from './rules.js';
export { DocumentCarousel, type DocumentCarouselProps } from './shared/document-carousel.js';
export { SnapCarousel, type SnapCarouselProps } from './shared/snap-carousel.js';
export { SocialPreview, type SocialPreviewProps } from './social-preview.js';
export { SocialPreviewThumbnail } from './social-preview-thumbnail.js';
export {
  DEFAULT_SOCIAL_PREVIEW_TEXTS,
  type SocialPreviewTextOverrides,
  type SocialPreviewTexts,
} from './texts.js';
export { type NetworkPalette, X_DIM_PALETTE } from './theme.js';
export type {
  PreviewDate,
  PreviewEmbed,
  PreviewFrame,
  PreviewIdentity,
  PreviewLink,
  PreviewMediaItem,
  PreviewMentionRange,
  PreviewNetworkId,
  PreviewPoll,
  PreviewPost,
  PreviewTheme,
  PreviewThreadItem,
} from './types.js';
