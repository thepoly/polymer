/**
 * Opens the site menu (MobileMenuDrawer, owned by HeaderClient) from outside
 * the header: the slim scrolled bar's menu button on tablets
 * (ScrolledMasthead). `opener` gets focus back when the menu closes.
 */
const OPEN_EVENT = "polymer:open-site-menu";

export function openSiteMenu(opener: HTMLButtonElement) {
  window.dispatchEvent(new CustomEvent<HTMLButtonElement>(OPEN_EVENT, { detail: opener }));
}

/** Calls `onOpen` with the opener each time; returns the unsubscribe */
export function onSiteMenuOpen(onOpen: (opener: HTMLButtonElement | null) => void) {
  const handle = (e: Event) => onOpen((e as CustomEvent<HTMLButtonElement>).detail ?? null);
  window.addEventListener(OPEN_EVENT, handle);
  return () => window.removeEventListener(OPEN_EVENT, handle);
}
