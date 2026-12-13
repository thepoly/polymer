"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Lets Newsroom, in the window around this page, show a story as it will look.
 * Asked to, it is drawn afresh in place; links go nowhere; and Newsroom is told
 * each time the page has been drawn. Both ends are this site.
 */
export default function StoryStage() {
  const router = useRouter();
  const [drawing, start] = useTransition();

  useEffect(() => {
    const told = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if ((event.data as { redraw?: unknown } | null)?.redraw) start(() => router.refresh());
    };
    const stay = (event: Event) => {
      if (!(event.target as Element | null)?.closest?.("a, form")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("message", told);
    document.addEventListener("click", stay, true);
    document.addEventListener("submit", stay, true);
    return () => {
      window.removeEventListener("message", told);
      document.removeEventListener("click", stay, true);
      document.removeEventListener("submit", stay, true);
    };
  }, [router]);

  useEffect(() => {
    if (!drawing && window.parent !== window) window.parent.postMessage({ story: "drawn" }, window.location.origin);
  }, [drawing]);

  return <style>{`header, footer { pointer-events: none; }`}</style>;
}
