import React from "react";
import Link from "next/link";

/** The Poly's accounts (as listed on /contact) */
export const SOCIAL_LINKS: { name: string; handle: string; href: string; icon: React.ReactNode }[] = [
  {
    name: "Instagram",
    handle: "@rpipoly",
    href: "https://www.instagram.com/rpipoly/",
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.4" cy="6.6" r="1.2" />
      </>
    ),
  },
  {
    name: "X",
    handle: "@RPIPoly",
    href: "https://x.com/RPIPoly",
    icon: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />,
  },
  {
    name: "Facebook",
    handle: "The Polytechnic",
    href: "https://www.facebook.com/thepolytechnic",
    icon: <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.19 2.24.19v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />,
  },
];

const linkClass =
  "font-meta text-[14px] font-semibold text-text-main underline decoration-rule underline-offset-4 transition-colors hover:text-accent hover:decoration-accent focus-visible:outline-2 focus-visible:outline-accent";

/** Tips, op-eds and joining the staff, then the social accounts */
export default function ReaderLinks() {
  return (
    <>
      <section aria-labelledby="home-tips">
        <h2 id="home-tips" className="font-copy text-[22px] font-medium leading-[1.15] text-text-main">
          Know something we should cover?
        </h2>
        <ul className="mt-2.5 flex flex-col gap-2">
          <li>
            <a href="mailto:news@poly.rpi.edu?subject=News%20tip" className={linkClass}>
              Send the newsroom a tip
            </a>
          </li>
          <li>
            <Link href="/submit" className={linkClass}>
              Submit an op-ed or letter
            </Link>
          </li>
          <li>
            <Link href="/get-involved" className={linkClass}>
              Join The Poly
            </Link>
          </li>
        </ul>
      </section>
      <section aria-labelledby="home-follow">
        <h2 id="home-follow" className="font-meta text-[12px] font-semibold uppercase tracking-[0.1em] text-text-muted">
          Follow The Poly
        </h2>
        <ul className="mt-2.5 flex gap-2.5">
          {SOCIAL_LINKS.map((s) => (
            <li key={s.name}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.name}: ${s.handle}`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-rule text-text-main transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current">
                  {s.icon}
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
