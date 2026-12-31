import type { ReactNode } from 'react';

/** Where the post's text goes: the app's editor when it gave one, else the text if there is any. */
export function TextSlot({
  editor,
  text,
  className,
  children,
}: {
  editor: ReactNode;
  text: string;
  /** The text's own look, so an editor sits where the text did. */
  className?: string;
  children: ReactNode;
}) {
  if (editor) return <div className={className}>{editor}</div>;
  return text.trim() ? children : null;
}
