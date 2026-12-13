import Image, { type ImageProps } from 'next/image';

/**
 * A picture in an article. One that is still only in Newsroom (a story being
 * previewed) is private to the people signed in, so the image optimizer, which
 * carries no login, can't fetch it: the browser gets it directly.
 */
export default function Photo(props: ImageProps) {
  const inNewsroom = typeof props.src === 'string' && props.src.startsWith('/typeset/');
  // eslint-disable-next-line jsx-a11y/alt-text -- alt is a required prop
  return <Image {...props} unoptimized={props.unoptimized || inNewsroom} />;
}
