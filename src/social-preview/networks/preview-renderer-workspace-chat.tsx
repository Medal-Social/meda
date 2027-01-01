'use client';

/**
 * Slack, Microsoft Teams and Google Chat: the message as the channel or
 * space shows it — Slack flat with a square avatar, Teams on its card,
 * Google Chat flat — with photos and the unfurled link.
 */

import { memo } from 'react';
import { ChatMessage } from '../shared/chat-message.js';
import type { PreviewRenderProps } from '../types.js';

function WorkspaceChatRenderer(props: PreviewRenderProps) {
  const { network } = props.post;
  return (
    <div data-workspace-chat={network}>
      <ChatMessage
        props={props}
        style={network === 'teams' ? 'bubble' : 'flat'}
        avatarShape={network === 'slack' ? 'square' : 'circle'}
      />
    </div>
  );
}

export default memo(WorkspaceChatRenderer);
