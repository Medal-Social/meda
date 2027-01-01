'use client';

/**
 * Telegram channel post: the message on its bubble with the link preview
 * (unless switched off), a poll, and the inline buttons under it.
 */

import { Pin } from 'lucide-react';
import { memo } from 'react';
import { usePreviewConfig } from '../config.js';
import { ChatMessage } from '../shared/chat-message.js';
import { keyed } from '../shared/keyed.js';
import type { PreviewRenderProps } from '../types.js';

function Poll({ props }: { props: PreviewRenderProps }) {
  const { texts } = usePreviewConfig();
  const poll = props.post.poll;
  if (!poll) return null;
  return (
    <div className="mt-2 space-y-1.5" data-telegram-poll="">
      {poll.question ? <p className="text-sm font-semibold">{poll.question}</p> : null}
      <p className="text-xs text-(--pp-muted)">{texts.telegram.poll}</p>
      {keyed(poll.options, String).map(({ key, item: option }) => (
        <div key={key} className="flex items-center gap-2 text-sm">
          <span
            className="size-4 shrink-0 rounded-full border-2 border-(--pp-muted)"
            aria-hidden="true"
          />
          <span className="min-w-0 break-words">{option}</span>
        </div>
      ))}
    </div>
  );
}

function TelegramRenderer(props: PreviewRenderProps) {
  const { texts } = usePreviewConfig();
  const buttons = props.post.buttons ?? [];
  return (
    <div data-telegram-format={props.format}>
      {props.post.pinned ? (
        <p
          className="flex items-center gap-1.5 border-b border-(--pp-border) bg-(--pp-surface) px-4 py-2 text-xs font-medium text-(--pp-link)"
          data-telegram-pinned=""
        >
          <Pin className="size-3.5" aria-hidden="true" />
          {texts.telegram.pinned}
        </p>
      ) : null}
      <ChatMessage props={props} style="bubble">
        {props.format === 'poll' ? <Poll props={props} /> : null}
      </ChatMessage>
      {buttons.length > 0 ? (
        <div className="space-y-1 px-4 ps-[4.25rem] pb-3" data-telegram-buttons="">
          {keyed(buttons, (row) => row.map((button) => button.text).join('|')).map(
            ({ key, item: row }) => (
              <div key={key} className="flex gap-1">
                {keyed(row, (button) => `${button.text}|${button.url}`).map(
                  ({ key: buttonKey, item: button }) => (
                    <span
                      key={buttonKey}
                      className="min-w-0 flex-1 truncate rounded-lg bg-(--pp-surface) px-2 py-1.5 text-center text-sm font-medium text-(--pp-link)"
                    >
                      {button.text}
                    </span>
                  )
                )}
              </div>
            )
          )}
        </div>
      ) : null}
    </div>
  );
}

export default memo(TelegramRenderer);
