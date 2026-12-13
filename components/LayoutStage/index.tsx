"use client";

import { useEffect, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Lets Newsroom, in the window around this page, arrange it. A new layout is
 * drawn in place, without the page loading again; links go nowhere; and
 * Newsroom is told each time the page has been drawn. Both ends are this site.
 */
export default function LayoutStage() {
  const router = useRouter();
  const pathname = usePathname();
  const [drawing, start] = useTransition();

  useEffect(() => {
    const told = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const draft = (event.data as { layout?: unknown } | null)?.layout;
      if (typeof draft === "string") start(() => router.replace(`${pathname}?draft=${draft}`, { scroll: false }));
    };
    const stay = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest?.("a, form")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("message", told);
    document.addEventListener("click", stay, true);
    return () => {
      window.removeEventListener("message", told);
      document.removeEventListener("click", stay, true);
    };
  }, [router, pathname]);

  useEffect(() => {
    if (!drawing) window.parent.postMessage({ drawn: window.location.search }, window.location.origin);
  });

  return (
    <style>{`
      a[href*="#slot:"][href*="~~"] > * { visibility: hidden; }
      a[href*="#slot:"][href*="~~"] { display: block; min-height: 72px; }
      header, footer { pointer-events: none; }
    `}</style>
  );
}
