'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Moon, Search, Sun } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { openSearchOverlay } from '@/components/SearchOverlayHost';
import ArticleSectionMenu from '@/components/ArticleSectionMenu';
import ScrolledMasthead from '@/components/ScrolledMasthead';
import sectionStyles from '@/components/Article/ArticleSectionLabel.module.css';
import posthog from 'posthog-js';

type Props = {
  title?: string;
  richTitle?: React.ReactNode;
  section?: string;
  hideUntilScroll?: boolean;
};

const HOME_SCROLL_THRESHOLD = 220;
const SCROLLBAR_HEIGHT = 56;

const shareOptions = [
  { label: 'Copy link', icon: 'link' },
  { label: 'Email', icon: 'email' },
  { label: 'Facebook', icon: 'facebook' },
  { label: 'X', icon: 'x' },
  { label: 'LinkedIn', icon: 'linkedin' },
  { label: 'WhatsApp', icon: 'whatsapp' },
  { label: 'Reddit', icon: 'reddit' },
];
function triggerThemeTransition(x: number, y: number, apply: () => void) {
  const root = document.documentElement;
  const maxR = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  root.style.setProperty('--theme-x', `${x}px`);
  root.style.setProperty('--theme-y', `${y}px`);
  root.style.setProperty('--theme-r', `${maxR}px`);

  if ('startViewTransition' in document && typeof document.startViewTransition === 'function') {
    root.classList.add('theme-switching');
    const t = document.startViewTransition(() => apply());
    t.finished.then(() => root.classList.remove('theme-switching'));
  } else {
    apply();
  }
}

function ShareIcon({ type, className }: { type: string; className?: string }) {
  const cls = className || 'w-5 h-5';
  switch (type) {
    case 'link':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
    case 'email':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case 'x':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
        </svg>
      );
    default:
      return null;
  }
}

const ARTICLE_LOGO_SHIFT_THRESHOLD = 100;

