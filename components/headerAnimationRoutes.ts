export const HOME_ROUTE = "/";

/**
 * Set once the header line's intro (the coloured waves drawing the rule) has
 * played on the front page. A session cookie, so the intro plays on the
 * first front page of a visit and not on every later one; read by the
 * layout, so a later front page is drawn without it rather than hiding it.
 */
export const HEADER_INTRO_SEEN_COOKIE = "header-intro-seen";

export const shouldAnimateHeaderTransition: (currentPath: string, href: string) => boolean = () => false;

export function shouldRenderAnimatedHeader(pathname: string) {
  return pathname === HOME_ROUTE;
}
