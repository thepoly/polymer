"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  type MutableRefObject,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  shouldAnimateHeaderTransition,
  shouldRenderAnimatedHeader,
} from "@/components/headerAnimationRoutes";
import { sectionSwipeArrived } from "@/components/sectionSwipe";

const INITIAL_SUCK_DURATION_MS = 400;
const INITIAL_SHOOT_DURATION_MS = 2000;
const ACCELERATED_SUCK_DURATION_MS = 300;
const ACCELERATED_SHOOT_DURATION_MS = 1200;
const NAVIGATION_FALLBACK_MS = 5000;
const INITIAL_ANIMATION_KEY = 1;
const HEADER_ANIMATION_EVENT = "poly-header-animation-speed-change";
type HeaderAnimationPhase = "idle" | "sucking" | "navigating" | "shooting";

type HeaderAnimationSpeed = "initial" | "accelerated";

type NavigationOptions = {
  href: string;
  currentPath: string;
  navigate: (href: string) => void;
  prefetch?: (href: string) => void;
};

type HeaderTransitionContextValue = {
  animationKey: number;
  phase: HeaderAnimationPhase;
  speed: HeaderAnimationSpeed;
  suckDurationMs: number;
  shootDurationMs: number;
  isSucking: boolean;
  isAnimating: boolean;
  navigateImmediately: (options: Pick<NavigationOptions, "href" | "navigate">) => void;
  triggerTransition: (options: NavigationOptions) => void;
};

const HeaderTransitionContext = createContext<HeaderTransitionContextValue | null>(
  null,
);
let hasSeenHeaderAnimationInMemory = false;

function clearTimer(timerRef: MutableRefObject<number | null>) {
  if (timerRef.current !== null) {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}

function getStoredHeaderAnimationSpeed(): HeaderAnimationSpeed {
  return hasSeenHeaderAnimationInMemory ? "accelerated" : "initial";
}

function subscribeToHeaderAnimationSpeed(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();
  window.addEventListener(HEADER_ANIMATION_EVENT, handleChange);

  return () => {
    window.removeEventListener(HEADER_ANIMATION_EVENT, handleChange);
  };
}

export default function HeaderTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const [animationKey, setAnimationKey] = useState(INITIAL_ANIMATION_KEY);
  const [phase, setPhase] = useState<HeaderAnimationPhase>(() =>
    shouldRenderAnimatedHeader(pathname) ? "shooting" : "idle",
  );
  const speed = useSyncExternalStore<HeaderAnimationSpeed>(
    subscribeToHeaderAnimationSpeed,
    getStoredHeaderAnimationSpeed,
    () => "initial",
  );

  const phaseRef = useRef<HeaderAnimationPhase>(
    shouldRenderAnimatedHeader(pathname) ? "shooting" : "idle",
  );
  const pendingNavigationRef = useRef(false);
  const pendingHrefRef = useRef<string | null>(null);

  const suckTimerRef = useRef<number | null>(null);
  const navigationTimerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearAllTimers = () => {
    clearTimer(suckTimerRef);
    clearTimer(navigationTimerRef);
    clearTimer(unlockTimerRef);
    clearTimer(fallbackTimerRef);
  };

  const suckDurationMs =
    speed === "initial" ? INITIAL_SUCK_DURATION_MS : ACCELERATED_SUCK_DURATION_MS;
  const shootDurationMs =
    speed === "initial" ? INITIAL_SHOOT_DURATION_MS : ACCELERATED_SHOOT_DURATION_MS;

  const markAnimationSeen = () => {
    hasSeenHeaderAnimationInMemory = true;
    window.dispatchEvent(new Event(HEADER_ANIMATION_EVENT));
  };

  const unlockAfterShoot = useCallback(() => {
    clearTimer(unlockTimerRef);
    unlockTimerRef.current = window.setTimeout(() => {
      phaseRef.current = "idle";
      setPhase("idle");
      markAnimationSeen();
    }, shootDurationMs);
  }, [shootDurationMs]);

  const startShootPhase = useCallback(() => {
    phaseRef.current = "shooting";
    setPhase("shooting");
    setAnimationKey((prev) => prev + 1);
    unlockAfterShoot();
  }, [unlockAfterShoot]);

  const navigateImmediately = useCallback(({
    href,
    navigate,
  }: Pick<NavigationOptions, "href" | "navigate">) => {
    clearAllTimers();
    pendingNavigationRef.current = false;
    pendingHrefRef.current = null;
    if (phaseRef.current !== "shooting") {
      phaseRef.current = "shooting";
      setPhase("shooting");
      setAnimationKey((prev) => prev + 1);
      unlockAfterShoot();
    }
    navigate(href);
  }, [unlockAfterShoot]);

  const triggerTransition = ({
    href,
    currentPath,
    navigate,
    prefetch,
  }: NavigationOptions) => {
    if (phaseRef.current !== "idle") return;

    if (!shouldAnimateHeaderTransition(currentPath, href)) {
      navigate(href);
      return;
    }

    clearAllTimers();
    pendingNavigationRef.current = true;
    pendingHrefRef.current = href;

    try {
      prefetch?.(href);
    } catch {
      // Prefetch failures should not block the transition.
    }

    phaseRef.current = "sucking";
    setPhase("sucking");
    navigationTimerRef.current = window.setTimeout(() => {
      phaseRef.current = "navigating";
      setPhase("navigating");
      navigate(href);
    }, suckDurationMs);

    fallbackTimerRef.current = window.setTimeout(() => {
      pendingNavigationRef.current = false;
      pendingHrefRef.current = null;
      phaseRef.current = "idle";
      setPhase("idle");
    }, NAVIGATION_FALLBACK_MS);
  };

  useEffect(() => {
    if (phaseRef.current !== "shooting") return;
    unlockAfterShoot();
  }, [unlockAfterShoot]);

  useLayoutEffect(() => {
    if (!pendingNavigationRef.current) return;
    if (phaseRef.current !== "navigating") return;
    if (pathname !== pendingHrefRef.current) return;

    pendingNavigationRef.current = false;
    pendingHrefRef.current = null;
    clearTimer(fallbackTimerRef);
    clearTimer(navigationTimerRef);
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      startShootPhase();
    });

    return () => {
      cancelled = true;
    };
  }, [pathname, startShootPhase]);

  // A section slide (components/sectionSwipe.ts) waits for the new page: this
  // runs after the page's own layout effects (balanced columns and the like)
  useLayoutEffect(() => {
    sectionSwipeArrived(pathname);
  }, [pathname]);

  useEffect(
    () => () => {
      clearTimer(suckTimerRef);
      clearTimer(navigationTimerRef);
      clearTimer(unlockTimerRef);
      clearTimer(fallbackTimerRef);
    },
    [],
  );

  return (
    <HeaderTransitionContext.Provider
      value={{
        animationKey,
        phase,
        speed,
        suckDurationMs,
        shootDurationMs,
        isSucking: phase === "sucking",
        isAnimating: phase !== "idle",
        navigateImmediately,
        triggerTransition,
      }}
    >
      {children}
    </HeaderTransitionContext.Provider>
  );
}

export function useHeaderTransition() {
  const context = useContext(HeaderTransitionContext);
  if (!context) {
    throw new Error(
      "useHeaderTransition must be used within HeaderTransitionProvider",
    );
  }
  return context;
}