export default function ArticleScrollBar({ title, richTitle, section, hideUntilScroll = false }: Props) {
  const isHome = !title || !section;
  // Home / hideUntilScroll: controls whether the whole bar fades in.
  // Phones keep the centered logo. Larger screens switch the center to
  // section/title navigation after scrolling.
  const [visible, setVisible] = useState(!isHome && !hideUntilScroll);
  const [atTop, setAtTop] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isDarkMode, toggleDarkMode, logoSrcs } = useTheme();

  const logoSrc = isDarkMode ? logoSrcs.mobileDark : logoSrcs.mobileLight;
  const sectionLabel = section ? section.charAt(0).toUpperCase() + section.slice(1) : '';
  const sectionHref = section ? `/${section.toLowerCase()}` : '/';

  useEffect(() => {
    const toolbar = toolbarRef.current;
    const viewport = isHome ? null : window.visualViewport;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const tabletUp = window.matchMedia('(min-width: 768px)');
    const photoUsesStandardHeader = window.matchMedia('(max-width: 639px)');
    let positionedInVisualViewport = false;

    const resetViewportPosition = () => {
      if (!toolbar || !positionedInVisualViewport) return;
      toolbar.style.removeProperty('translate');
      toolbar.style.removeProperty('width');
      positionedInVisualViewport = false;
    };

    const handleScroll = () => {
      let y = window.scrollY;
      if (isHome) {
        setVisible(y > HOME_SCROLL_THRESHOLD);
        return;
      }

      // Chromium pans the visible viewport separately during pinch zoom.
      // Fixed positioning alone keeps the toolbar at the layout viewport's origin.
      if (toolbar && viewport && desktop.matches && viewport.scale > 1) {
        toolbar.style.translate = `${viewport.offsetLeft}px ${viewport.offsetTop}px`;
        toolbar.style.width = `${viewport.width}px`;
        positionedInVisualViewport = true;
        y += viewport.offsetTop;
      } else {
        resetViewportPosition();
      }

      if (hideUntilScroll) {
        // Photofeature desktop: hero is h-screen with its own header overlay.
        // Wait until the hero has scrolled most of the way out before fading
        // the bar in, so it doesn't double up on the in-hero header.
        // On mobile (< sm), the photofeature falls back to the standard
        // text header layout, so the bar should behave normally (always on).
        if (photoUsesStandardHeader.matches) {
          setVisible(true);
        } else {
          const threshold = Math.max(HOME_SCROLL_THRESHOLD, window.innerHeight - SCROLLBAR_HEIGHT);
          setVisible(y > threshold);
        }
      }
      setAtTop(!tabletUp.matches || y <= ARTICLE_LOGO_SHIFT_THRESHOLD);
      if (y > ARTICLE_LOGO_SHIFT_THRESHOLD + 50) setShareOpen(false);
    };

    const handleViewportChange = () => {
      if (desktop.matches) handleScroll();
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    viewport?.addEventListener('scroll', handleViewportChange, { passive: true });
    viewport?.addEventListener('resize', handleViewportChange);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      viewport?.removeEventListener('scroll', handleViewportChange);
      viewport?.removeEventListener('resize', handleViewportChange);
      resetViewportPosition();
    };
  }, [isHome, hideUntilScroll]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    if (shareOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [shareOpen]);

  const handleShare = (type: string) => {
    const url = window.location.href;
    const text = title ?? '';

    switch (type) {
      case 'link':
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        posthog.capture("article_shared", {
          share_method: "link",
          article_title: title,
          article_section: section,
        });
        return;
      case 'email':
        window.open(`mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}`);
        break;
      case 'facebook':
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`);
        break;
      case 'x':
        window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
        break;
      case 'linkedin':
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`);
        break;
      case 'whatsapp':
        window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`);
        break;
      case 'reddit':
        window.open(`https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`);
        break;
    }
    posthog.capture("article_shared", {
      share_method: type,
      article_title: title,
      article_section: section,
    });
    setShareOpen(false);
  };

  const toolbar = (
    <div
      ref={toolbarRef}
      // Home mode hands tablet and desktop widths to ScrolledMasthead (below)
      className={`fixed top-0 left-0 right-0 z-[51] bg-bg-main border-b border-border-main ${isHome ? 'md:hidden' : ''}`}
      // Invisible until scrolled to: out of the tab order and the
      // accessibility tree until then too
      inert={(isHome || hideUntilScroll) && !visible}
      style={{
        opacity: (isHome || hideUntilScroll) && !visible ? 0 : 1,
        pointerEvents: (isHome || hideUntilScroll) && !visible ? 'none' : 'auto',
        transition: 'opacity 0.1s ease-in-out',
      }}
    >
      <div className="relative flex items-center h-[56px] px-4 md:px-6">
        {/* Left logo: hidden on articles while at top (a centered copy shows
            there instead); always shown on home mode. */}
        <Link
          href="/"
          className={`shrink-0 transition-opacity duration-300 ease-out ${!isHome ? 'hidden lg:block' : ''} ${
            !isHome && atTop ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          aria-hidden={!isHome && atTop ? true : undefined}
          // Hidden copies are taken out of the tab order too
          tabIndex={!isHome && atTop ? -1 : undefined}
          aria-label="The Polytechnic, home page"
        >
          <div className="relative h-[56px] w-[180px]">
            <Image
              src={logoSrc}
              alt="The Polytechnic"
              fill
              className="object-contain object-left"
            />
          </div>
        </Link>

        {/* Phones keep this logo centered; tablets and desktops replace it
            with section/title navigation after scrolling. */}
        {!isHome && (
          <Link
            href="/"
            className={`absolute left-1/2 -translate-x-1/2 transition-opacity duration-300 ease-out ${
              atTop ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!atTop}
            tabIndex={atTop ? undefined : -1}
            aria-label="The Polytechnic, home page"
          >
            <div className="relative h-[56px] w-[calc(100vw-192px)] max-w-[180px]">
              <Image
                src={logoSrc}
                alt="The Polytechnic"
                fill
                className="object-contain"
              />
            </div>
          </Link>
        )}

        {/* Center: Section | Title — only in article mode, and only once
            the user has scrolled past the logo-shift threshold. */}
        {!isHome && (
          <div
            className={`hidden md:flex items-center gap-2 font-meta text-[13px] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 max-w-[50%] lg:max-w-[max(0px,min(50%,calc(100%_-_26.5rem)))] transition-opacity duration-300 ease-out ${
              atTop ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            aria-hidden={atTop}
          >
            <a
              href={sectionHref}
              tabIndex={atTop ? -1 : undefined}
              className={`${sectionStyles.sectionUnderline} font-bold uppercase tracking-wide text-text-main shrink-0 transition-colors hover:text-accent`}
            >
              {sectionLabel}
            </a>
            <span className="text-rule-strong shrink-0">|</span>
            <a
              href={sectionHref}
              tabIndex={atTop ? -1 : undefined}
              className="lg:hidden font-normal [&_strong]:font-normal [&_b]:font-normal text-text-muted truncate hover:text-accent"
            >
              {richTitle || title}
            </a>
            <span className="hidden lg:block font-normal [&_strong]:font-normal [&_b]:font-normal text-text-muted truncate">{richTitle || title}</span>
          </div>
        )}

        {/* Right: Theme toggle + share button */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              triggerThemeTransition(
                rect.left + rect.width / 2,
                rect.top + rect.height / 2,
                () => toggleDarkMode(),
              );
            }}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
              isDarkMode
                ? "text-text-main hover:bg-white hover:text-black"
                : "text-text-main hover:bg-black hover:text-white"
            }`}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          {isHome ? (
            <button
              onClick={() => openSearchOverlay()}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors shrink-0 ${
                isDarkMode
                  ? 'text-text-main hover:bg-white/10'
                  : 'text-text-main hover:bg-black/6'
              }`}
              aria-label="Search"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
          ) : (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShareOpen(!shareOpen)}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors shrink-0 ${
                isDarkMode
                  ? "text-text-main hover:bg-white/10"
                  : "text-text-main hover:bg-black/6"
              }`}
              aria-label="Share article"
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 122.88 98.86" fill="currentColor">
                <path fillRule="evenodd" clipRule="evenodd" d="M122.88,49.43L73.95,98.86V74.23C43.01,67.82,18.56,74.89,0,98.42c3.22-48.4,36.29-71.76,73.95-73.31l0-25.11L122.88,49.43L122.88,49.43z" />
              </svg>
            </button>

            {shareOpen && (
              <div className="absolute right-0 top-full mt-7 w-[220px] rounded-xl border border-border-main bg-bg-main shadow-[0_18px_44px_rgba(0,0,0,0.42)] z-[100]">
                <div className="absolute -top-[11px] right-[14px] h-5 w-5 rotate-45 border-l border-t border-border-main bg-bg-main" />
                <div className="relative overflow-hidden rounded-xl bg-bg-main">
                  <div className="px-4 pt-4 pb-2">
                    <h3 className="font-meta font-bold text-[15px] text-text-main">Share options</h3>
                  </div>
                  <div className="flex flex-col pb-1">
                    {shareOptions.map((opt, i) => (
                      <div key={opt.icon}>
                        {i > 0 && <div className="mx-4 border-t border-border-main" />}
                        <button
                          onClick={() => handleShare(opt.icon)}
                          className="flex items-center gap-3 px-4 py-2.5 font-meta text-[15px] text-text-main hover:bg-rule transition-colors text-left w-full"
                        >
                          <ShareIcon type={opt.icon} className="w-5 h-5 shrink-0" />
                          {opt.icon === 'link' && copied ? 'Copied!' : opt.label}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {!isHome && (
        <ArticleSectionMenu
          overPhotofeatureHero={hideUntilScroll && !visible}
          swipeToOpen={hideUntilScroll}
          onThemeToggle={() => triggerThemeTransition(window.innerWidth, 0, toggleDarkMode)}
        />
      )}
      {toolbar}
      {isHome && <ScrolledMasthead />}
    </>
  );
}
