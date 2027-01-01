'use client';

/**
 * Discord: the webhook message with its attachments, its embeds (each with
 * its colour bar) and the unfurled link unless embeds are suppressed.
 */

import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { formatPreviewClock, previewInstant } from '../model/date.js';
import { ChatMessage } from '../shared/chat-message.js';
import { keyed } from '../shared/keyed.js';
import type { PreviewEmbed, PreviewRenderProps } from '../types.js';

function embedKey(embed: PreviewEmbed): string {
  return `${embed.title ?? ''}|${embed.url ?? ''}|${embed.description ?? ''}`;
}

const EMBED_IMAGE = { width: 800, fit: 'scale-down' as const, quality: 85 };

function Embed({ embed }: { embed: PreviewEmbed }) {
  const { Image } = usePreviewConfig();
  return (
    <div
      className="mt-2 max-w-md rounded border-s-4 bg-(--pp-surface) p-3"
      style={{ borderInlineStartColor: embed.color || 'var(--pp-border)' }}
      data-discord-embed=""
    >
      {embed.author ? <p className="mb-1 text-xs font-semibold">{embed.author}</p> : null}
      {embed.title ? (
        <p
          className={
            embed.url
              ? 'text-sm font-semibold wrap-anywhere text-(--pp-link)'
              : 'text-sm font-semibold wrap-anywhere'
          }
        >
          {embed.title}
        </p>
      ) : null}
      {embed.description ? (
        <p className="mt-1 text-sm break-words whitespace-pre-wrap">{embed.description}</p>
      ) : null}
      {embed.fields?.length ? (
        <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-2 text-sm">
          {keyed(embed.fields, (field) => `${field.name}|${field.value}`).map(
            ({ key, item: field }) => (
              <div key={key} className={field.inline ? 'min-w-0' : 'col-span-3'}>
                <dt className="font-semibold">{field.name}</dt>
                <dd className="break-words whitespace-pre-wrap">{field.value}</dd>
              </div>
            )
          )}
        </dl>
      ) : null}
      {embed.imageUrl ? (
        <Image
          src={embed.imageUrl}
          alt=""
          options={EMBED_IMAGE}
          loading="lazy"
          className="mt-2 max-h-72 w-auto rounded"
        />
      ) : null}
      {embed.footer ? <p className="mt-2 text-xs text-(--pp-muted)">{embed.footer}</p> : null}
    </div>
  );
}

function DiscordRenderer(props: PreviewRenderProps) {
  const config = usePreviewConfig();
  const instant = previewInstant(props.post.date, props.now);
  // The same formatter as the clock beside it, so both are in one time zone.
  const day = (at: number) => config.formatters.date(at, { dateStyle: 'short' }, config.locale);
  // Discord says «Today at 10:00» for today's messages and a date otherwise.
  const time =
    day(instant) === day(props.now)
      ? config.texts.discord.today(formatPreviewClock(props.post.date, props.now, config))
      : config.formatters.date(instant, { dateStyle: 'short', timeStyle: 'short' }, config.locale);
  return (
    <div data-discord-format={props.format}>
      <ChatMessage props={props} style="flat" time={time}>
        {props.post.linkPreviewDisabled
          ? null
          : keyed(props.post.embeds ?? [], embedKey).map(({ key, item }) => (
              <Embed key={key} embed={item} />
            ))}
      </ChatMessage>
    </div>
  );
}

export default memo(DiscordRenderer);
