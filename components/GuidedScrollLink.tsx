"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { prefersReducedMotion, requestGuidedScroll } from "@/lib/guidedScroll";

/**
 * A link that opens a page at its top, which then scrolls itself down to the
 * box `#target` and waves its heading (lib/guidedScroll.ts,
 * components/GetInvolved/WaveHeading.tsx), as the scrolled masthead's
 * Advertise and Submit links do. `href` should end in `#target`: new tabs,
 * modified clicks and reduced motion follow it as a plain link instead.
 */
export default function GuidedScrollLink({
  href,
  target,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { href: string; target: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0 || prefersReducedMotion()) return;
        e.preventDefault();
        requestGuidedScroll(target);
        router.push(href.split("#")[0]);
      }}
      {...props}
    />
  );
}
