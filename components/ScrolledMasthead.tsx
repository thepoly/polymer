"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Menu, Search } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { openSearchOverlay } from "@/components/SearchOverlayHost";
import { prefersReducedMotion, requestGuidedScroll } from "@/lib/guidedScroll";
import { openSiteMenu } from "@/components/siteMenu";

/** Where the bar appears on a page without the desktop masthead */
const FALLBACK_SHOW_AFTER_PX = 220;

/**
 * True once the masthead has scrolled fully off the top, so the two logos
 * are never on screen together: on computers the desktop masthead (logo,
 * section links and the rule under them, plus the live strip when there is
 * one), on tablets the phone-style header (logo, then the date under a rule).
 */
function mastheadGone() {
  const rule = document.querySelector("header [data-section-rule]");
  if (rule && rule.getBoundingClientRect().height > 0) return rule.getBoundingClientRect().bottom <= 0;
  const header = Array.from(document.querySelectorAll("header[data-site-header]")).find(
    (h) => h.getBoundingClientRect().height > 0,
  );
  if (header) return header.getBoundingClientRect().bottom <= 0;
  return window.scrollY > FALLBACK_SHOW_AFTER_PX;
}

const AP_MONTHS = ["Jan.", "Feb.", "March", "April", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Monday, Nov. 30, 2026" (AP style) */
export function formatApDate(date: Date) {
  return `${WEEKDAYS[date.getDay()]}, ${AP_MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

// The date is the reader's, so it's filled in after hydration
const subscribeToHydration = (callback: () => void) => {
  const timeout = window.setTimeout(callback, 0);
  return () => window.clearTimeout(timeout);
};
const useToday = () => useSyncExternalStore(subscribeToHydration, () => formatApDate(new Date()), () => "");

const iconLinkClass =
  "flex h-8 w-8 items-center justify-center text-text-main transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";
const textLinkClass =
  "font-meta text-[12px] font-bold uppercase tracking-[0.06em] text-text-main transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";

/**
 * The slim bar that replaces the masthead once a reader scrolls past it, on
 * tablets and computers: date, logo, then the Poly's accounts, Advertise,
 * Submit and search. Tablets also get the menu button, before the date, and
 * a tighter fit: a smaller logo, and Advertise only from 900px wide, so the
 * logo stays centred on an iPad (the menu's Get involved covers
 * advertising). Phones keep their own bar.
 */
export default function ScrolledMasthead() {
  const [visible, setVisible] = useState(false);
  const today = useToday();
  const { isDarkMode, logoSrcs } = useTheme();
  const logoSrc = isDarkMode ? logoSrcs.desktopDark : logoSrcs.desktopLight;
  const router = useRouter();

  // Advertise and Submit open Get Involved at its top, which then scrolls
  // itself down to the Advertise box or "Share your view" and waves its
  // heading (components/GetInvolved/WaveHeading.tsx). New tabs and reduced
  // motion follow the plain #advertise / #opinion link instead.
  const openGetInvolvedAt = (target: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0 || prefersReducedMotion()) return;
    e.preventDefault();
    requestGuidedScroll(target);
    router.push("/get-involved");
  };

  useEffect(() => {
    const onScroll = () => setVisible(mastheadGone());
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      // Slides down from above the window as the masthead leaves, and back
      // up as it returns. Reduced motion: it just appears.
      className={`fixed top-0 left-0 right-0 z-[51] hidden border-b border-border-main bg-bg-main transition-[translate,visibility] motion-reduce:transition-none md:block ${
        visible
          ? "visible translate-y-0 duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)]"
          : "invisible -translate-y-full duration-[180ms] ease-[cubic-bezier(0.4,0,1,1)]"
      }`}
      // Out of the tab order and the accessibility tree until it shows
      inert={!visible}
    >
      <div className="mx-auto grid h-[56px] max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 lg:gap-6 xl:px-[30px]">
        <div className="flex min-w-0 items-center">
          {/* Tablets: the site menu (computers have the section links) */}
          <button
            type="button"
            onClick={(e) => openSiteMenu(e.currentTarget)}
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-controls="mobile-menu"
            className="-ml-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-text-main focus-visible:outline-2 focus-visible:outline-accent lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="whitespace-nowrap font-meta text-[12px] font-medium uppercase tracking-[0.06em] text-text-main" suppressHydrationWarning>
            {today}
          </span>
        </div>

        <Link href="/" aria-label="The Polytechnic, home page" className="relative block h-[36px] w-[200px] lg:h-[40px] lg:w-[250px]">
          <Image src={logoSrc} alt="The Polytechnic" fill className="object-contain" />
        </Link>

        <div className="flex items-center justify-end gap-3.5 whitespace-nowrap lg:gap-5">
          <div className="flex items-center gap-0 lg:gap-1">
            <a href="https://www.instagram.com/rpipoly/" target="_blank" rel="noopener noreferrer" aria-label="The Poly on Instagram" className={iconLinkClass}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="17.4" cy="6.6" r="1.2" />
              </svg>
            </a>
            {/* A short link (`redirects` collection, path "discord"), so a
                new invite is a CMS edit, not a deploy */}
            <a href="/discord" target="_blank" rel="noopener noreferrer" aria-label="The Poly on Discord" className={iconLinkClass}>
              <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="currentColor" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.211.375-.445.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
            </a>
            <a href="mailto:eic@poly.rpi.edu" aria-label="Email the editor in chief" className={iconLinkClass}>
              <Mail className="h-[19px] w-[19px]" aria-hidden="true" />
            </a>
          </div>

          <Link href="/get-involved#advertise" onClick={openGetInvolvedAt("advertise")} className={`${textLinkClass} hidden min-[900px]:inline`}>
            Advertise
          </Link>
          <Link href="/get-involved#opinion" onClick={openGetInvolvedAt("opinion")} className={textLinkClass}>
            Submit
          </Link>

          <button
            type="button"
            onClick={() => openSearchOverlay()}
            aria-label="Search"
            className="-mr-1.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-main transition-colors hover:bg-black/6 focus-visible:outline-2 focus-visible:outline-accent dark:hover:bg-white/10"
          >
            <Search className="h-[20px] w-[20px]" strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
