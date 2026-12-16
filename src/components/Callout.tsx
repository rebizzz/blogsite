import type { ReactNode } from 'react';

type CalloutType = 'note' | 'tip' | 'warn';

interface CalloutProps {
  readonly type?: CalloutType;
  readonly title?: string;
  readonly children: ReactNode;
}

const DEFAULT_TITLES: Record<CalloutType, string> = {
  note: 'Note',
  tip: 'Tip',
  warn: 'Warning',
};

export function Callout({ type = 'note', title, children }: CalloutProps) {
  const heading = title ?? DEFAULT_TITLES[type];

  return (
    <aside className={`callout callout-${type}`}>
      <div className="callout-title">{heading}</div>
      <div className="callout-body">{children}</div>
    </aside>
  );
}
