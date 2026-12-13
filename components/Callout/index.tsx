import React from 'react';
import TransitionLink from '@/components/TransitionLink';
import { CALLOUTS, calloutHref, type CalloutKind, type StoryCallouts } from '@/lib/callouts';

export default function Callout({ kind, place, className = '' }: { kind: CalloutKind; place?: string | null; className?: string }) {
  const { title, text } = CALLOUTS[kind];
  return (
    <TransitionLink
      href={calloutHref(kind, place)}
      data-callout={kind}
      className={`group block border-y border-rule py-3 text-text-main transition-colors hover:border-accent ${className}`}
    >
      <span className="block font-copy text-[20px] font-bold leading-[1.15] transition-colors group-hover:text-accent">{title}</span>
      <span className="mt-0.5 block font-copy text-[16px] font-normal leading-[1.3]">{text}</span>
    </TransitionLink>
  );
}

/** A story with the callouts that stand above and below it, if it has any. `spaced`: the story has its own room underneath. */
export function WithCallouts({ story, spaced = false, children }: { story: { callouts?: StoryCallouts }; spaced?: boolean; children: React.ReactNode }) {
  const { above, below, place } = story.callouts ?? {};
  if (!above && !below) return <>{children}</>;
  return (
    <div className="min-w-0">
      {above && <Callout kind={above} place={place && `${place}~above`} className="mb-4" />}
      {children}
      {below && <Callout kind={below} place={place && `${place}~below`} className={spaced ? 'mb-8' : 'mt-4'} />}
    </div>
  );
}
